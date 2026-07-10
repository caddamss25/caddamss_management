package com.rms.service;

import com.cloudinary.Cloudinary;
import com.rms.dto.BulkUploadResponse;
import com.rms.dto.ResumeUploadResponse;
import com.rms.model.Candidate;
import com.rms.model.User;
import com.rms.repository.CandidateRepository;
import com.rms.repository.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.time.Instant;
import java.util.*;
import java.util.concurrent.*;

@Service
public class ResumeService {

    private static final Logger logger = LoggerFactory.getLogger(ResumeService.class);

    private static final Set<String> ALLOWED_EXTENSIONS =
            Set.of(".pdf", ".doc", ".docx");

    @Autowired private CandidateRepository candidateRepository;
    @Autowired private UserRepository userRepository;
    @Autowired private PasswordEncoder passwordEncoder;
    @Autowired private Cloudinary cloudinary;
    @Autowired private JdbcTemplate jdbcTemplate;

    // Thread pool for parallel uploads
    private final ExecutorService uploadExecutor = Executors.newFixedThreadPool(10);
    
    // Track active bulk jobs
    private final Map<String, List<CompletableFuture<?>>> activeJobs = new ConcurrentHashMap<>();

    private boolean fileExistsInStorage(String storagePath) {
        try {
            if (storagePath == null || storagePath.isBlank()) return false;
            String clean = storagePath.trim();
            if (clean.startsWith("resumes/")) clean = clean.substring("resumes/".length());
            clean = clean.replaceAll("^/+", "").replaceAll("//+", "/");
            Map<String, Object> options = new HashMap<>();
            options.put("resource_type", "raw");
            cloudinary.api().resource(clean, options);
            return true;
        } catch (Exception e) {
            return false;
        }
    }

    public String buildPublicUrl(String storagePath) {
        if (storagePath == null || storagePath.isBlank()) return null;
        String clean = storagePath.trim();
        if (clean.startsWith("resumes/")) clean = clean.substring("resumes/".length());
        clean = clean.replaceAll("^/+", "").replaceAll("//+", "/");
        if (clean.isBlank()) return null;
        return cloudinary.url().secure(true).resourceType("raw").generate(clean);
    }

    public ResumeUploadResponse uploadResume(
            MultipartFile file,
            String candidateId,
            String uploaderEmail,
            String resumeStatus,
            String recruitedFor,
            String candidateNotes,
            String location,
            String department,
            String source,
            String currentCtc,
            String expectedCtc,
            Double experienceYears,
            String totalExperience,
            String relevantExperience,
            String noticePeriod,
            String createdAt) throws IOException {

        final String finalId;
        if (candidateId != null && !candidateId.isBlank()) {
            finalId = candidateId;
        } else {
            finalId = createCandidateFromFile(file, resumeStatus, recruitedFor, candidateNotes, location, department, source, currentCtc, expectedCtc, experienceYears, totalExperience, relevantExperience, noticePeriod, createdAt).getId();
        }

        User uploader = userRepository.findByEmail(uploaderEmail)
                .orElseThrow(() -> new NoSuchElementException("User not found: " + uploaderEmail));

        validateFile(file);

        final String storagePath = buildStoragePath(finalId, file.getOriginalFilename());
        final String publicUrl = uploadToCloudinary(file, storagePath);

        // Update candidate using RAW JDBC
        String sql = "UPDATE candidates SET resume_url = ?, resume_file_name = ?, resume_storage_path = ?, recruitment_status = COALESCE(?, recruitment_status), job_role = COALESCE(?, job_role), summary = COALESCE(?, summary) WHERE id = ?";
        jdbcTemplate.execute((java.sql.Connection conn) -> {
            try (java.sql.PreparedStatement ps = conn.prepareStatement(sql)) {
                ps.setString(1, publicUrl);
                ps.setString(2, file.getOriginalFilename());
                ps.setString(3, storagePath);
                ps.setString(4, resumeStatus);
                ps.setString(5, recruitedFor);
                ps.setString(6, candidateNotes);
                ps.setString(7, finalId);
                ps.execute();
            }
            return null;
        });

        // FETCH FRESH DATA USING JPA
        Candidate updatedCandidate = candidateRepository.findById(finalId)
                .orElseThrow(() -> new RuntimeException("Update failed to reflect in DB"));
        
        return toResponse(updatedCandidate, uploader);
    }

    public BulkUploadResponse bulkUpload(
            MultipartFile[] files,
            String candidateId,
            String uploaderEmail,
            String resumeStatus,
            String recruitedFor,
            String candidateNotes,
            String location,
            String department,
            String source,
            String currentCtc,
            String expectedCtc,
            Double experienceYears,
            String totalExperience,
            String relevantExperience,
            String noticePeriod,
            String createdAt) {
        
        String jobId = UUID.randomUUID().toString();
        logger.info("Starting bulk upload job {} with {} files", jobId, files.length);
        User uploader = userRepository.findByEmail(uploaderEmail)
                .orElseThrow(() -> new NoSuchElementException("User not found: " + uploaderEmail));
        
        List<CompletableFuture<ProcessResult>> futures = new ArrayList<>();
        activeJobs.put(jobId, (List<CompletableFuture<?>>) (List<?>) futures);
        for (MultipartFile file : files) {
            futures.add(CompletableFuture.supplyAsync(() -> {
                if (!activeJobs.containsKey(jobId)) {
                    logger.warn("Job {} was cancelled or not found, skipping file {}", jobId, file.getOriginalFilename());
                    return ProcessResult.fail("UPLOAD_CANCELLED");
                }
                try {
                    logger.info("Job {}: Processing file {}", jobId, file.getOriginalFilename());
                    ResumeUploadResponse res = uploadResume(file, candidateId, uploaderEmail, resumeStatus, recruitedFor, candidateNotes, location, department, source, currentCtc, expectedCtc, experienceYears, totalExperience, relevantExperience, noticePeriod, createdAt);
                    logger.info("Job {}: Successfully uploaded {}", jobId, file.getOriginalFilename());
                    return ProcessResult.ok(res);
                } catch (Exception e) {
                    logger.error("Job {}: Failed to upload {}: {}", jobId, file.getOriginalFilename(), e.getMessage());
                    return ProcessResult.fail(file.getOriginalFilename() + ": " + e.getMessage());
                }
            }, uploadExecutor));
        }



        try {
            List<ProcessResult> results = futures.stream().map(CompletableFuture::join).toList();
            List<ResumeUploadResponse> uploaded = new ArrayList<>();
            List<String> errors = new ArrayList<>();

            for (ProcessResult res : results) {
                if (res.success) uploaded.add(res.response);
                else if (!"UPLOAD_CANCELLED".equals(res.error)) errors.add(res.error);
            }

            logger.info("Job {} complete. Success: {}, Failure: {}", jobId, uploaded.size(), errors.size());

            return BulkUploadResponse.builder()
                    .totalFiles(files.length)
                    .successCount(uploaded.size())
                    .failureCount(errors.size())
                    .uploaded(uploaded)
                    .errors(errors)
                    .message("Bulk upload complete")
                    .jobId(jobId)
                    .build();
        } finally {
            activeJobs.remove(jobId);
        }
    }

    public void cancelJob(String jobId) {
        List<CompletableFuture<?>> futures = activeJobs.remove(jobId);
        if (futures != null) {
            for (CompletableFuture<?> f : futures) f.cancel(true);
        }
    }

    private Candidate createCandidateFromFile(MultipartFile file, String status, String role, String notes, String location, String department, String source, String currentCtc, String expectedCtc, Double experienceYears, String totalExperience, String relevantExperience, String noticePeriod, String createdAt) {
        final String id = UUID.randomUUID().toString();
        String originalName = file.getOriginalFilename();
        String finalSource = source;
        if (originalName != null && originalName.matches("(?i)^naukri[_\\s]+.*")) {
            finalSource = "Naukri";
        }
        if (originalName != null && originalName.lastIndexOf('.') > 0) {
            originalName = originalName.substring(0, originalName.lastIndexOf('.'));
        }
        if (originalName != null) {
            originalName = originalName.replaceAll("(?i)^naukri[_\\s]*", "");
        }
        final String finalName = originalName;
        final String detectedSource = finalSource;
        
        String parsedCreatedAt = null;
        if (createdAt != null && !createdAt.isBlank()) {
            parsedCreatedAt = createdAt.trim();
        } else {
            java.time.format.DateTimeFormatter formatter = java.time.format.DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm:ss");
            parsedCreatedAt = java.time.LocalDateTime.now().format(formatter);
        }


        String sql = "INSERT INTO candidates (id, name, recruitment_status, summary, job_role, location, department, source, current_ctc, expected_ctc, experience_years, total_experience, relevant_experience, notice_period, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)";
        final String finalCreatedAt = parsedCreatedAt;
        jdbcTemplate.execute((java.sql.Connection conn) -> {
            try (java.sql.PreparedStatement ps = conn.prepareStatement(sql)) {
                ps.setString(1, id);
                ps.setString(2, finalName);
                ps.setString(3, status != null ? status : "APPLIED");
                ps.setString(4, notes);
                ps.setString(5, role);
                ps.setString(6, location);
                ps.setString(7, department);
                ps.setString(8, detectedSource);
                ps.setString(9, currentCtc);
                ps.setString(10, expectedCtc);
                ps.setObject(11, experienceYears);
                ps.setString(12, totalExperience);
                ps.setString(13, relevantExperience);
                ps.setString(14, noticePeriod);
                if (finalCreatedAt != null) {
                    ps.setString(15, finalCreatedAt);
                } else {
                    ps.setNull(15, java.sql.Types.VARCHAR);
                }
                ps.execute();
            }
            return null;
        });
        return candidateRepository.findById(id).orElseThrow();
    }

    public ResumeUploadResponse updateResumeStatus(String id, String resumeStatus, String recruitedFor) {
        String sql = "UPDATE candidates SET recruitment_status = COALESCE(?, recruitment_status), job_role = COALESCE(?, job_role) WHERE id = ?";
        jdbcTemplate.execute((java.sql.Connection conn) -> {
            try (java.sql.PreparedStatement ps = conn.prepareStatement(sql)) {
                ps.setString(1, resumeStatus);
                ps.setString(2, recruitedFor);
                ps.setString(3, id);
                ps.execute();
            }
            return null;
        });
        return toResponse(candidateRepository.findById(id).orElseThrow(), null);
    }

    public List<ResumeUploadResponse> getAllResumes() {
        return candidateRepository.findAll().stream()
                .filter(c -> c.getResumeUrl() != null)
                .map(c -> toResponse(c, null)).toList();
    }

    public ResumeUploadResponse getResumeById(String id) {
        return toResponse(candidateRepository.findById(id).orElseThrow(), null);
    }

    public String getPublicDownloadUrl(String id) {
        return candidateRepository.findById(id).orElseThrow().getResumeUrl();
    }

    public List<ResumeUploadResponse> getRecentResumes(int count) {
        return candidateRepository.findAll().stream()
                .filter(c -> c.getResumeUrl() != null)
                .sorted((c1, c2) -> {
                    String t1 = c1.getCreatedAt();
                    String t2 = c2.getCreatedAt();
                    if (t1 == null && t2 == null) return 0;
                    if (t1 == null) return 1;
                    if (t2 == null) return -1;
                    return t2.compareTo(t1);
                })
                .limit(count)
                .map(c -> toResponse(c, null)).toList();
    }

    public List<ResumeUploadResponse> searchByFileName(String fileName) {
        if (fileName == null || fileName.isBlank()) return getAllResumes();
        return candidateRepository.findAll().stream()
                .filter(c -> c.getResumeFileName() != null && c.getResumeFileName().toLowerCase().contains(fileName.toLowerCase()))
                .map(c -> toResponse(c, null)).toList();
    }

    public long countCandidates() {
        return candidateRepository.count();
    }

    public List<ResumeUploadResponse> getAllWithFreshSignedUrls() {
        return getAllResumes();
    }

    public void deleteResume(String id, String adminPassword, String requestUserEmail) {
        User requestUser = userRepository.findByEmail(requestUserEmail).orElseThrow();
        if (!passwordEncoder.matches(adminPassword, requestUser.getPassword())) throw new SecurityException("Incorrect password");
        Candidate candidate = candidateRepository.findById(id).orElseThrow();
        if (candidate.getResumeStoragePath() != null) deleteFromCloudinary(candidate.getResumeStoragePath());
        jdbcTemplate.execute("DELETE FROM candidates WHERE id = '" + id + "'");
    }

    public Map<String, Object> bulkDelete(List<String> candidateIds, String adminPassword, String requestUserEmail) {
        User requestUser = userRepository.findByEmail(requestUserEmail).orElseThrow();
        if (!passwordEncoder.matches(adminPassword, requestUser.getPassword())) throw new SecurityException("Incorrect password");
        int deleted = 0;
        for (String id : candidateIds) {
            try {
                Candidate c = candidateRepository.findById(id).orElse(null);
                if (c != null) {
                    if (c.getResumeStoragePath() != null) deleteFromCloudinary(c.getResumeStoragePath());
                    jdbcTemplate.execute("DELETE FROM candidates WHERE id = '" + id + "'");
                    deleted++;
                }
            } catch (Exception e) {}
        }
        return Map.of("deleted", deleted, "message", deleted + " candidate(s) deleted");
    }

    public Map<String, Object> deleteFolderResumes(String folderName, String adminPassword, String requestUserEmail) {
        User requestUser = userRepository.findByEmail(requestUserEmail).orElseThrow();
        if (!passwordEncoder.matches(adminPassword, requestUser.getPassword())) throw new SecurityException("Incorrect password");
        
        String selectSql;
        List<Map<String, Object>> candidatesInFolder;
        if (folderName == null || folderName.trim().isBlank() || "Unspecified Role".equalsIgnoreCase(folderName.trim())) {
            selectSql = "SELECT id, resume_storage_path FROM candidates WHERE job_role IS NULL OR TRIM(job_role) = '' OR TRIM(job_role) = 'Unspecified Role'";
            candidatesInFolder = jdbcTemplate.queryForList(selectSql);
        } else {
            selectSql = "SELECT id, resume_storage_path FROM candidates WHERE TRIM(job_role) = ?";
            candidatesInFolder = jdbcTemplate.queryForList(selectSql, folderName.trim());
        }

        int deleted = 0;
        for (Map<String, Object> row : candidatesInFolder) {
            String id = (String) row.get("id");
            String storagePath = (String) row.get("resume_storage_path");
            try {
                if (storagePath != null && !storagePath.isBlank()) {
                    deleteFromCloudinary(storagePath);
                }
                jdbcTemplate.execute("DELETE FROM candidates WHERE id = '" + id + "'");
                deleted++;
            } catch (Exception e) {
                logger.error("Failed to delete candidate {} / resume: {}", id, e.getMessage());
            }
        }
        return Map.of("deleted", deleted, "message", "Folder '" + folderName + "' deleted. " + deleted + " candidate(s) removed.");
    }

    public Map<String, Object> purgeOrphanedRecords(String adminPassword, String requestUserEmail) {
        return Map.of("message", "Purge not implemented in JDBC mode");
    }

    private String buildStoragePath(String pathId, String originalFilename) {
        String timestamp = String.valueOf(Instant.now().toEpochMilli());
        String safeFileName = (originalFilename != null ? originalFilename : "file").replaceAll("[^a-zA-Z0-9._-]", "_");
        return pathId + "/" + timestamp + "_" + safeFileName;
    }

    private void validateFile(MultipartFile file) {
        if (file == null || file.isEmpty()) throw new IllegalArgumentException("File is empty");
        String name = file.getOriginalFilename() != null ? file.getOriginalFilename().toLowerCase() : "";
        if (ALLOWED_EXTENSIONS.stream().noneMatch(name::endsWith)) throw new IllegalArgumentException("Only PDF, DOC, DOCX allowed");
    }

    private String uploadToCloudinary(MultipartFile file, String path) throws IOException {
        Map<String, Object> options = new HashMap<>();
        options.put("resource_type", "raw");
        options.put("public_id", path);
        Map uploadResult = cloudinary.uploader().upload(file.getBytes(), options);
        return uploadResult.get("secure_url").toString();
    }

    public void deleteFromCloudinary(String path) {
        try {
            if (path == null) return;
            Map<String, Object> options = new HashMap<>();
            options.put("resource_type", "raw");
            cloudinary.uploader().destroy(path, options);
        } catch (Exception e) {}
    }

    private ResumeUploadResponse toResponse(Candidate c, User uploader) {
        return ResumeUploadResponse.builder()
                .id(c.getId())
                .candidateId(c.getId())
                .candidateName(c.getName())
                .fileName(c.getResumeFileName())
                .signedUrl(c.getResumeUrl())
                .storagePath(c.getResumeStoragePath())
                .resumeStatus(c.getRecruitmentStatus())
                .recruitedFor(c.getJobRole())
                .location(c.getLocation())
                .department(c.getDepartment())
                .source(c.getSource())
                .currentCtc(c.getCurrentCtc())
                .expectedCtc(c.getExpectedCtc())
                .totalExperience(c.getTotalExperience())
                .relevantExperience(c.getRelevantExperience())
                .noticePeriod(c.getNoticePeriod())
                .uploadedAt(c.getCreatedAt())
                .uploadedByName(uploader != null ? uploader.getName() : null)
                .build();
    }

    private static class ProcessResult {
        boolean success;
        ResumeUploadResponse response;
        String error;
        static ProcessResult ok(ResumeUploadResponse r) { ProcessResult res = new ProcessResult(); res.success = true; res.response = r; return res; }
        static ProcessResult fail(String err) { ProcessResult res = new ProcessResult(); res.success = false; res.error = err; return res; }
    }
}

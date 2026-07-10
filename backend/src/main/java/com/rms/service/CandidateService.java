package com.rms.service;

import com.rms.dto.CandidateDTO;
import com.rms.model.Candidate;
import com.rms.repository.CandidateRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import jakarta.annotation.PostConstruct;

import java.util.List;
import java.util.NoSuchElementException;
import java.util.UUID;

@Service
public class CandidateService {

    @Autowired
    private CandidateRepository candidateRepository;

    @Autowired
    private ResumeService resumeService;

    @Autowired
    private JdbcTemplate jdbcTemplate;

    @PostConstruct
    public void initDatabase() {
        // 1. Add columns if needed
        String[] columns = {"location", "department", "source", "current_ctc", "expected_ctc", "total_experience", "relevant_experience", "notice_period"};
        for (String col : columns) {
            try {
                jdbcTemplate.execute("ALTER TABLE candidates ADD COLUMN " + col + " TEXT");
                System.out.println("[DB] Added column " + col + " to candidates table successfully.");
            } catch (Exception e) {
                // Column likely already exists
            }
        }
        
        // 2. Clean up candidate names
        try {
            List<Candidate> candidates = candidateRepository.findAll();
            for (Candidate c : candidates) {
                String oldName = c.getName();
                if (oldName != null && oldName.matches("(?i)^naukri[_\\s]+.*")) {
                    String newName = oldName.replaceAll("(?i)^naukri[_\\s]*", "");
                    if (!newName.equals(oldName)) {
                        final String finalNewName = newName;
                        jdbcTemplate.execute((java.sql.Connection conn) -> {
                            try (java.sql.PreparedStatement ps = conn.prepareStatement("UPDATE candidates SET name = ?, source = ? WHERE id = ?")) {
                                ps.setString(1, finalNewName);
                                ps.setString(2, "Naukri");
                                ps.setString(3, c.getId());
                                ps.execute();
                            }
                            return null;
                        });
                        System.out.println("[DB] Cleaned up candidate name: '" + oldName + "' -> '" + newName + "' and set source to 'Naukri'");
                    }
                }
            }
        } catch (Exception e) {
            System.err.println("[DB] Failed to run candidate name cleanup:");
            e.printStackTrace();
        }
    }


    public Page<CandidateDTO> getAllCandidates(int page, int size) {
        Pageable pageable = PageRequest.of(page, size, Sort.by("createdAt").descending());
        return candidateRepository.findAll(pageable)
                .map(this::toDTO);
    }

    public CandidateDTO getCandidateById(String id) {
        Candidate candidate = candidateRepository.findById(id)
                .orElseThrow(() -> new NoSuchElementException("Candidate not found: " + id));
        return toDTOWithResumes(candidate);
    }

    public CandidateDTO createCandidate(CandidateDTO dto) {
        final String id = UUID.randomUUID().toString();
        
        String sql = "INSERT INTO candidates (id, name, email, phone, experience_years, job_role, location, department, source, recruitment_status, summary, current_ctc, expected_ctc, total_experience, relevant_experience, notice_period, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))";
        jdbcTemplate.execute((java.sql.Connection conn) -> {
            try (java.sql.PreparedStatement ps = conn.prepareStatement(sql)) {
                ps.setString(1, id);
                ps.setString(2, dto.getName());
                ps.setString(3, dto.getEmail());
                ps.setString(4, dto.getPhone());
                ps.setObject(5, dto.getExperienceYears());
                ps.setString(6, dto.getJobRole());
                ps.setString(7, dto.getLocation());
                ps.setString(8, dto.getDepartment());
                ps.setString(9, dto.getSource());
                ps.setString(10, dto.getRecruitmentStatus() != null ? dto.getRecruitmentStatus() : "APPLIED");
                ps.setString(11, dto.getSummary());
                ps.setString(12, dto.getCurrentCtc());
                ps.setString(13, dto.getExpectedCtc());
                ps.setString(14, dto.getTotalExperience());
                ps.setString(15, dto.getRelevantExperience());
                ps.setString(16, dto.getNoticePeriod());
                ps.execute();
            }
            return null;
        });

        return toDTO(candidateRepository.findById(id).orElseThrow());
    }

    public CandidateDTO updateCandidate(String id, CandidateDTO dto) {
        Candidate c = candidateRepository.findById(id).orElseThrow();
        
        String sql = "UPDATE candidates SET name=?, email=?, phone=?, experience_years=?, job_role=?, location=?, department=?, source=?, recruitment_status=?, summary=?, current_ctc=?, expected_ctc=?, total_experience=?, relevant_experience=?, notice_period=? WHERE id=?";
        jdbcTemplate.execute((java.sql.Connection conn) -> {
            try (java.sql.PreparedStatement ps = conn.prepareStatement(sql)) {
                ps.setString(1, dto.getName() != null ? dto.getName() : c.getName());
                ps.setString(2, dto.getEmail() != null ? dto.getEmail() : c.getEmail());
                ps.setString(3, dto.getPhone() != null ? dto.getPhone() : c.getPhone());
                ps.setObject(4, dto.getExperienceYears() != null ? dto.getExperienceYears() : c.getExperienceYears());
                ps.setString(5, dto.getJobRole() != null ? dto.getJobRole() : c.getJobRole());
                ps.setString(6, dto.getLocation() != null ? dto.getLocation() : c.getLocation());
                ps.setString(7, dto.getDepartment() != null ? dto.getDepartment() : c.getDepartment());
                ps.setString(8, dto.getSource() != null ? dto.getSource() : c.getSource());
                ps.setString(9, dto.getRecruitmentStatus() != null ? dto.getRecruitmentStatus() : c.getRecruitmentStatus());
                ps.setString(10, dto.getSummary() != null ? dto.getSummary() : c.getSummary());
                ps.setString(11, dto.getCurrentCtc() != null ? dto.getCurrentCtc() : c.getCurrentCtc());
                ps.setString(12, dto.getExpectedCtc() != null ? dto.getExpectedCtc() : c.getExpectedCtc());
                ps.setString(13, dto.getTotalExperience() != null ? dto.getTotalExperience() : c.getTotalExperience());
                ps.setString(14, dto.getRelevantExperience() != null ? dto.getRelevantExperience() : c.getRelevantExperience());
                ps.setString(15, dto.getNoticePeriod() != null ? dto.getNoticePeriod() : c.getNoticePeriod());
                ps.setString(16, id);
                ps.execute();
            }
            return null;
        });

        return toDTO(candidateRepository.findById(id).orElseThrow());
    }

    public void deleteCandidate(String id) {
        Candidate candidate = candidateRepository.findById(id)
                .orElseThrow(() -> new NoSuchElementException("Candidate not found: " + id));
        
        if (candidate.getResumeStoragePath() != null) {
            resumeService.deleteFromCloudinary(candidate.getResumeStoragePath());
        }
        
        jdbcTemplate.execute("DELETE FROM candidates WHERE id = '" + id + "'");
    }

    public CandidateDTO updateRecruitmentStatus(String id, String recruitmentStatus) {
        String sql = "UPDATE candidates SET recruitment_status = ? WHERE id = ?";
        jdbcTemplate.execute((java.sql.Connection conn) -> {
            try (java.sql.PreparedStatement ps = conn.prepareStatement(sql)) {
                ps.setString(1, recruitmentStatus);
                ps.setString(2, id);
                ps.execute();
            }
            return null;
        });
        return toDTO(candidateRepository.findById(id).orElseThrow());
    }

    public long countCandidates() {
        return candidateRepository.count();
    }

    private CandidateDTO toDTO(Candidate c) {
        CandidateDTO.ResumeDTO resumeDto = null;
        if (c.getResumeUrl() != null) {
            resumeDto = CandidateDTO.ResumeDTO.builder()
                    .id(c.getId())
                    .fileName(c.getResumeFileName())
                    .signedUrl(c.getResumeUrl())
                    .resumeStatus(c.getRecruitmentStatus())
                    .recruitedFor(c.getJobRole())
                    .uploadedByName(null)
                    .uploadedAt(c.getCreatedAt())
                    .build();
        }

        return CandidateDTO.builder()
                .id(c.getId())
                .name(c.getName())
                .email(c.getEmail())
                .phone(c.getPhone())
                .skills(c.getSkills())
                .experienceYears(c.getExperienceYears())
                .jobRole(c.getJobRole())
                .location(c.getLocation())
                .department(c.getDepartment())
                .source(c.getSource())
                .currentCtc(c.getCurrentCtc())
                .expectedCtc(c.getExpectedCtc())
                .totalExperience(c.getTotalExperience())
                .relevantExperience(c.getRelevantExperience())
                .noticePeriod(c.getNoticePeriod())
                .recruitmentStatus(c.getRecruitmentStatus())
                .summary(c.getSummary())
                .createdAt(c.getCreatedAt())
                .resumes(resumeDto != null ? List.of(resumeDto) : List.of())
                .build();
    }

    private CandidateDTO toDTOWithResumes(Candidate c) {
        return toDTO(c);
    }
}

package com.rms.service;

import com.rms.dto.CandidateDTO;
import com.rms.model.Candidate;
import com.rms.repository.CandidateRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class SearchService {

    @Autowired
    private CandidateRepository candidateRepository;

    @Autowired
    private ResumeService resumeService;

    public List<CandidateDTO> search(String keyword, String skill, String role, Integer minExp, Integer maxExp, String status,
                                     String noticePeriod, String totalExperience, String relevantExperience, String location) {
        // Normalize nulls and blanks
        String kw = (keyword != null && !keyword.isBlank()) ? keyword.trim() : null;
        String sk = (skill != null && !skill.isBlank()) ? skill.trim() : null;
        String rl = (role != null && !role.isBlank()) ? role.trim() : null;
        String st = (status != null && !status.isBlank()) ? status.trim() : null;
        String np = (noticePeriod != null && !noticePeriod.isBlank()) ? noticePeriod.trim() : null;
        String tx = (totalExperience != null && !totalExperience.isBlank()) ? totalExperience.trim() : null;
        String rx = (relevantExperience != null && !relevantExperience.isBlank()) ? relevantExperience.trim() : null;
        String loc = (location != null && !location.isBlank()) ? location.trim() : null;

        return candidateRepository.findAllCandidates()
                .stream()
                .filter(c -> {
                    // Keyword: multi-token match name, skills, noticePeriod, totalExperience, relevantExperience, email, jobRole, location
                    if (kw != null) {
                        String[] tokens = kw.toLowerCase().split("[\\s,]+");
                        for (String token : tokens) {
                            if (token.isBlank()) continue;
                            String skillsStr = (c.getSkills() != null)
                                ? String.join(" ", c.getSkills()).toLowerCase() : "";
                            boolean tokenMatch =
                                (c.getName() != null && c.getName().toLowerCase().contains(token)) ||
                                skillsStr.contains(token) ||
                                (c.getNoticePeriod() != null && c.getNoticePeriod().toLowerCase().contains(token)) ||
                                (c.getTotalExperience() != null && c.getTotalExperience().toLowerCase().contains(token)) ||
                                (c.getRelevantExperience() != null && c.getRelevantExperience().toLowerCase().contains(token)) ||
                                (c.getEmail() != null && c.getEmail().toLowerCase().contains(token)) ||
                                (c.getJobRole() != null && c.getJobRole().toLowerCase().contains(token)) ||
                                (c.getLocation() != null && c.getLocation().toLowerCase().contains(token));
                            if (!tokenMatch) return false;
                        }
                    }
                    // Skill: match comma-separated skills text
                    if (sk != null) {
                        String skillsStr = c.getSkills() == null ? ""
                            : String.join(",", c.getSkills()).toLowerCase();
                        if (!skillsStr.contains(sk.toLowerCase())) return false;
                    }
                    // Role
                    if (rl != null && c.getJobRole() != null) {
                        if (!c.getJobRole().toLowerCase().contains(rl.toLowerCase())) return false;
                    } else if (rl != null) {
                        return false;
                    }
                    // Min experience
                    if (minExp != null) {
                        if (c.getExperienceYears() == null || c.getExperienceYears() < minExp)
                            return false;
                    }
                    // Max experience
                    if (maxExp != null) {
                        if (c.getExperienceYears() == null || c.getExperienceYears() > maxExp)
                            return false;
                    }
                    // Recruitment Status
                    if (st != null) {
                        if (c.getRecruitmentStatus() == null || !c.getRecruitmentStatus().equalsIgnoreCase(st))
                            return false;
                    }
                    // Notice Period
                    if (np != null) {
                        if (c.getNoticePeriod() == null || !c.getNoticePeriod().toLowerCase().contains(np.toLowerCase()))
                            return false;
                    }
                    // Total Experience
                    if (tx != null) {
                        if (c.getTotalExperience() == null || !c.getTotalExperience().toLowerCase().contains(tx.toLowerCase()))
                            return false;
                    }
                    // Relevant Experience
                    if (rx != null) {
                        if (c.getRelevantExperience() == null || !c.getRelevantExperience().toLowerCase().contains(rx.toLowerCase()))
                            return false;
                    }
                    // Location
                    if (loc != null) {
                        if (c.getLocation() == null || !c.getLocation().toLowerCase().contains(loc.toLowerCase()))
                            return false;
                    }
                    return true;
                })
                .map(this::toDTOWithResumes)
                .toList();
    }

    private CandidateDTO toDTOWithResumes(Candidate c) {
        CandidateDTO.ResumeDTO resumeDto = null;
        if (c.getResumeUrl() != null) {
            resumeDto = CandidateDTO.ResumeDTO.builder()
                    .id(c.getId()) // Use candidate ID as resume ID
                    .fileName(c.getResumeFileName())
                    .signedUrl(c.getResumeUrl())
                    .resumeStatus(c.getRecruitmentStatus())
                    .recruitedFor(c.getJobRole())
                    .uploadedByName(null)
                    .uploadedAt(c.getCreatedAt())
                    .build();
        }
        List<CandidateDTO.ResumeDTO> resumes = resumeDto != null ? List.of(resumeDto) : List.of();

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
                .summary(c.getSummary())
                .recruitmentStatus(c.getRecruitmentStatus())
                .createdAt(c.getCreatedAt())
                .resumes(resumes)
                .build();
    }
}

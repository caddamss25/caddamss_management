package com.rms.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;
import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class CandidateDTO {
    private String id;
    private String candidateId;

    @NotBlank(message = "Name is required")
    private String name;

    @Email(message = "Invalid email format")
    private String email;

    private String phone;
    private List<String> skills;
    private Double experienceYears;
    private String jobRole;
    private String location;
    private String department;
    private String source;
    private String currentCtc;
    private String expectedCtc;
    private String totalExperience;
    private String relevantExperience;
    private String noticePeriod;
    private String recruitmentStatus;
    private String summary;
    private String createdAt;
    private List<ResumeDTO> resumes;

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class ResumeDTO {
        private String id;
        private String fileName;
        private String signedUrl;
        private String resumeStatus;
        private String recruitedFor;
        private String uploadedByName;
        private String uploadedAt;
    }
}

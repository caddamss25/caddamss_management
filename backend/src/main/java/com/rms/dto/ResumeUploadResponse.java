package com.rms.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ResumeUploadResponse {
    private String id;
    private String candidateId;
    private String candidateName;
    private String fileName;
    private String signedUrl;
    private String storagePath;
    /** Recruitment pipeline status */
    private String resumeStatus;
    /** Job role this person is being recruited for */
    private String recruitedFor;
    private String location;
    private String department;
    private String source;
    private String currentCtc;
    private String expectedCtc;
    private String totalExperience;
    private String relevantExperience;
    private String noticePeriod;
    private String uploadedAt;
    private String uploadedByName;
    private String message;
}

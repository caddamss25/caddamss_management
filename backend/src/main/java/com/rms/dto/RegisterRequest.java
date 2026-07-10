package com.rms.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import lombok.Data;

@Data
public class RegisterRequest {

    private String name;

    @NotBlank(message = "Email is required")
    @Email(message = "Invalid email format")
    private String email;

    @NotBlank(message = "Password is required")
    private String password;

    /** Only ADMIN or HR_RECRUITER allowed */
    @Pattern(regexp = "ADMIN|HR_RECRUITER", message = "Role must be ADMIN or HR_RECRUITER")
    private String role = "HR_RECRUITER";

    private String employeeId;
    private String department;
    private String designation;
    private String photoUrl;
    private double personalTarget = 0.0;
    private int personalAdmissionTarget = 0;
    private double companyTarget = 0.0;
    private int totalAdmissions = 0;
    private String staffCategory = "checklist"; // checklist | student_speak
}

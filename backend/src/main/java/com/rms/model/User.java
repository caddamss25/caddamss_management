package com.rms.model;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.GenericGenerator;

import java.time.LocalDateTime;
import java.util.UUID;

@Entity
@Table(name = "users")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class User {

    @Id
    @Column(length = 36, updatable = false, nullable = false)
    private String id;

    @Column(length = 100)
    private String name;

    @Column(length = 100, unique = true, nullable = false)
    private String email;

    @Column(length = 255, nullable = false)
    private String password;

    @Column(length = 20)
    @Builder.Default
    private String role = "RECRUITER"; // RECRUITER | MANAGER | ADMIN

    @Column(name = "employee_id", length = 50)
    private String employeeId;

    @Column(length = 100)
    private String department;

    @Column(length = 100)
    private String designation;

    @Column(name = "photo_url", length = 500)
    private String photoUrl;

    @Column(name = "staff_category", length = 100)
    @Builder.Default
    private String staffCategory = "checklist"; // checklist | student_speak

    @Column(name = "personal_target")
    @Builder.Default
    private double personalTarget = 0.0;

    @Column(name = "personal_admission_target")
    @Builder.Default
    private int personalAdmissionTarget = 0;

    @Column(name = "company_target")
    @Builder.Default
    private double companyTarget = 0.0;

    @Column(name = "total_admissions")
    @Builder.Default
    private int totalAdmissions = 0;

    @CreationTimestamp
    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;
}

package com.rms.model;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.time.LocalDateTime;

@Entity
@Table(name = "monthly_reviews")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class MonthlyReview {

    @Id
    @Column(length = 36, updatable = false, nullable = false)
    private String id;

    @Column(name = "user_id", length = 36, nullable = false)
    private String userId;

    @Column(name = "month", length = 7, nullable = false)
    private String month; // YYYY-MM

    // This Month Review
    @Column(name = "this_month_checklist")
    @Builder.Default
    private int thisMonthChecklist = 0;

    @Column(name = "this_month_admissions")
    @Builder.Default
    private int thisMonthAdmissions = 0;

    @Column(name = "this_month_collection")
    @Builder.Default
    private double thisMonthCollection = 0.0;

    // Next Month Review
    @Column(name = "next_month_checklist")
    @Builder.Default
    private int nextMonthChecklist = 0;

    @Column(name = "next_month_admissions")
    @Builder.Default
    private int nextMonthAdmissions = 0;

    @Column(name = "next_month_collection")
    @Builder.Default
    private double nextMonthCollection = 0.0;

    @CreationTimestamp
    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;

    @UpdateTimestamp
    @Column(name = "updated_at")
    private LocalDateTime updatedAt;
}

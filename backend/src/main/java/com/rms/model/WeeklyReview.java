package com.rms.model;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.time.LocalDateTime;

@Entity
@Table(name = "weekly_reviews")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class WeeklyReview {

    @Id
    @Column(length = 36, updatable = false, nullable = false)
    private String id;

    @Column(name = "user_id", length = 36, nullable = false)
    private String userId;

    @Column(name = "week_start_date", length = 15, nullable = false)
    private String weekStartDate; // YYYY-MM-DD

    @Column(name = "week_end_date", length = 15, nullable = false)
    private String weekEndDate; // YYYY-MM-DD

    // This Week Review
    @Column(name = "this_week_checklist")
    @Builder.Default
    private int thisWeekChecklist = 0;

    @Column(name = "this_week_admissions")
    @Builder.Default
    private int thisWeekAdmissions = 0;

    @Column(name = "this_week_collection")
    @Builder.Default
    private double thisWeekCollection = 0.0;

    // Next Week Review
    @Column(name = "next_week_checklist")
    @Builder.Default
    private int nextWeekChecklist = 0;

    @Column(name = "next_week_admissions")
    @Builder.Default
    private int nextWeekAdmissions = 0;

    @Column(name = "next_week_collection")
    @Builder.Default
    private double nextWeekCollection = 0.0;

    @CreationTimestamp
    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;

    @UpdateTimestamp
    @Column(name = "updated_at")
    private LocalDateTime updatedAt;
}

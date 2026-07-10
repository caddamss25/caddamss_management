package com.rms.repository;

import com.rms.model.WeeklyReview;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface WeeklyReviewRepository extends JpaRepository<WeeklyReview, String> {
    List<WeeklyReview> findByUserId(String userId);
    Optional<WeeklyReview> findByUserIdAndWeekStartDate(String userId, String weekStartDate);
}

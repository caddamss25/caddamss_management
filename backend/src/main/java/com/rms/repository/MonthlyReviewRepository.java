package com.rms.repository;

import com.rms.model.MonthlyReview;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface MonthlyReviewRepository extends JpaRepository<MonthlyReview, String> {
    List<MonthlyReview> findByUserId(String userId);
    Optional<MonthlyReview> findByUserIdAndMonth(String userId, String month);
}

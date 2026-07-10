package com.rms.service;

import com.rms.model.MonthlyReview;
import com.rms.repository.MonthlyReviewRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional
public class MonthlyReviewService {

    @Autowired
    private MonthlyReviewRepository monthlyReviewRepository;

    public List<MonthlyReview> getReviewsByUserId(String userId) {
        return monthlyReviewRepository.findByUserId(userId);
    }

    public Optional<MonthlyReview> getReviewByUserIdAndMonth(String userId, String month) {
        return monthlyReviewRepository.findByUserIdAndMonth(userId, month);
    }

    public MonthlyReview saveOrUpdateReview(MonthlyReview review) {
        if (review.getId() == null || review.getId().isBlank()) {
            review.setId(UUID.randomUUID().toString());
        }

        Optional<MonthlyReview> existingOpt = monthlyReviewRepository.findByUserIdAndMonth(review.getUserId(), review.getMonth());
        if (existingOpt.isPresent()) {
            MonthlyReview existing = existingOpt.get();
            existing.setThisMonthChecklist(review.getThisMonthChecklist());
            existing.setThisMonthAdmissions(review.getThisMonthAdmissions());
            existing.setThisMonthCollection(review.getThisMonthCollection());
            existing.setNextMonthChecklist(review.getNextMonthChecklist());
            existing.setNextMonthAdmissions(review.getNextMonthAdmissions());
            existing.setNextMonthCollection(review.getNextMonthCollection());
            return monthlyReviewRepository.save(existing);
        } else {
            return monthlyReviewRepository.save(review);
        }
    }
}

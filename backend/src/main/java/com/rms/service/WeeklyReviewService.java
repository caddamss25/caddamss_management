package com.rms.service;

import com.rms.model.WeeklyReview;
import com.rms.repository.WeeklyReviewRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional
public class WeeklyReviewService {

    @Autowired
    private WeeklyReviewRepository weeklyReviewRepository;

    public List<WeeklyReview> getReviewsByUserId(String userId) {
        return weeklyReviewRepository.findByUserId(userId);
    }

    public Optional<WeeklyReview> getReviewByUserIdAndStartDate(String userId, String startDate) {
        return weeklyReviewRepository.findByUserIdAndWeekStartDate(userId, startDate);
    }

    public WeeklyReview saveOrUpdateReview(WeeklyReview review) {
        if (review.getId() == null || review.getId().isBlank()) {
            review.setId(UUID.randomUUID().toString());
        }
        
        Optional<WeeklyReview> existingOpt = weeklyReviewRepository.findByUserIdAndWeekStartDate(review.getUserId(), review.getWeekStartDate());
        if (existingOpt.isPresent()) {
            WeeklyReview existing = existingOpt.get();
            existing.setWeekEndDate(review.getWeekEndDate());
            existing.setThisWeekChecklist(review.getThisWeekChecklist());
            existing.setThisWeekAdmissions(review.getThisWeekAdmissions());
            existing.setThisWeekCollection(review.getThisWeekCollection());
            existing.setNextWeekChecklist(review.getNextWeekChecklist());
            existing.setNextWeekAdmissions(review.getNextWeekAdmissions());
            existing.setNextWeekCollection(review.getNextWeekCollection());
            return weeklyReviewRepository.save(existing);
        } else {
            return weeklyReviewRepository.save(review);
        }
    }

    public int getSumOfAdmissionsByUserId(String userId) {
        return weeklyReviewRepository.findByUserId(userId).stream()
                .mapToInt(WeeklyReview::getThisWeekAdmissions)
                .sum();
    }

    public int getGlobalSumOfAdmissions() {
        return weeklyReviewRepository.findAll().stream()
                .mapToInt(WeeklyReview::getThisWeekAdmissions)
                .sum();
    }
}

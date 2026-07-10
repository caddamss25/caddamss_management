package com.rms.controller;

import com.rms.model.User;
import com.rms.model.WeeklyReview;
import com.rms.model.MonthlyReview;
import com.rms.repository.UserRepository;
import com.rms.service.WeeklyReviewService;
import com.rms.service.MonthlyReviewService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.security.Principal;
import java.util.List;
import java.util.Map;
import java.util.Optional;

@RestController
@RequestMapping("/api/reviews")
public class ReviewController {

    @Autowired
    private WeeklyReviewService weeklyReviewService;

    @Autowired
    private MonthlyReviewService monthlyReviewService;

    @Autowired
    private UserRepository userRepository;

    private User getAuthenticatedUser(Principal principal) {
        if (principal == null) {
            throw new org.springframework.security.authentication.BadCredentialsException("Unauthenticated");
        }
        return userRepository.findByEmail(principal.getName())
                .orElseThrow(() -> new org.springframework.security.authentication.BadCredentialsException("User not found"));
    }

    private void validateAccess(User authUser, String targetUserId) {
        if (!"ADMIN".equalsIgnoreCase(authUser.getRole()) && !authUser.getId().equals(targetUserId)) {
            throw new org.springframework.security.access.AccessDeniedException("Access Denied: You do not have permissions to modify this user's data.");
        }
    }

    // --- WEEKLY REVIEWS ---

    @GetMapping("/weekly/{userId}")
    public ResponseEntity<?> getWeeklyReviews(@PathVariable String userId, Principal principal) {
        try {
            User authUser = getAuthenticatedUser(principal);
            validateAccess(authUser, userId);
            List<WeeklyReview> reviews = weeklyReviewService.getReviewsByUserId(userId);
            return ResponseEntity.ok(reviews);
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of("error", e.getMessage()));
        }
    }

    @GetMapping("/weekly/{userId}/search")
    public ResponseEntity<?> getWeeklyReviewByStartDate(
            @PathVariable String userId,
            @RequestParam String startDate,
            Principal principal) {
        try {
            User authUser = getAuthenticatedUser(principal);
            validateAccess(authUser, userId);
            Optional<WeeklyReview> review = weeklyReviewService.getReviewByUserIdAndStartDate(userId, startDate);
            return ResponseEntity.ok(review.orElse(new WeeklyReview()));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of("error", e.getMessage()));
        }
    }

    @PostMapping("/weekly/{userId}")
    public ResponseEntity<?> saveWeeklyReview(
            @PathVariable String userId,
            @RequestBody WeeklyReview review,
            Principal principal) {
        try {
            User authUser = getAuthenticatedUser(principal);
            validateAccess(authUser, userId);
            review.setUserId(userId);
            WeeklyReview saved = weeklyReviewService.saveOrUpdateReview(review);
            return ResponseEntity.ok(saved);
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of("error", e.getMessage()));
        }
    }

    // --- MONTHLY REVIEWS ---

    @GetMapping("/monthly/{userId}")
    public ResponseEntity<?> getMonthlyReviews(@PathVariable String userId, Principal principal) {
        try {
            User authUser = getAuthenticatedUser(principal);
            validateAccess(authUser, userId);
            List<MonthlyReview> reviews = monthlyReviewService.getReviewsByUserId(userId);
            return ResponseEntity.ok(reviews);
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of("error", e.getMessage()));
        }
    }

    @GetMapping("/monthly/{userId}/search")
    public ResponseEntity<?> getMonthlyReviewByMonth(
            @PathVariable String userId,
            @RequestParam String month,
            Principal principal) {
        try {
            User authUser = getAuthenticatedUser(principal);
            validateAccess(authUser, userId);
            Optional<MonthlyReview> review = monthlyReviewService.getReviewByUserIdAndMonth(userId, month);
            return ResponseEntity.ok(review.orElse(new MonthlyReview()));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of("error", e.getMessage()));
        }
    }

    @PostMapping("/monthly/{userId}")
    public ResponseEntity<?> saveMonthlyReview(
            @PathVariable String userId,
            @RequestBody MonthlyReview review,
            Principal principal) {
        try {
            User authUser = getAuthenticatedUser(principal);
            validateAccess(authUser, userId);
            review.setUserId(userId);
            MonthlyReview saved = monthlyReviewService.saveOrUpdateReview(review);
            return ResponseEntity.ok(saved);
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of("error", e.getMessage()));
        }
    }

    // --- GENERAL STATS ---

    @GetMapping("/stats/{userId}")
    public ResponseEntity<?> getUserStats(@PathVariable String userId, Principal principal) {
        try {
            User authUser = getAuthenticatedUser(principal);
            validateAccess(authUser, userId);
            
            int yourAdmissions = weeklyReviewService.getSumOfAdmissionsByUserId(userId);
            int totalAdmissions = weeklyReviewService.getGlobalSumOfAdmissions();
            
            return ResponseEntity.ok(Map.of(
                "yourAdmissions", yourAdmissions,
                "totalAdmissions", totalAdmissions
            ));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of("error", e.getMessage()));
        }
    }
}

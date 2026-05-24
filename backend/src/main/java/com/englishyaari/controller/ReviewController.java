package com.englishyaari.controller;

import com.englishyaari.dto.request.CreateReviewRequest;
import com.englishyaari.dto.response.ApiResponse;
import com.englishyaari.dto.response.ReviewResponse;
import com.englishyaari.entity.User;
import com.englishyaari.service.ReviewService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/v1/reviews")
@RequiredArgsConstructor
public class ReviewController {

    private final ReviewService reviewService;

    @PostMapping
    @PreAuthorize("hasRole('STUDENT')")
    public ResponseEntity<ApiResponse<ReviewResponse>> createReview(
            @AuthenticationPrincipal User user,
            @Valid @RequestBody CreateReviewRequest request) {
        ReviewResponse review = reviewService.createReview(user.getId(), request);
        return ResponseEntity.ok(ApiResponse.success("Review submitted successfully", review));
    }
}

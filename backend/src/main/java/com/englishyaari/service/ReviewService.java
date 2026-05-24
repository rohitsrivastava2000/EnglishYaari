package com.englishyaari.service;

import com.englishyaari.dto.request.CreateReviewRequest;
import com.englishyaari.dto.response.ReviewResponse;
import com.englishyaari.entity.Booking;
import com.englishyaari.entity.Review;
import com.englishyaari.entity.TutorProfile;
import com.englishyaari.entity.User;
import com.englishyaari.exception.BadRequestException;
import com.englishyaari.exception.ResourceNotFoundException;
import com.englishyaari.repository.BookingRepository;
import com.englishyaari.repository.ReviewRepository;
import com.englishyaari.repository.TutorProfileRepository;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.UUID;

@Slf4j
@Service
@RequiredArgsConstructor
public class ReviewService {

    private final ReviewRepository reviewRepository;
    private final BookingRepository bookingRepository;
    private final TutorProfileRepository tutorProfileRepository;
    private final ObjectMapper objectMapper;

    @Transactional
    public ReviewResponse createReview(UUID reviewerUserId, CreateReviewRequest request) {
        // Check if booking exists
        Booking booking = bookingRepository.findById(request.getBookingId())
                .orElseThrow(() -> new ResourceNotFoundException("Booking", "id", request.getBookingId()));
        
        // Verify reviewer is the student of this booking
        if (!booking.getStudent().getUser().getId().equals(reviewerUserId)) {
            throw new BadRequestException("You can only review your own bookings");
        }
        
        // Check if session is completed
        if (booking.getSessionStatus() != Booking.SessionStatus.COMPLETED) {
            throw new BadRequestException("You can only review completed sessions");
        }
        
        // Check if review already exists
        if (reviewRepository.existsByBookingId(request.getBookingId())) {
            throw new BadRequestException("You have already reviewed this session");
        }
        
        User reviewer = booking.getStudent().getUser();
        User reviewedUser = booking.getTutor().getUser();
        
        String aspectsJson = null;
        if (request.getAspects() != null) {
            try {
                aspectsJson = objectMapper.writeValueAsString(request.getAspects());
            } catch (Exception e) {
                log.error("Error serializing aspects", e);
            }
        }
        
        Review review = Review.builder()
                .booking(booking)
                .reviewer(reviewer)
                .reviewedUser(reviewedUser)
                .rating(request.getRating())
                .reviewText(request.getReviewText())
                .aspects(aspectsJson)
                .isVerifiedSession(true)
                .build();
        
        review = reviewRepository.save(review);
        
        // Update tutor's average rating
        updateTutorRating(booking.getTutor());
        
        return mapToResponse(review);
    }

    @Transactional(readOnly = true)
    public Page<ReviewResponse> getTutorReviews(UUID tutorUserId, Pageable pageable) {
        TutorProfile tutor = tutorProfileRepository.findByUserId(tutorUserId)
                .orElseThrow(() -> new ResourceNotFoundException("Tutor profile", "userId", tutorUserId));
        
        return reviewRepository.findByReviewedUserId(tutor.getUser().getId(), pageable)
                .map(this::mapToResponse);
    }

    @Transactional(readOnly = true)
    public Page<ReviewResponse> getReviewsByTutorId(UUID tutorId, Pageable pageable) {
        TutorProfile tutor = tutorProfileRepository.findById(tutorId)
                .orElseThrow(() -> new ResourceNotFoundException("Tutor", "id", tutorId));
        
        return reviewRepository.findByReviewedUserId(tutor.getUser().getId(), pageable)
                .map(this::mapToResponse);
    }

    private void updateTutorRating(TutorProfile tutor) {
        Double avgRating = reviewRepository.calculateAverageRatingForUser(tutor.getUser().getId());
        int reviewCount = reviewRepository.countReviewsForUser(tutor.getUser().getId());
        
        if (avgRating != null) {
            tutor.setAverageRating(BigDecimal.valueOf(avgRating));
        }
        tutor.setTotalReviews(reviewCount);
        
        tutorProfileRepository.save(tutor);
    }

    private ReviewResponse mapToResponse(Review review) {
        return ReviewResponse.builder()
                .id(review.getId())
                .bookingId(review.getBooking().getId())
                .reviewerId(review.getReviewer().getId())
                .reviewerName(review.getReviewer().getFullName())
                .reviewerProfileImage(review.getReviewer().getProfileImageUrl())
                .rating(review.getRating())
                .reviewText(review.getReviewText())
                .aspects(review.getAspects())
                .createdAt(review.getCreatedAt())
                .build();
    }
}

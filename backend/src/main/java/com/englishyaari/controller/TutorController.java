package com.englishyaari.controller;

import com.englishyaari.dto.request.CreateAvailabilitySlotRequest;
import com.englishyaari.dto.request.UpdateTutorProfileRequest;
import com.englishyaari.dto.response.ApiResponse;
import com.englishyaari.dto.response.AvailabilitySlotResponse;
import com.englishyaari.dto.response.PaginatedResponse;
import com.englishyaari.dto.response.ReviewResponse;
import com.englishyaari.dto.response.TutorListItemResponse;
import com.englishyaari.dto.response.TutorProfileResponse;
import com.englishyaari.entity.User;
import com.englishyaari.service.ReviewService;
import com.englishyaari.service.TutorService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/v1/tutors")
@RequiredArgsConstructor
public class TutorController {

    private final TutorService tutorService;
    private final ReviewService reviewService;

    // Public endpoints

    @GetMapping
    public ResponseEntity<PaginatedResponse<TutorListItemResponse>> getAllTutors(
            @AuthenticationPrincipal User user,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size,
            @RequestParam(required = false) BigDecimal minPrice,
            @RequestParam(required = false) BigDecimal maxPrice,
            @RequestParam(defaultValue = "averageRating") String sortBy,
            @RequestParam(defaultValue = "desc") String sortDir) {
        
        Sort sort = sortDir.equalsIgnoreCase("asc") 
                ? Sort.by(sortBy).ascending() 
                : Sort.by(sortBy).descending();
        
        UUID currentUserId = user != null ? user.getId() : null;
        Page<TutorListItemResponse> tutors = tutorService.getAllTutors(
                currentUserId, minPrice, maxPrice, PageRequest.of(page, size, sort));
        
        return ResponseEntity.ok(PaginatedResponse.of(
                tutors.getContent(), page, size, tutors.getTotalElements()));
    }

    @GetMapping("/featured")
    public ResponseEntity<ApiResponse<List<TutorListItemResponse>>> getFeaturedTutors(
            @AuthenticationPrincipal User user) {
        UUID currentUserId = user != null ? user.getId() : null;
        List<TutorListItemResponse> tutors = tutorService.getFeaturedTutors(currentUserId);
        return ResponseEntity.ok(ApiResponse.success(tutors));
    }

    @GetMapping("/{tutorId}")
    public ResponseEntity<ApiResponse<TutorProfileResponse>> getTutorById(
            @PathVariable UUID tutorId,
            @AuthenticationPrincipal User user) {
        UUID currentUserId = user != null ? user.getId() : null;
        TutorProfileResponse profile = tutorService.getTutorById(tutorId, currentUserId);
        return ResponseEntity.ok(ApiResponse.success(profile));
    }

    @GetMapping("/{tutorId}/reviews")
    public ResponseEntity<PaginatedResponse<ReviewResponse>> getTutorReviews(
            @PathVariable UUID tutorId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        Page<ReviewResponse> reviews = reviewService.getReviewsByTutorId(
                tutorId, PageRequest.of(page, size));
        return ResponseEntity.ok(PaginatedResponse.of(
                reviews.getContent(), page, size, reviews.getTotalElements()));
    }

    @GetMapping("/{tutorId}/availability")
    public ResponseEntity<ApiResponse<List<AvailabilitySlotResponse>>> getTutorAvailability(
            @PathVariable UUID tutorId) {
        List<AvailabilitySlotResponse> slots = tutorService.getTutorAvailability(tutorId);
        return ResponseEntity.ok(ApiResponse.success(slots));
    }

    // Tutor-only endpoints

    @GetMapping("/profile")
    @PreAuthorize("hasRole('TUTOR')")
    public ResponseEntity<ApiResponse<TutorProfileResponse>> getProfile(@AuthenticationPrincipal User user) {
        TutorProfileResponse profile = tutorService.getProfile(user.getId());
        return ResponseEntity.ok(ApiResponse.success(profile));
    }

    @PutMapping("/profile")
    @PreAuthorize("hasRole('TUTOR')")
    public ResponseEntity<ApiResponse<TutorProfileResponse>> updateProfile(
            @AuthenticationPrincipal User user,
            @Valid @RequestBody UpdateTutorProfileRequest request) {
        TutorProfileResponse profile = tutorService.updateProfile(user.getId(), request);
        return ResponseEntity.ok(ApiResponse.success(profile));
    }

    @GetMapping("/availability-slots")
    @PreAuthorize("hasRole('TUTOR')")
    public ResponseEntity<ApiResponse<List<AvailabilitySlotResponse>>> getAvailabilitySlots(
            @AuthenticationPrincipal User user) {
        List<AvailabilitySlotResponse> slots = tutorService.getAvailabilitySlots(user.getId());
        return ResponseEntity.ok(ApiResponse.success(slots));
    }

    @PostMapping("/availability-slots")
    @PreAuthorize("hasRole('TUTOR')")
    public ResponseEntity<ApiResponse<Void>> addAvailabilitySlot(
            @AuthenticationPrincipal User user,
            @Valid @RequestBody CreateAvailabilitySlotRequest request) {
        tutorService.addAvailabilitySlot(user.getId(), request);
        return ResponseEntity.ok(ApiResponse.success("Availability slot added successfully", null));
    }

    @DeleteMapping("/availability-slots/{slotId}")
    @PreAuthorize("hasRole('TUTOR')")
    public ResponseEntity<ApiResponse<Void>> deleteAvailabilitySlot(
            @AuthenticationPrincipal User user,
            @PathVariable UUID slotId) {
        tutorService.deleteAvailabilitySlot(user.getId(), slotId);
        return ResponseEntity.ok(ApiResponse.success("Availability slot deleted successfully", null));
    }
}

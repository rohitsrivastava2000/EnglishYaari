package com.englishyaari.dto.response;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class TutorProfileResponse {
    
    private UUID tutorId;
    private UUID userId;
    private String fullName;
    private String phoneNumber;
    private String email;
    private String profileImageUrl;
    private String bio;
    private Integer yearsOfExperience;
    private BigDecimal hourlyRate;
    private Integer totalCompletedSessions;
    private BigDecimal averageRating;
    private Integer totalReviews;
    private String introVideoUrl;
    private String verificationStatus;
    private Boolean isFeatured;
    private List<String> languagesSpoken;
    private List<String> specializations;
    private String availabilityStatus;
    private String country;
    private String timezone;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
    private Boolean isFavorite;
}

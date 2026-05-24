package com.englishyaari.dto.response;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.util.UUID;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class TutorListItemResponse {
    
    private UUID tutorId;
    private UUID userId;
    private String fullName;
    private String profileImageUrl;
    private String bio;
    private Integer yearsOfExperience;
    private BigDecimal hourlyRate;
    private BigDecimal averageRating;
    private Integer totalReviews;
    private Integer totalCompletedSessions;
    private String verificationStatus;
    private Boolean isFeatured;
    private String availabilityStatus;
    private Boolean isFavorite;
}

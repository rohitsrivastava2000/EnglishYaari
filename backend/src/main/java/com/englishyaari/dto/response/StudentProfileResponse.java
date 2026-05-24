package com.englishyaari.dto.response;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.UUID;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class StudentProfileResponse {
    
    private UUID studentId;
    private UUID userId;
    private String fullName;
    private String phoneNumber;
    private String email;
    private String profileImageUrl;
    private String bio;
    private String learningLevel;
    private String country;
    private String timezone;
    private Integer preferredSessionDuration;
    private Integer completedSessionsCount;
    private Integer totalSessionsCount;
    private BigDecimal averageRating;
    private BigDecimal walletBalance;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
}

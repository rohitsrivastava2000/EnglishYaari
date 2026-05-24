package com.englishyaari.dto.response;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.UUID;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AuthResponse {
    
    private UUID userId;
    private String phoneNumber;
    private String fullName;
    private String role;
    private boolean isProfileComplete;
    private String accessToken;
    private String refreshToken;
    private long expiresIn;
    private String tokenType;
}

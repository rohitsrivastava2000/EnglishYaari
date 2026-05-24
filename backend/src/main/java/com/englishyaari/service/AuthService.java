package com.englishyaari.service;

import com.englishyaari.dto.request.SendOtpRequest;
import com.englishyaari.dto.request.VerifyOtpRequest;
import com.englishyaari.dto.response.AuthResponse;
import com.englishyaari.entity.StudentProfile;
import com.englishyaari.entity.TutorProfile;
import com.englishyaari.entity.User;
import com.englishyaari.entity.User.UserRole;
import com.englishyaari.exception.BadRequestException;
import com.englishyaari.repository.StudentProfileRepository;
import com.englishyaari.repository.TutorProfileRepository;
import com.englishyaari.repository.UserRepository;
import com.englishyaari.security.JwtTokenProvider;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.Map;
import java.util.Optional;
import java.util.Random;
import java.util.concurrent.ConcurrentHashMap;

@Slf4j
@Service
@RequiredArgsConstructor
public class AuthService {

    private final UserRepository userRepository;
    private final StudentProfileRepository studentProfileRepository;
    private final TutorProfileRepository tutorProfileRepository;
    private final JwtTokenProvider jwtTokenProvider;

    // In-memory OTP store (In production, use Redis)
    private final Map<String, OtpData> otpStore = new ConcurrentHashMap<>();

    @Transactional(readOnly = true)
    public Map<String, Object> sendOtp(SendOtpRequest request) {
        String phoneNumber = normalizePhoneNumber(request.getPhoneNumber());
        
        // Generate OTP
        String otp = generateOtp();
        
        // Store OTP with expiry (In production, send via SMS and store in Redis)
        otpStore.put(phoneNumber, new OtpData(otp, System.currentTimeMillis() + 600000)); // 10 minutes expiry
        
        log.info("OTP generated for {}: {} (Development mode - OTP logged)", phoneNumber, otp);
        
        return Map.of(
                "phoneNumber", phoneNumber,
                "otpExpirySeconds", 600,
                "resendAfterSeconds", 30,
                "otp", otp // Only in development mode
        );
    }

    @Transactional
    public AuthResponse verifyOtpAndRegister(VerifyOtpRequest request) {
        String phoneNumber = normalizePhoneNumber(request.getPhoneNumber());
        
        // Verify OTP
        OtpData otpData = otpStore.get(phoneNumber);
        if (otpData == null) {
            throw new BadRequestException("OTP not found. Please request a new OTP.");
        }
        
        if (System.currentTimeMillis() > otpData.expiry) {
            otpStore.remove(phoneNumber);
            throw new BadRequestException("OTP has expired. Please request a new OTP.");
        }
        
        if (!otpData.otp.equals(request.getOtp())) {
            throw new BadRequestException("Invalid OTP. Please try again.");
        }
        
        // OTP verified, remove from store
        otpStore.remove(phoneNumber);
        
        // Check if user exists
        Optional<User> existingUser = userRepository.findByPhoneNumber(phoneNumber);
        User user;
        
        if (existingUser.isPresent()) {
            user = existingUser.get();
            // Update FCM token if provided
            if (request.getDeviceId() != null) {
                user.setFcmToken(request.getDeviceId());
                userRepository.save(user);
            }
        } else {
            // Create new user
            UserRole role = UserRole.valueOf(request.getUserRole());
            
            user = User.builder()
                    .phoneNumber(phoneNumber)
                    .fullName(request.getFullName())
                    .role(role)
                    .fcmToken(request.getDeviceId())
                    .isVerified(true)
                    .build();
            
            user = userRepository.save(user);
            
            // Create profile based on role
            if (role == UserRole.STUDENT) {
                StudentProfile studentProfile = StudentProfile.builder()
                        .user(user)
                        .build();
                studentProfileRepository.save(studentProfile);
            } else if (role == UserRole.TUTOR) {
                TutorProfile tutorProfile = TutorProfile.builder()
                        .user(user)
                        .hourlyRate(new BigDecimal("500")) // Default hourly rate
                        .verificationStatus(TutorProfile.VerificationStatus.VERIFIED) // Auto-verify for dev
                        .bio("Experienced English tutor ready to help you learn!")
                        .yearsOfExperience(1)
                        .build();
                tutorProfileRepository.save(tutorProfile);
            }
        }
        
        // Generate tokens
        String accessToken = jwtTokenProvider.generateAccessToken(user.getId(), user.getRole().name());
        String refreshToken = jwtTokenProvider.generateRefreshToken(user.getId());
        
        return AuthResponse.builder()
                .userId(user.getId())
                .phoneNumber(user.getPhoneNumber())
                .fullName(user.getFullName())
                .role(user.getRole().name())
                .isProfileComplete(isProfileComplete(user))
                .accessToken(accessToken)
                .refreshToken(refreshToken)
                .expiresIn(jwtTokenProvider.getExpirationInSeconds())
                .tokenType("Bearer")
                .build();
    }

    public AuthResponse refreshToken(String refreshToken) {
        if (!jwtTokenProvider.validateToken(refreshToken) || !jwtTokenProvider.isRefreshToken(refreshToken)) {
            throw new BadRequestException("Invalid or expired refresh token");
        }
        
        var userId = jwtTokenProvider.getUserIdFromToken(refreshToken);
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new BadRequestException("User not found"));
        
        String newAccessToken = jwtTokenProvider.generateAccessToken(user.getId(), user.getRole().name());
        
        return AuthResponse.builder()
                .userId(user.getId())
                .phoneNumber(user.getPhoneNumber())
                .fullName(user.getFullName())
                .role(user.getRole().name())
                .accessToken(newAccessToken)
                .expiresIn(jwtTokenProvider.getExpirationInSeconds())
                .tokenType("Bearer")
                .build();
    }

    private String normalizePhoneNumber(String phoneNumber) {
        // Remove all non-digit characters except +
        String normalized = phoneNumber.replaceAll("[^\\d+]", "");
        if (!normalized.startsWith("+")) {
            normalized = "+91" + normalized; // Default to India if no country code
        }
        return normalized;
    }

    private String generateOtp() {
        Random random = new Random();
        int otp = 100000 + random.nextInt(900000);
        return String.valueOf(otp);
    }

    private boolean isProfileComplete(User user) {
        if (user.getRole() == UserRole.STUDENT) {
            return studentProfileRepository.existsByUserId(user.getId());
        } else if (user.getRole() == UserRole.TUTOR) {
            Optional<TutorProfile> profile = tutorProfileRepository.findByUserId(user.getId());
            return profile.isPresent() && profile.get().getHourlyRate().compareTo(BigDecimal.ZERO) > 0;
        }
        return true;
    }

    private record OtpData(String otp, long expiry) {}
}

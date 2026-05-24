package com.englishyaari.service;

import com.englishyaari.dto.request.UpdateStudentProfileRequest;
import com.englishyaari.dto.response.StudentProfileResponse;
import com.englishyaari.entity.StudentProfile;
import com.englishyaari.entity.User;
import com.englishyaari.exception.ResourceNotFoundException;
import com.englishyaari.repository.StudentProfileRepository;
import com.englishyaari.repository.UserRepository;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

@Slf4j
@Service
@RequiredArgsConstructor
public class StudentService {

    private final StudentProfileRepository studentProfileRepository;
    private final UserRepository userRepository;
    private final ObjectMapper objectMapper;

    @Transactional(readOnly = true)
    public StudentProfileResponse getProfile(UUID userId) {
        StudentProfile profile = studentProfileRepository.findByUserIdWithUser(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Student profile", "userId", userId));
        
        return mapToResponse(profile);
    }

    @Transactional
    public StudentProfileResponse updateProfile(UUID userId, UpdateStudentProfileRequest request) {
        StudentProfile profile = studentProfileRepository.findByUserId(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Student profile", "userId", userId));
        
        if (request.getBio() != null) {
            profile.setBio(request.getBio());
        }
        if (request.getLearningLevel() != null) {
            profile.setLearningLevel(StudentProfile.LearningLevel.valueOf(request.getLearningLevel()));
        }
        if (request.getCountry() != null) {
            profile.setCountry(request.getCountry());
        }
        if (request.getTimezone() != null) {
            profile.setTimezone(request.getTimezone());
        }
        if (request.getPreferredSessionDuration() != null) {
            profile.setPreferredSessionDuration(request.getPreferredSessionDuration());
        }
        if (request.getNotificationPreferences() != null) {
            try {
                profile.setNotificationPreferences(objectMapper.writeValueAsString(request.getNotificationPreferences()));
            } catch (Exception e) {
                log.error("Error serializing notification preferences", e);
            }
        }
        
        profile = studentProfileRepository.save(profile);
        return mapToResponse(profile);
    }

    @Transactional
    public StudentProfileResponse updateProfileImage(UUID userId, String imageUrl) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User", "id", userId));
        
        user.setProfileImageUrl(imageUrl);
        userRepository.save(user);
        
        return getProfile(userId);
    }

    private StudentProfileResponse mapToResponse(StudentProfile profile) {
        User user = profile.getUser();
        return StudentProfileResponse.builder()
                .studentId(profile.getId())
                .userId(user.getId())
                .fullName(user.getFullName())
                .phoneNumber(user.getPhoneNumber())
                .email(user.getEmail())
                .profileImageUrl(user.getProfileImageUrl())
                .bio(profile.getBio())
                .learningLevel(profile.getLearningLevel() != null ? profile.getLearningLevel().name() : null)
                .country(profile.getCountry())
                .timezone(profile.getTimezone())
                .preferredSessionDuration(profile.getPreferredSessionDuration())
                .completedSessionsCount(profile.getCompletedSessionsCount())
                .totalSessionsCount(profile.getTotalSessionsCount())
                .averageRating(profile.getAverageRating())
                .walletBalance(profile.getWalletBalance())
                .createdAt(profile.getCreatedAt())
                .updatedAt(profile.getUpdatedAt())
                .build();
    }
}

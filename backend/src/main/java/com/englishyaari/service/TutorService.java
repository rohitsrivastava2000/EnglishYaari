package com.englishyaari.service;

import com.englishyaari.dto.request.CreateAvailabilitySlotRequest;
import com.englishyaari.dto.request.UpdateTutorProfileRequest;
import com.englishyaari.dto.response.AvailabilitySlotResponse;
import com.englishyaari.dto.response.TutorListItemResponse;
import com.englishyaari.dto.response.TutorProfileResponse;
import com.englishyaari.entity.TutorAvailabilitySlot;
import com.englishyaari.entity.TutorProfile;
import com.englishyaari.entity.User;
import com.englishyaari.exception.ResourceNotFoundException;
import com.englishyaari.repository.FavoriteRepository;
import com.englishyaari.repository.TutorAvailabilitySlotRepository;
import com.englishyaari.repository.TutorProfileRepository;
import com.englishyaari.repository.UserRepository;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.Arrays;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
public class TutorService {

    private final TutorProfileRepository tutorProfileRepository;
    private final TutorAvailabilitySlotRepository slotRepository;
    private final FavoriteRepository favoriteRepository;
    private final UserRepository userRepository;
    private final ObjectMapper objectMapper;

    @Transactional(readOnly = true)
    public TutorProfileResponse getProfile(UUID userId) {
        TutorProfile profile = tutorProfileRepository.findByUserIdWithUser(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Tutor profile", "userId", userId));
        
        return mapToResponse(profile, null);
    }

    @Transactional(readOnly = true)
    public TutorProfileResponse getTutorById(UUID tutorId, UUID currentUserId) {
        TutorProfile profile = tutorProfileRepository.findById(tutorId)
                .orElseThrow(() -> new ResourceNotFoundException("Tutor", "id", tutorId));
        
        Boolean isFavorite = null;
        if (currentUserId != null) {
            var studentProfile = userRepository.findById(currentUserId)
                    .map(User::getStudentProfile);
            if (studentProfile.isPresent()) {
                isFavorite = favoriteRepository.existsByStudentIdAndTutorId(
                        studentProfile.get().getId(), tutorId);
            }
        }
        
        return mapToResponse(profile, isFavorite);
    }

    @Transactional
    public TutorProfileResponse updateProfile(UUID userId, UpdateTutorProfileRequest request) {
        TutorProfile profile = tutorProfileRepository.findByUserId(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Tutor profile", "userId", userId));
        
        if (request.getBio() != null) {
            profile.setBio(request.getBio());
        }
        if (request.getYearsOfExperience() != null) {
            profile.setYearsOfExperience(request.getYearsOfExperience());
        }
        if (request.getHourlyRate() != null) {
            profile.setHourlyRate(request.getHourlyRate());
        }
        if (request.getIntroVideoUrl() != null) {
            profile.setIntroVideoUrl(request.getIntroVideoUrl());
        }
        if (request.getLanguagesSpoken() != null) {
            profile.setLanguagesSpoken(String.join(",", request.getLanguagesSpoken()));
        }
        if (request.getSpecializations() != null) {
            try {
                profile.setSpecializations(objectMapper.writeValueAsString(request.getSpecializations()));
            } catch (Exception e) {
                log.error("Error serializing specializations", e);
            }
        }
        if (request.getCertifications() != null) {
            try {
                profile.setCertifications(objectMapper.writeValueAsString(request.getCertifications()));
            } catch (Exception e) {
                log.error("Error serializing certifications", e);
            }
        }
        if (request.getEducation() != null) {
            try {
                profile.setEducation(objectMapper.writeValueAsString(request.getEducation()));
            } catch (Exception e) {
                log.error("Error serializing education", e);
            }
        }
        if (request.getCountry() != null) {
            profile.setCountry(request.getCountry());
        }
        if (request.getTimezone() != null) {
            profile.setTimezone(request.getTimezone());
        }
        
        // If this is the first time setting hourly rate, request verification
        if (profile.getVerificationStatus() == TutorProfile.VerificationStatus.UNVERIFIED
                && profile.getHourlyRate().compareTo(BigDecimal.ZERO) > 0) {
            profile.setVerificationStatus(TutorProfile.VerificationStatus.PENDING);
        }
        
        profile = tutorProfileRepository.save(profile);
        return mapToResponse(profile, null);
    }

    @Transactional(readOnly = true)
    public Page<TutorListItemResponse> getAllTutors(UUID currentUserId, BigDecimal minPrice, 
            BigDecimal maxPrice, Pageable pageable) {
        
        Page<TutorProfile> tutors;
        if (minPrice != null && maxPrice != null) {
            tutors = tutorProfileRepository.findVerifiedTutorsInPriceRange(minPrice, maxPrice, pageable);
        } else {
            tutors = tutorProfileRepository.findAllVerifiedTutors(pageable);
        }
        
        return tutors.map(profile -> mapToListItem(profile, currentUserId));
    }

    @Transactional(readOnly = true)
    public List<TutorListItemResponse> getFeaturedTutors(UUID currentUserId) {
        List<TutorProfile> tutors = tutorProfileRepository.findFeaturedTutors();
        return tutors.stream()
                .map(profile -> mapToListItem(profile, currentUserId))
                .collect(Collectors.toList());
    }

    @Transactional
    public void addAvailabilitySlot(UUID userId, CreateAvailabilitySlotRequest request) {
        TutorProfile profile = tutorProfileRepository.findByUserId(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Tutor profile", "userId", userId));
        
        TutorAvailabilitySlot slot = TutorAvailabilitySlot.builder()
                .tutor(profile)
                .date(request.getDate())
                .dayOfWeek(request.getDayOfWeek())
                .startTime(request.getStartTime())
                .endTime(request.getEndTime())
                .isBooked(false)
                .isRecurring(request.getIsRecurring())
                .recurringUntil(request.getRecurringUntil() != null ? 
                        LocalDate.parse(request.getRecurringUntil()) : null)
                .maxSlotsPerDay(request.getMaxSlotsPerDay())
                .isActive(true)
                .build();
        
        slotRepository.save(slot);
        log.info("Added availability slot for tutor {} on date {}", userId, request.getDate());
    }

    @Transactional(readOnly = true)
    public List<AvailabilitySlotResponse> getAvailabilitySlots(UUID userId) {
        TutorProfile profile = tutorProfileRepository.findByUserId(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Tutor profile", "userId", userId));
        
        return slotRepository.findByTutorIdAndIsActiveTrue(profile.getId())
                .stream()
                .map(this::mapToSlotResponse)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<AvailabilitySlotResponse> getTutorAvailability(UUID tutorId) {
        // Get only future, unbooked, active slots
        return slotRepository.findByTutorIdAndIsActiveTrueAndIsBookedFalse(tutorId)
                .stream()
                .map(this::mapToSlotResponse)
                .collect(Collectors.toList());
    }

    @Transactional
    public void deleteAvailabilitySlot(UUID userId, UUID slotId) {
        TutorProfile profile = tutorProfileRepository.findByUserId(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Tutor profile", "userId", userId));
        
        slotRepository.deleteByTutorIdAndId(profile.getId(), slotId);
    }

    private AvailabilitySlotResponse mapToSlotResponse(TutorAvailabilitySlot slot) {
        return AvailabilitySlotResponse.builder()
                .id(slot.getId())
                .date(slot.getDate())
                .dayOfWeek(slot.getDayOfWeek())
                .startTime(slot.getStartTime())
                .endTime(slot.getEndTime())
                .isBooked(slot.getIsBooked())
                .isRecurring(slot.getIsRecurring())
                .isActive(slot.getIsActive())
                .build();
    }

    private TutorProfileResponse mapToResponse(TutorProfile profile, Boolean isFavorite) {
        User user = profile.getUser();
        return TutorProfileResponse.builder()
                .tutorId(profile.getId())
                .userId(user.getId())
                .fullName(user.getFullName())
                .phoneNumber(user.getPhoneNumber())
                .email(user.getEmail())
                .profileImageUrl(user.getProfileImageUrl())
                .bio(profile.getBio())
                .yearsOfExperience(profile.getYearsOfExperience())
                .hourlyRate(profile.getHourlyRate())
                .totalCompletedSessions(profile.getTotalCompletedSessions())
                .averageRating(profile.getAverageRating())
                .totalReviews(profile.getTotalReviews())
                .introVideoUrl(profile.getIntroVideoUrl())
                .verificationStatus(profile.getVerificationStatus().name())
                .isFeatured(profile.getIsFeatured())
                .languagesSpoken(profile.getLanguagesSpoken() != null ? 
                        Arrays.asList(profile.getLanguagesSpoken().split(",")) : null)
                .availabilityStatus(profile.getAvailabilityStatus().name())
                .country(profile.getCountry())
                .timezone(profile.getTimezone())
                .createdAt(profile.getCreatedAt())
                .updatedAt(profile.getUpdatedAt())
                .isFavorite(isFavorite)
                .build();
    }

    private TutorListItemResponse mapToListItem(TutorProfile profile, UUID currentUserId) {
        User user = profile.getUser();
        Boolean isFavorite = null;
        
        if (currentUserId != null) {
            var studentProfile = userRepository.findById(currentUserId)
                    .map(User::getStudentProfile);
            if (studentProfile.isPresent()) {
                isFavorite = favoriteRepository.existsByStudentIdAndTutorId(
                        studentProfile.get().getId(), profile.getId());
            }
        }
        
        return TutorListItemResponse.builder()
                .tutorId(profile.getId())
                .userId(user.getId())
                .fullName(user.getFullName())
                .profileImageUrl(user.getProfileImageUrl())
                .bio(profile.getBio())
                .yearsOfExperience(profile.getYearsOfExperience())
                .hourlyRate(profile.getHourlyRate())
                .averageRating(profile.getAverageRating())
                .totalReviews(profile.getTotalReviews())
                .totalCompletedSessions(profile.getTotalCompletedSessions())
                .verificationStatus(profile.getVerificationStatus().name())
                .isFeatured(profile.getIsFeatured())
                .availabilityStatus(profile.getAvailabilityStatus().name())
                .isFavorite(isFavorite)
                .build();
    }
}

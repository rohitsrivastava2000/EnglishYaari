package com.englishyaari.repository;

import com.englishyaari.entity.TutorProfile;
import com.englishyaari.entity.TutorProfile.VerificationStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface TutorProfileRepository extends JpaRepository<TutorProfile, UUID>, JpaSpecificationExecutor<TutorProfile> {
    
    Optional<TutorProfile> findByUserId(UUID userId);
    
    @Query("SELECT tp FROM TutorProfile tp JOIN FETCH tp.user u WHERE u.id = ?1")
    Optional<TutorProfile> findByUserIdWithUser(UUID userId);
    
    boolean existsByUserId(UUID userId);
    
    @Query("SELECT tp FROM TutorProfile tp JOIN FETCH tp.user u WHERE tp.verificationStatus = ?1")
    Page<TutorProfile> findByVerificationStatus(VerificationStatus status, Pageable pageable);
    
    @Query("SELECT tp FROM TutorProfile tp JOIN FETCH tp.user u WHERE tp.isFeatured = true ORDER BY tp.averageRating DESC")
    List<TutorProfile> findFeaturedTutors();
    
    @Query("SELECT tp FROM TutorProfile tp JOIN FETCH tp.user u WHERE tp.verificationStatus = 'VERIFIED' AND tp.hourlyRate BETWEEN ?1 AND ?2 ORDER BY tp.averageRating DESC")
    Page<TutorProfile> findVerifiedTutorsInPriceRange(BigDecimal minPrice, BigDecimal maxPrice, Pageable pageable);
    
    // For development: show all tutors regardless of verification status
    @Query("SELECT tp FROM TutorProfile tp JOIN FETCH tp.user u ORDER BY tp.averageRating DESC")
    Page<TutorProfile> findAllVerifiedTutors(Pageable pageable);
    
    // Show all tutors including unverified
    @Query("SELECT tp FROM TutorProfile tp JOIN FETCH tp.user u ORDER BY tp.createdAt DESC")
    Page<TutorProfile> findAllTutors(Pageable pageable);
    
    @Query("SELECT tp FROM TutorProfile tp WHERE tp.verificationStatus = 'VERIFIED' AND tp.averageRating >= ?1")
    List<TutorProfile> findTopRatedTutors(BigDecimal minRating);
}

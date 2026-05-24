package com.englishyaari.repository;

import com.englishyaari.entity.Review;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.util.Optional;
import java.util.UUID;

@Repository
public interface ReviewRepository extends JpaRepository<Review, UUID> {
    
    Optional<Review> findByBookingId(UUID bookingId);
    
    @Query("SELECT r FROM Review r WHERE r.reviewedUser.id = ?1 AND r.isHidden = false ORDER BY r.createdAt DESC")
    Page<Review> findByReviewedUserId(UUID userId, Pageable pageable);
    
    @Query("SELECT AVG(r.rating) FROM Review r WHERE r.reviewedUser.id = ?1 AND r.isHidden = false")
    Double calculateAverageRatingForUser(UUID userId);
    
    @Query("SELECT COUNT(r) FROM Review r WHERE r.reviewedUser.id = ?1 AND r.isHidden = false")
    int countReviewsForUser(UUID userId);
    
    boolean existsByBookingId(UUID bookingId);
}

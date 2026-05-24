package com.englishyaari.repository;

import com.englishyaari.entity.Coupon;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface CouponRepository extends JpaRepository<Coupon, UUID> {
    
    Optional<Coupon> findByCode(String code);
    
    @Query("SELECT c FROM Coupon c WHERE c.code = ?1 AND c.isActive = true AND c.validFrom <= ?2 AND c.validUntil >= ?2")
    Optional<Coupon> findValidCouponByCode(String code, LocalDate currentDate);
}

package com.englishyaari.repository;

import com.englishyaari.entity.Payment;
import com.englishyaari.entity.Payment.PaymentStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.util.Optional;
import java.util.UUID;

@Repository
public interface PaymentRepository extends JpaRepository<Payment, UUID> {
    
    Optional<Payment> findByBookingId(UUID bookingId);
    
    Optional<Payment> findByGatewayOrderId(String gatewayOrderId);
    
    Optional<Payment> findByGatewayPaymentId(String gatewayPaymentId);
    
    @Query("SELECT p FROM Payment p WHERE p.student.id = ?1 ORDER BY p.createdAt DESC")
    Page<Payment> findByStudentId(UUID studentId, Pageable pageable);
    
    @Query("SELECT p FROM Payment p WHERE p.tutor.id = ?1 ORDER BY p.createdAt DESC")
    Page<Payment> findByTutorId(UUID tutorId, Pageable pageable);
    
    @Query("SELECT p FROM Payment p WHERE p.student.id = ?1 AND p.paymentStatus = ?2")
    Page<Payment> findByStudentIdAndStatus(UUID studentId, PaymentStatus status, Pageable pageable);
}

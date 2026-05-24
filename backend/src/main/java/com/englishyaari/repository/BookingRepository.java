package com.englishyaari.repository;

import com.englishyaari.entity.Booking;
import com.englishyaari.entity.Booking.BookingStatus;
import com.englishyaari.entity.Booking.SessionStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface BookingRepository extends JpaRepository<Booking, UUID> {
    
    @Query("SELECT b FROM Booking b JOIN FETCH b.student s JOIN FETCH b.tutor t WHERE b.id = ?1")
    Optional<Booking> findByIdWithDetails(UUID id);
    
    @Query("SELECT b FROM Booking b WHERE b.student.id = ?1 ORDER BY b.sessionDate DESC, b.sessionStartTime DESC")
    Page<Booking> findByStudentId(UUID studentId, Pageable pageable);
    
    @Query("SELECT b FROM Booking b WHERE b.tutor.id = ?1 ORDER BY b.sessionDate DESC, b.sessionStartTime DESC")
    Page<Booking> findByTutorId(UUID tutorId, Pageable pageable);
    
    @Query("SELECT b FROM Booking b WHERE b.student.id = ?1 AND b.sessionStatus IN ?2 ORDER BY b.sessionDate, b.sessionStartTime")
    List<Booking> findByStudentIdAndSessionStatusIn(UUID studentId, List<SessionStatus> statuses);
    
    @Query("SELECT b FROM Booking b WHERE b.tutor.id = ?1 AND b.sessionStatus IN ?2 ORDER BY b.sessionDate, b.sessionStartTime")
    List<Booking> findByTutorIdAndSessionStatusIn(UUID tutorId, List<SessionStatus> statuses);
    
    @Query("SELECT COUNT(b) > 0 FROM Booking b WHERE b.tutor.id = ?1 AND b.sessionDate = ?2 AND b.sessionStartTime = ?3 AND b.bookingStatus != 'CANCELLED'")
    boolean existsConflictingBooking(UUID tutorId, LocalDate sessionDate, LocalTime sessionStartTime);
    
    @Query("SELECT b FROM Booking b WHERE b.sessionDate = ?1 AND b.sessionStatus = 'UPCOMING'")
    List<Booking> findUpcomingBookingsByDate(LocalDate date);
    
    @Query("SELECT COUNT(b) FROM Booking b WHERE b.student.id = ?1 AND b.sessionStatus = 'COMPLETED'")
    int countCompletedSessionsByStudent(UUID studentId);
    
    @Query("SELECT COUNT(b) FROM Booking b WHERE b.tutor.id = ?1 AND b.sessionStatus = 'COMPLETED'")
    int countCompletedSessionsByTutor(UUID tutorId);
}

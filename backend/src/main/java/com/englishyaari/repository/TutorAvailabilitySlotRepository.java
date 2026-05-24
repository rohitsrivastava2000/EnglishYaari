package com.englishyaari.repository;

import com.englishyaari.entity.TutorAvailabilitySlot;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public interface TutorAvailabilitySlotRepository extends JpaRepository<TutorAvailabilitySlot, UUID> {
    
    @Query("SELECT tas FROM TutorAvailabilitySlot tas WHERE tas.tutor.id = ?1 AND tas.isActive = true ORDER BY tas.date, tas.startTime")
    List<TutorAvailabilitySlot> findByTutorIdAndIsActiveTrue(UUID tutorId);
    
    @Query("SELECT tas FROM TutorAvailabilitySlot tas WHERE tas.tutor.id = ?1 AND tas.isActive = true AND tas.isBooked = false AND tas.date >= CURRENT_DATE ORDER BY tas.date, tas.startTime")
    List<TutorAvailabilitySlot> findByTutorIdAndIsActiveTrueAndIsBookedFalse(UUID tutorId);
    
    @Query("SELECT tas FROM TutorAvailabilitySlot tas WHERE tas.tutor.id = ?1 AND tas.dayOfWeek = ?2 AND tas.isActive = true")
    List<TutorAvailabilitySlot> findByTutorIdAndDayOfWeekAndIsActiveTrue(UUID tutorId, Integer dayOfWeek);
    
    void deleteByTutorIdAndId(UUID tutorId, UUID id);
}

package com.englishyaari.repository;

import com.englishyaari.entity.StudentProfile;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.util.Optional;
import java.util.UUID;

@Repository
public interface StudentProfileRepository extends JpaRepository<StudentProfile, UUID> {
    
    Optional<StudentProfile> findByUserId(UUID userId);
    
    @Query("SELECT sp FROM StudentProfile sp JOIN FETCH sp.user u WHERE u.id = ?1")
    Optional<StudentProfile> findByUserIdWithUser(UUID userId);
    
    boolean existsByUserId(UUID userId);
}

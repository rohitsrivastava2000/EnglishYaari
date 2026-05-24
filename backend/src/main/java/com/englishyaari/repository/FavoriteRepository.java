package com.englishyaari.repository;

import com.englishyaari.entity.Favorite;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.util.Optional;
import java.util.UUID;

@Repository
public interface FavoriteRepository extends JpaRepository<Favorite, UUID> {
    
    @Query("SELECT f FROM Favorite f JOIN FETCH f.tutor t JOIN FETCH t.user WHERE f.student.id = ?1")
    Page<Favorite> findByStudentId(UUID studentId, Pageable pageable);
    
    Optional<Favorite> findByStudentIdAndTutorId(UUID studentId, UUID tutorId);
    
    boolean existsByStudentIdAndTutorId(UUID studentId, UUID tutorId);
    
    void deleteByStudentIdAndTutorId(UUID studentId, UUID tutorId);
}

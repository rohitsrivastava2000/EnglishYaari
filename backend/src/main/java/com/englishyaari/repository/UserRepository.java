package com.englishyaari.repository;

import com.englishyaari.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.util.Optional;
import java.util.UUID;

@Repository
public interface UserRepository extends JpaRepository<User, UUID> {
    
    Optional<User> findByPhoneNumber(String phoneNumber);
    
    Optional<User> findByEmail(String email);
    
    boolean existsByPhoneNumber(String phoneNumber);
    
    boolean existsByEmail(String email);
    
    @Query("SELECT u FROM User u WHERE u.phoneNumber = ?1 AND u.isDeleted = false")
    Optional<User> findActiveUserByPhoneNumber(String phoneNumber);
    
    @Query("SELECT u FROM User u WHERE u.id = ?1 AND u.isDeleted = false AND u.isBlocked = false")
    Optional<User> findActiveUserById(UUID id);
}

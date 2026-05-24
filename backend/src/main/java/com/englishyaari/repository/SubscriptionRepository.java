package com.englishyaari.repository;

import com.englishyaari.entity.Subscription;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public interface SubscriptionRepository extends JpaRepository<Subscription, UUID> {
    
    @Query("SELECT s FROM Subscription s WHERE s.isActive = true ORDER BY s.price ASC")
    List<Subscription> findAllActiveSubscriptions();
}

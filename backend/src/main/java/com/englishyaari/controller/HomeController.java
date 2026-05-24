package com.englishyaari.controller;

import com.englishyaari.dto.response.ApiResponse;
import com.englishyaari.dto.response.TutorListItemResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/v1/home")
@RequiredArgsConstructor
public class HomeController {

    @GetMapping
    public ResponseEntity<ApiResponse<Map<String, Object>>> getHomeData() {
        Map<String, Object> homeData = new HashMap<>();
        
        // Banner/Offers
        homeData.put("banners", List.of(
                Map.of(
                        "id", "1",
                        "title", "50% OFF on First Session",
                        "description", "Use code FIRST50",
                        "imageUrl", "https://example.com/banner1.jpg",
                        "actionUrl", "/offers/first50"
                ),
                Map.of(
                        "id", "2",
                        "title", "Premium Tutors Available",
                        "description", "Book your session now",
                        "imageUrl", "https://example.com/banner2.jpg",
                        "actionUrl", "/tutors"
                )
        ));
        
        // Quick Stats
        homeData.put("stats", Map.of(
                "totalTutors", 150,
                "totalStudents", 5000,
                "totalSessions", 25000,
                "averageRating", 4.8
        ));
        
        return ResponseEntity.ok(ApiResponse.success(homeData));
    }

    @GetMapping("/health")
    public ResponseEntity<Map<String, String>> healthCheck() {
        return ResponseEntity.ok(Map.of(
                "status", "healthy",
                "service", "EnglishYaari API",
                "version", "1.0.0"
        ));
    }
}

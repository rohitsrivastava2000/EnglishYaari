package com.englishyaari.controller;

import com.englishyaari.dto.request.UpdateStudentProfileRequest;
import com.englishyaari.dto.response.ApiResponse;
import com.englishyaari.dto.response.StudentProfileResponse;
import com.englishyaari.entity.User;
import com.englishyaari.service.StudentService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/v1/students")
@RequiredArgsConstructor
public class StudentController {

    private final StudentService studentService;

    @GetMapping("/profile")
    @PreAuthorize("hasRole('STUDENT')")
    public ResponseEntity<ApiResponse<StudentProfileResponse>> getProfile(@AuthenticationPrincipal User user) {
        StudentProfileResponse profile = studentService.getProfile(user.getId());
        return ResponseEntity.ok(ApiResponse.success(profile));
    }

    @PutMapping("/profile")
    @PreAuthorize("hasRole('STUDENT')")
    public ResponseEntity<ApiResponse<StudentProfileResponse>> updateProfile(
            @AuthenticationPrincipal User user,
            @Valid @RequestBody UpdateStudentProfileRequest request) {
        StudentProfileResponse profile = studentService.updateProfile(user.getId(), request);
        return ResponseEntity.ok(ApiResponse.success(profile));
    }

    @PostMapping("/profile/upload-picture")
    @PreAuthorize("hasRole('STUDENT')")
    public ResponseEntity<ApiResponse<StudentProfileResponse>> uploadProfilePicture(
            @AuthenticationPrincipal User user,
            @RequestParam("imageUrl") String imageUrl) {
        // In production, handle file upload to S3
        StudentProfileResponse profile = studentService.updateProfileImage(user.getId(), imageUrl);
        return ResponseEntity.ok(ApiResponse.success(profile));
    }
}

package com.englishyaari.controller;

import com.englishyaari.dto.request.SendOtpRequest;
import com.englishyaari.dto.request.VerifyOtpRequest;
import com.englishyaari.dto.response.ApiResponse;
import com.englishyaari.dto.response.AuthResponse;
import com.englishyaari.service.AuthService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/v1/auth")
@RequiredArgsConstructor
public class AuthController {

    private final AuthService authService;

    @PostMapping("/send-otp")
    public ResponseEntity<ApiResponse<Map<String, Object>>> sendOtp(@Valid @RequestBody SendOtpRequest request) {
        Map<String, Object> result = authService.sendOtp(request);
        return ResponseEntity.ok(ApiResponse.success("OTP sent successfully", result));
    }

    @PostMapping("/verify-otp")
    public ResponseEntity<ApiResponse<AuthResponse>> verifyOtp(@Valid @RequestBody VerifyOtpRequest request) {
        AuthResponse response = authService.verifyOtpAndRegister(request);
        return ResponseEntity.ok(ApiResponse.success("User registered successfully", response));
    }

    @PostMapping("/refresh-token")
    public ResponseEntity<ApiResponse<AuthResponse>> refreshToken(
            @RequestHeader("Authorization") String authorization) {
        String refreshToken = authorization.replace("Bearer ", "");
        AuthResponse response = authService.refreshToken(refreshToken);
        return ResponseEntity.ok(ApiResponse.success(response));
    }

    @PostMapping("/logout")
    public ResponseEntity<ApiResponse<Void>> logout() {
        // In production, invalidate token in Redis
        return ResponseEntity.ok(ApiResponse.success("Logged out successfully", null));
    }
}

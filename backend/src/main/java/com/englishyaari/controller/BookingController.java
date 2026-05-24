package com.englishyaari.controller;

import com.englishyaari.dto.request.CreateBookingRequest;
import com.englishyaari.dto.response.ApiResponse;
import com.englishyaari.dto.response.BookingResponse;
import com.englishyaari.dto.response.PaginatedResponse;
import com.englishyaari.entity.User;
import com.englishyaari.service.BookingService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/v1/bookings")
@RequiredArgsConstructor
public class BookingController {

    private final BookingService bookingService;

    @PostMapping
    @PreAuthorize("hasRole('STUDENT')")
    public ResponseEntity<ApiResponse<BookingResponse>> createBooking(
            @AuthenticationPrincipal User user,
            @Valid @RequestBody CreateBookingRequest request) {
        BookingResponse booking = bookingService.createBooking(user.getId(), request);
        return ResponseEntity.ok(ApiResponse.success("Booking created successfully", booking));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<BookingResponse>> getBooking(@PathVariable UUID id) {
        BookingResponse booking = bookingService.getBookingById(id);
        return ResponseEntity.ok(ApiResponse.success(booking));
    }

    @GetMapping
    @PreAuthorize("hasRole('STUDENT')")
    public ResponseEntity<PaginatedResponse<BookingResponse>> getStudentBookings(
            @AuthenticationPrincipal User user,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        Page<BookingResponse> bookings = bookingService.getStudentBookings(
                user.getId(), PageRequest.of(page, size, Sort.by("createdAt").descending()));
        return ResponseEntity.ok(PaginatedResponse.of(
                bookings.getContent(), page, size, bookings.getTotalElements()));
    }

    @GetMapping("/upcoming")
    @PreAuthorize("hasRole('STUDENT')")
    public ResponseEntity<ApiResponse<List<BookingResponse>>> getUpcomingBookings(
            @AuthenticationPrincipal User user) {
        List<BookingResponse> bookings = bookingService.getUpcomingStudentBookings(user.getId());
        return ResponseEntity.ok(ApiResponse.success(bookings));
    }

    @PostMapping("/{id}/cancel")
    public ResponseEntity<ApiResponse<BookingResponse>> cancelBooking(
            @AuthenticationPrincipal User user,
            @PathVariable UUID id,
            @RequestBody(required = false) Map<String, String> body) {
        String reason = body != null ? body.get("reason") : null;
        BookingResponse booking = bookingService.cancelBooking(user.getId(), id, reason);
        return ResponseEntity.ok(ApiResponse.success("Booking cancelled successfully", booking));
    }

    @PostMapping("/{id}/accept")
    @PreAuthorize("hasRole('TUTOR')")
    public ResponseEntity<ApiResponse<BookingResponse>> acceptBooking(
            @AuthenticationPrincipal User user,
            @PathVariable UUID id) {
        BookingResponse booking = bookingService.acceptBooking(user.getId(), id);
        return ResponseEntity.ok(ApiResponse.success("Booking accepted successfully", booking));
    }

    @PostMapping("/{id}/complete")
    public ResponseEntity<ApiResponse<BookingResponse>> completeSession(
            @PathVariable UUID id) {
        BookingResponse booking = bookingService.completeSession(id);
        return ResponseEntity.ok(ApiResponse.success("Session completed successfully", booking));
    }

    // Tutor's bookings
    @GetMapping("/tutor")
    @PreAuthorize("hasRole('TUTOR')")
    public ResponseEntity<PaginatedResponse<BookingResponse>> getTutorBookings(
            @AuthenticationPrincipal User user,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        Page<BookingResponse> bookings = bookingService.getTutorBookings(
                user.getId(), PageRequest.of(page, size, Sort.by("createdAt").descending()));
        return ResponseEntity.ok(PaginatedResponse.of(
                bookings.getContent(), page, size, bookings.getTotalElements()));
    }
}

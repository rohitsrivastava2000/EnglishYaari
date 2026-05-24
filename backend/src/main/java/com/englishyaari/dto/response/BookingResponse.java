package com.englishyaari.dto.response;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.UUID;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class BookingResponse {
    
    private UUID id;
    private UUID studentId;
    private String studentName;
    private String studentProfileImage;
    private UUID tutorId;
    private String tutorName;
    private String tutorProfileImage;
    private LocalDate sessionDate;
    private LocalTime sessionStartTime;
    private LocalTime sessionEndTime;
    private Integer sessionDurationMinutes;
    private String bookingStatus;
    private String sessionStatus;
    private BigDecimal totalAmount;
    private BigDecimal discountAmount;
    private BigDecimal finalAmount;
    private String couponCode;
    private String meetingRoomId;
    private String meetingLink;
    private String notes;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
}

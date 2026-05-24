package com.englishyaari.dto.request;

import jakarta.validation.constraints.NotNull;
import lombok.Data;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.UUID;

@Data
public class CreateBookingRequest {
    
    @NotNull(message = "Tutor ID is required")
    private UUID tutorId;
    
    @NotNull(message = "Session date is required")
    private LocalDate sessionDate;
    
    @NotNull(message = "Session start time is required")
    private LocalTime sessionStartTime;
    
    @NotNull(message = "Session end time is required")
    private LocalTime sessionEndTime;
    
    private Integer sessionDurationMinutes = 60;
    
    private String couponCode;
    
    private String notes;
}

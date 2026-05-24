package com.englishyaari.dto.request;

import com.fasterxml.jackson.annotation.JsonFormat;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

import java.time.LocalDate;
import java.time.LocalTime;

@Data
public class CreateAvailabilitySlotRequest {
    
    @NotNull(message = "Date is required")
    @JsonFormat(pattern = "yyyy-MM-dd")
    private LocalDate date;  // Specific date for the slot
    
    private String dayOfWeek; // MONDAY, TUESDAY, etc.
    
    @NotNull(message = "Start time is required")
    @JsonFormat(pattern = "HH:mm")
    private LocalTime startTime;
    
    @NotNull(message = "End time is required")
    @JsonFormat(pattern = "HH:mm")
    private LocalTime endTime;
    
    private Boolean isRecurring = false;
    
    private String recurringUntil;
    
    private Integer maxSlotsPerDay = 4;
}

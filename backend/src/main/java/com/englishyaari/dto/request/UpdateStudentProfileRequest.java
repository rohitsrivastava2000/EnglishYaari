package com.englishyaari.dto.request;

import jakarta.validation.constraints.Size;
import lombok.Data;

@Data
public class UpdateStudentProfileRequest {
    
    @Size(max = 1000, message = "Bio cannot exceed 1000 characters")
    private String bio;
    
    private String learningLevel;
    
    private String country;
    
    private String timezone;
    
    private Integer preferredSessionDuration;
    
    private NotificationPreferences notificationPreferences;
    
    @Data
    public static class NotificationPreferences {
        private Boolean emailNotifications;
        private Boolean pushNotifications;
        private Boolean smsNotifications;
    }
}

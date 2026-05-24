package com.englishyaari.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import lombok.Data;

@Data
public class SendOtpRequest {
    
    @NotBlank(message = "Phone number is required")
    @Pattern(regexp = "^\\+?[1-9]\\d{9,14}$", message = "Invalid phone number format")
    private String phoneNumber;
    
    @NotBlank(message = "User role is required")
    @Pattern(regexp = "^(STUDENT|TUTOR)$", message = "Role must be STUDENT or TUTOR")
    private String userRole;
}

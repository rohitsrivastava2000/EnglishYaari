package com.englishyaari.dto.request;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Size;
import lombok.Data;

import java.math.BigDecimal;
import java.util.List;

@Data
public class UpdateTutorProfileRequest {
    
    @Size(max = 2000, message = "Bio cannot exceed 2000 characters")
    private String bio;
    
    @Min(value = 0, message = "Years of experience must be positive")
    private Integer yearsOfExperience;
    
    @DecimalMin(value = "0.0", message = "Hourly rate must be positive")
    private BigDecimal hourlyRate;
    
    private String introVideoUrl;
    
    private List<String> languagesSpoken;
    
    private List<Certification> certifications;
    
    private Education education;
    
    private List<String> specializations;
    
    private String country;
    
    private String timezone;
    
    @Data
    public static class Certification {
        private String name;
        private String fileUrl;
        private String expiryDate;
    }
    
    @Data
    public static class Education {
        private String degree;
        private String institution;
        private Integer year;
    }
}

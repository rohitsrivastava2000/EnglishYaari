# EnglishYaari - Complete Production-Ready Backend Architecture

## Table of Contents
1. [System Overview](#system-overview)
2. [Technology Stack](#technology-stack)
3. [Architecture Diagram](#architecture-diagram)
4. [Database Schema](#database-schema)
5. [API Documentation](#api-documentation)
6. [Authentication & Authorization](#authentication--authorization)
7. [Real-time Systems](#real-time-systems)
8. [Payment System](#payment-system)
9. [Redis Strategy](#redis-strategy)
10. [Folder Structure](#folder-structure)
11. [Security Best Practices](#security-best-practices)
12. [Deployment & Scaling](#deployment--scaling)

---

## 1. SYSTEM OVERVIEW

### Core Features
- User authentication via Firebase OTP + JWT
- Tutor discovery with advanced filtering
- Session booking with slot management
- Video/Audio calling via WebRTC
- Payment processing via Razorpay
- Rating & Review system
- Subscription management
- Real-time notifications
- Admin dashboard

### User Roles
```
1. STUDENT - Books sessions, watches videos, rates tutors
2. TUTOR - Sets availability, conducts sessions, earns money
3. ADMIN - Manages users, tutors, offers, subscriptions
```

### Key Business Flows
1. **Signup Flow**: Phone OTP → User Profile → Dashboard
2. **Booking Flow**: Select Date → Select Time → Filter Tutors → Payment → Session Created
3. **Session Flow**: Pre-session notification → Join call → Complete session → Rate tutor
4. **Tutor Onboarding**: Register → Complete Profile → Add Slots → Verification → Active

---

## 2. TECHNOLOGY STACK

### Backend Framework
- **Spring Boot 3.x** - Main REST API server
- **Spring Data JPA** - ORM for database operations
- **Spring Security** - Authorization & authentication
- **Spring WebSocket** - Real-time notifications
- **Maven** - Build automation

### Database
- **PostgreSQL 14+** - Main relational database
- **Redis 7.x** - Caching, sessions, real-time data
- **Elasticsearch** (Optional) - Full-text search for tutors

### External Services
- **Firebase Cloud Messaging** - Push notifications
- **Firebase Authentication** - OTP authentication
- **Razorpay** - Payment gateway
- **AWS S3** - File storage (profiles, documents)
- **Twilio/Agora** (Optional) - Fallback for video calling

### DevOps & Deployment
- **Docker** - Containerization
- **Docker Compose** - Local development orchestration
- **Kubernetes** (Optional) - Production orchestration
- **GitHub Actions** - CI/CD pipeline
- **AWS/GCP/Azure** - Cloud deployment

---

## 3. DATABASE SCHEMA

### 3.1 Core Tables

#### `users` Table
```sql
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    phone_number VARCHAR(20) NOT NULL UNIQUE,
    email VARCHAR(255) UNIQUE,
    password_hash VARCHAR(255),
    full_name VARCHAR(255) NOT NULL,
    profile_image_url VARCHAR(500),
    role ENUM('STUDENT', 'TUTOR', 'ADMIN') NOT NULL DEFAULT 'STUDENT',
    is_verified BOOLEAN DEFAULT FALSE,
    is_blocked BOOLEAN DEFAULT FALSE,
    is_deleted BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    deleted_at TIMESTAMP,
    
    CONSTRAINT valid_email CHECK (email ~* '^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}$'),
    CONSTRAINT valid_phone CHECK (phone_number ~ '^\d{10,}$')
);

CREATE INDEX idx_users_phone ON users(phone_number);
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_role ON users(role);
CREATE INDEX idx_users_is_verified ON users(is_verified);
```

#### `student_profiles` Table
```sql
CREATE TABLE student_profiles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
    learning_level ENUM('BEGINNER', 'INTERMEDIATE', 'ADVANCED', 'FLUENT') DEFAULT 'BEGINNER',
    bio TEXT,
    country VARCHAR(100),
    timezone VARCHAR(50),
    preferred_session_duration INT DEFAULT 60, -- in minutes
    completed_sessions_count INT DEFAULT 0,
    total_sessions_count INT DEFAULT 0,
    average_rating DECIMAL(3,2) DEFAULT 0.0,
    wallet_balance DECIMAL(10,2) DEFAULT 0.0,
    notification_preferences JSONB,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_student_user_id ON student_profiles(user_id);
CREATE INDEX idx_student_learning_level ON student_profiles(learning_level);
```

#### `tutor_profiles` Table
```sql
CREATE TABLE tutor_profiles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
    bio TEXT,
    years_of_experience INT,
    hourly_rate DECIMAL(8,2) NOT NULL,
    total_completed_sessions INT DEFAULT 0,
    average_rating DECIMAL(3,2) DEFAULT 0.0,
    total_earnings DECIMAL(12,2) DEFAULT 0.0,
    intro_video_url VARCHAR(500),
    verification_status ENUM('UNVERIFIED', 'PENDING', 'VERIFIED', 'REJECTED') DEFAULT 'UNVERIFIED',
    verification_date TIMESTAMP,
    verified_by_admin_id UUID REFERENCES users(id),
    is_featured BOOLEAN DEFAULT FALSE,
    featured_until TIMESTAMP,
    languages_spoken VARCHAR(500), -- JSON array
    certifications JSONB, -- Array of {name, file_url, expiry_date}
    availability_status ENUM('AVAILABLE', 'BUSY', 'ON_LEAVE') DEFAULT 'AVAILABLE',
    next_availability TIMESTAMP,
    active_students_count INT DEFAULT 0,
    education JSONB, -- {degree, institution, year}
    specializations JSONB, -- Array of expertise tags
    country VARCHAR(100),
    timezone VARCHAR(50),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_tutor_user_id ON tutor_profiles(user_id);
CREATE INDEX idx_tutor_verification_status ON tutor_profiles(verification_status);
CREATE INDEX idx_tutor_is_featured ON tutor_profiles(is_featured);
CREATE INDEX idx_tutor_average_rating ON tutor_profiles(average_rating DESC);
CREATE INDEX idx_tutor_hourly_rate ON tutor_profiles(hourly_rate);
CREATE INDEX idx_tutor_languages_spoken ON tutor_profiles USING GIN(languages_spoken);
```

#### `tutor_availability_slots` Table
```sql
CREATE TABLE tutor_availability_slots (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tutor_id UUID NOT NULL REFERENCES tutor_profiles(id) ON DELETE CASCADE,
    day_of_week INT NOT NULL, -- 0-6 (Monday=0, Sunday=6)
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    is_recurring BOOLEAN DEFAULT TRUE,
    recurring_until DATE,
    max_slots_per_day INT DEFAULT 4,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    CONSTRAINT valid_time CHECK (start_time < end_time),
    CONSTRAINT valid_day CHECK (day_of_week >= 0 AND day_of_week <= 6)
);

CREATE INDEX idx_slots_tutor_id ON tutor_availability_slots(tutor_id);
CREATE INDEX idx_slots_day_of_week ON tutor_availability_slots(day_of_week);
CREATE INDEX idx_slots_is_active ON tutor_availability_slots(is_active);
```

#### `blocked_slots` Table
```sql
CREATE TABLE blocked_slots (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tutor_id UUID NOT NULL REFERENCES tutor_profiles(id) ON DELETE CASCADE,
    blocked_date DATE NOT NULL,
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    reason VARCHAR(500),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    CONSTRAINT valid_block_time CHECK (start_time < end_time),
    CONSTRAINT unique_block UNIQUE(tutor_id, blocked_date, start_time, end_time)
);

CREATE INDEX idx_blocked_tutor_date ON blocked_slots(tutor_id, blocked_date);
```

#### `bookings` Table
```sql
CREATE TABLE bookings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    student_id UUID NOT NULL REFERENCES student_profiles(id) ON DELETE CASCADE,
    tutor_id UUID NOT NULL REFERENCES tutor_profiles(id),
    session_date DATE NOT NULL,
    session_start_time TIME NOT NULL,
    session_end_time TIME NOT NULL,
    session_duration_minutes INT DEFAULT 60,
    booking_status ENUM('PENDING', 'CONFIRMED', 'CANCELLED', 'NO_SHOW') DEFAULT 'PENDING',
    session_status ENUM('UPCOMING', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED', 'MISSED') DEFAULT 'UPCOMING',
    total_amount DECIMAL(10,2) NOT NULL,
    discount_amount DECIMAL(10,2) DEFAULT 0.0,
    final_amount DECIMAL(10,2) NOT NULL,
    coupon_code VARCHAR(50),
    payment_id UUID REFERENCES payments(id),
    meeting_room_id VARCHAR(100),
    meeting_link VARCHAR(500),
    notes TEXT,
    reason_for_cancellation VARCHAR(500),
    cancelled_by_id UUID REFERENCES users(id),
    cancelled_at TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    session_completed_at TIMESTAMP,
    
    CONSTRAINT future_session CHECK (session_date >= CURRENT_DATE)
);

CREATE INDEX idx_booking_student_id ON bookings(student_id);
CREATE INDEX idx_booking_tutor_id ON bookings(tutor_id);
CREATE INDEX idx_booking_session_date ON bookings(session_date);
CREATE INDEX idx_booking_status ON bookings(booking_status);
CREATE INDEX idx_booking_session_status ON bookings(session_status);
CREATE INDEX idx_booking_created_at ON bookings(created_at DESC);
```

#### `payments` Table
```sql
CREATE TABLE payments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    booking_id UUID NOT NULL REFERENCES bookings(id) ON DELETE CASCADE,
    student_id UUID NOT NULL REFERENCES student_profiles(id),
    tutor_id UUID NOT NULL REFERENCES tutor_profiles(id),
    amount DECIMAL(10,2) NOT NULL,
    payment_method ENUM('CARD', 'WALLET', 'UPI', 'SUBSCRIPTION') NOT NULL,
    payment_gateway ENUM('RAZORPAY', 'STRIPE') DEFAULT 'RAZORPAY',
    gateway_order_id VARCHAR(100),
    gateway_payment_id VARCHAR(100),
    gateway_signature VARCHAR(255),
    payment_status ENUM('PENDING', 'SUCCESS', 'FAILED', 'REFUNDED') DEFAULT 'PENDING',
    refund_status ENUM('NO_REFUND', 'REQUESTED', 'PROCESSED', 'FAILED') DEFAULT 'NO_REFUND',
    refund_amount DECIMAL(10,2) DEFAULT 0.0,
    refund_gateway_id VARCHAR(100),
    refund_reason VARCHAR(500),
    refund_initiated_at TIMESTAMP,
    refund_completed_at TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_payment_booking_id ON payments(booking_id);
CREATE INDEX idx_payment_student_id ON payments(student_id);
CREATE INDEX idx_payment_tutor_id ON payments(tutor_id);
CREATE INDEX idx_payment_status ON payments(payment_status);
CREATE INDEX idx_payment_created_at ON payments(created_at DESC);
```

#### `reviews` Table
```sql
CREATE TABLE reviews (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    booking_id UUID NOT NULL UNIQUE REFERENCES bookings(id) ON DELETE CASCADE,
    reviewer_id UUID NOT NULL REFERENCES users(id),
    reviewed_user_id UUID NOT NULL REFERENCES users(id),
    rating INT NOT NULL, -- 1-5
    review_text TEXT,
    aspects JSONB, -- {communication: 4, accent: 5, teaching_quality: 4}
    is_verified_session BOOLEAN DEFAULT TRUE,
    is_hidden BOOLEAN DEFAULT FALSE,
    flagged_as_inappropriate BOOLEAN DEFAULT FALSE,
    flagged_reason VARCHAR(500),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    CONSTRAINT valid_rating CHECK (rating >= 1 AND rating <= 5)
);

CREATE INDEX idx_review_reviewed_user ON reviews(reviewed_user_id);
CREATE INDEX idx_review_reviewer_id ON reviews(reviewer_id);
CREATE INDEX idx_review_created_at ON reviews(created_at DESC);
CREATE INDEX idx_review_rating ON reviews(rating);
CREATE INDEX idx_review_is_hidden ON reviews(is_hidden);
```

#### `subscriptions` Table
```sql
CREATE TABLE subscriptions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(100) NOT NULL,
    description TEXT,
    price DECIMAL(10,2) NOT NULL,
    currency VARCHAR(3) DEFAULT 'INR',
    duration_days INT NOT NULL,
    total_sessions INT NOT NULL,
    features JSONB, -- Array of feature strings
    discount_percentage INT DEFAULT 0,
    gateway_plan_id VARCHAR(100),
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_subscription_is_active ON subscriptions(is_active);
```

#### `student_subscriptions` Table
```sql
CREATE TABLE student_subscriptions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    student_id UUID NOT NULL REFERENCES student_profiles(id) ON DELETE CASCADE,
    subscription_id UUID NOT NULL REFERENCES subscriptions(id),
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    sessions_remaining INT NOT NULL,
    sessions_used INT DEFAULT 0,
    is_active BOOLEAN DEFAULT TRUE,
    auto_renew BOOLEAN DEFAULT TRUE,
    subscription_status ENUM('ACTIVE', 'EXPIRED', 'CANCELLED') DEFAULT 'ACTIVE',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_student_sub_student_id ON student_subscriptions(student_id);
CREATE INDEX idx_student_sub_is_active ON student_subscriptions(is_active);
CREATE INDEX idx_student_sub_end_date ON student_subscriptions(end_date);
```

#### `favorites` Table
```sql
CREATE TABLE favorites (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    student_id UUID NOT NULL REFERENCES student_profiles(id) ON DELETE CASCADE,
    tutor_id UUID NOT NULL REFERENCES tutor_profiles(id) ON DELETE CASCADE,
    added_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    CONSTRAINT unique_favorite UNIQUE(student_id, tutor_id)
);

CREATE INDEX idx_favorite_student_id ON favorites(student_id);
CREATE INDEX idx_favorite_tutor_id ON favorites(tutor_id);
```

#### `notifications` Table
```sql
CREATE TABLE notifications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    notification_type ENUM('BOOKING_CONFIRMATION', 'SESSION_REMINDER', 'BOOKING_ACCEPTED', 
                           'BOOKING_REJECTED', 'SESSION_COMPLETED', 'PAYMENT_SUCCESS', 
                           'PAYMENT_FAILED', 'REVIEW_RECEIVED', 'SYSTEM_UPDATE') NOT NULL,
    title VARCHAR(255) NOT NULL,
    message TEXT NOT NULL,
    data JSONB, -- Additional data specific to notification type
    is_read BOOLEAN DEFAULT FALSE,
    read_at TIMESTAMP,
    action_url VARCHAR(500),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    CONSTRAINT valid_read_at CHECK ((is_read = FALSE AND read_at IS NULL) OR (is_read = TRUE AND read_at IS NOT NULL))
);

CREATE INDEX idx_notification_user_id ON notifications(user_id);
CREATE INDEX idx_notification_is_read ON notifications(is_read);
CREATE INDEX idx_notification_created_at ON notifications(created_at DESC);
```

#### `coupons` Table
```sql
CREATE TABLE coupons (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    code VARCHAR(50) NOT NULL UNIQUE,
    discount_type ENUM('PERCENTAGE', 'FIXED') NOT NULL,
    discount_value DECIMAL(10,2) NOT NULL,
    max_discount_amount DECIMAL(10,2),
    max_usage_count INT,
    current_usage_count INT DEFAULT 0,
    min_booking_amount DECIMAL(10,2),
    is_active BOOLEAN DEFAULT TRUE,
    valid_from DATE,
    valid_until DATE,
    applicable_to ENUM('ALL_USERS', 'NEW_USERS', 'EXISTING_USERS') DEFAULT 'ALL_USERS',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    created_by_admin_id UUID REFERENCES users(id)
);

CREATE INDEX idx_coupon_code ON coupons(code);
CREATE INDEX idx_coupon_is_active ON coupons(is_active);
CREATE INDEX idx_coupon_valid_until ON coupons(valid_until);
```

#### `offers` Table
```sql
CREATE TABLE offers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title VARCHAR(255) NOT NULL,
    description TEXT,
    offer_type ENUM('TRIAL_SESSION', 'SUBSCRIPTION_DISCOUNT', 'FIRST_BOOKING', 'SEASONAL') NOT NULL,
    discount_percentage INT,
    discount_fixed_amount DECIMAL(10,2),
    valid_from DATE NOT NULL,
    valid_until DATE NOT NULL,
    display_priority INT DEFAULT 0,
    banner_image_url VARCHAR(500),
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_offer_is_active ON offers(is_active);
CREATE INDEX idx_offer_valid_until ON offers(valid_until);
CREATE INDEX idx_offer_display_priority ON offers(display_priority DESC);
```

#### `tutor_expertise` Table
```sql
CREATE TABLE tutor_expertise (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tutor_id UUID NOT NULL REFERENCES tutor_profiles(id) ON DELETE CASCADE,
    expertise_name VARCHAR(100) NOT NULL,
    description TEXT,
    proficiency_level ENUM('BEGINNER', 'INTERMEDIATE', 'ADVANCED', 'EXPERT') DEFAULT 'ADVANCED',
    years_of_experience INT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    CONSTRAINT unique_expertise UNIQUE(tutor_id, expertise_name)
);

CREATE INDEX idx_expertise_tutor_id ON tutor_expertise(tutor_id);
CREATE INDEX idx_expertise_name ON tutor_expertise(expertise_name);
```

#### `wallet_transactions` Table
```sql
CREATE TABLE wallet_transactions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    transaction_type ENUM('CREDIT', 'DEBIT') NOT NULL,
    amount DECIMAL(10,2) NOT NULL,
    description TEXT,
    related_booking_id UUID REFERENCES bookings(id),
    balance_before DECIMAL(10,2) NOT NULL,
    balance_after DECIMAL(10,2) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_wallet_user_id ON wallet_transactions(user_id);
CREATE INDEX idx_wallet_created_at ON wallet_transactions(created_at DESC);
```

#### `tutor_earnings` Table
```sql
CREATE TABLE tutor_earnings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tutor_id UUID NOT NULL REFERENCES tutor_profiles(id) ON DELETE CASCADE,
    booking_id UUID NOT NULL REFERENCES bookings(id),
    session_amount DECIMAL(10,2) NOT NULL,
    platform_commission_percentage DECIMAL(5,2) DEFAULT 20.0,
    commission_amount DECIMAL(10,2) NOT NULL,
    net_earnings DECIMAL(10,2) NOT NULL,
    payment_status ENUM('PENDING', 'PROCESSED') DEFAULT 'PENDING',
    payout_date DATE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_earnings_tutor_id ON tutor_earnings(tutor_id);
CREATE INDEX idx_earnings_payment_status ON tutor_earnings(payment_status);
```

#### `sessions` Table
```sql
CREATE TABLE sessions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    booking_id UUID NOT NULL UNIQUE REFERENCES bookings(id),
    session_start_time TIMESTAMP,
    session_end_time TIMESTAMP,
    actual_duration_seconds INT,
    connection_quality ENUM('EXCELLENT', 'GOOD', 'FAIR', 'POOR'),
    student_joined_at TIMESTAMP,
    tutor_joined_at TIMESTAMP,
    student_left_at TIMESTAMP,
    tutor_left_at TIMESTAMP,
    meeting_room_status ENUM('CREATED', 'ACTIVE', 'ENDED') DEFAULT 'CREATED',
    recording_url VARCHAR(500),
    transcript TEXT,
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_session_booking_id ON sessions(booking_id);
CREATE INDEX idx_session_start_time ON sessions(session_start_time);
```

#### `admin_logs` Table
```sql
CREATE TABLE admin_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    admin_id UUID NOT NULL REFERENCES users(id),
    action_type VARCHAR(100) NOT NULL,
    entity_type VARCHAR(100),
    entity_id UUID,
    old_values JSONB,
    new_values JSONB,
    ip_address VARCHAR(50),
    user_agent TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_admin_logs_admin_id ON admin_logs(admin_id);
CREATE INDEX idx_admin_logs_created_at ON admin_logs(created_at DESC);
CREATE INDEX idx_admin_logs_entity ON admin_logs(entity_type, entity_id);
```

#### `featured_tutors` Table
```sql
CREATE TABLE featured_tutors (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tutor_id UUID NOT NULL UNIQUE REFERENCES tutor_profiles(id) ON DELETE CASCADE,
    feature_start_date DATE NOT NULL,
    feature_end_date DATE NOT NULL,
    featured_by_admin_id UUID NOT NULL REFERENCES users(id),
    position_order INT DEFAULT 0,
    payment_status ENUM('PENDING', 'PAID') DEFAULT 'PENDING',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_featured_tutor_end_date ON featured_tutors(feature_end_date);
CREATE INDEX idx_featured_tutor_position ON featured_tutors(position_order);
```

---

## 4. API DOCUMENTATION

### 4.1 Authentication APIs

#### 1. Send OTP
```
POST /api/v1/auth/send-otp

Request:
{
    "phoneNumber": "+919876543210",
    "userRole": "STUDENT" // or "TUTOR"
}

Response (Success - 200):
{
    "status": "success",
    "message": "OTP sent successfully",
    "data": {
        "phoneNumber": "+919876543210",
        "otpExpirySeconds": 600,
        "resendAfterSeconds": 30
    }
}

Response (Error - 400):
{
    "status": "error",
    "message": "Invalid phone number format",
    "errorCode": "INVALID_PHONE_FORMAT",
    "timestamp": "2024-05-23T10:30:00Z"
}

Response (Error - 429):
{
    "status": "error",
    "message": "Too many OTP requests. Please try after 1 hour",
    "errorCode": "RATE_LIMIT_EXCEEDED",
    "retryAfterSeconds": 3600
}
```

#### 2. Verify OTP & Register User
```
POST /api/v1/auth/verify-otp

Request:
{
    "phoneNumber": "+919876543210",
    "otp": "123456",
    "deviceId": "device_uuid_or_fcm_token",
    "fullName": "John Doe",
    "userRole": "STUDENT"
}

Response (Success - 200):
{
    "status": "success",
    "message": "User registered successfully",
    "data": {
        "userId": "user_uuid",
        "phoneNumber": "+919876543210",
        "fullName": "John Doe",
        "role": "STUDENT",
        "isProfileComplete": false,
        "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
        "refreshToken": "refresh_token_jwt",
        "expiresIn": 3600,
        "tokenType": "Bearer"
    }
}

Response (Error - 400):
{
    "status": "error",
    "message": "Invalid or expired OTP",
    "errorCode": "INVALID_OTP",
    "timestamp": "2024-05-23T10:35:00Z"
}
```

#### 3. Refresh Access Token
```
POST /api/v1/auth/refresh-token

Headers:
Authorization: Bearer <refresh_token>

Request: {}

Response (Success - 200):
{
    "status": "success",
    "data": {
        "accessToken": "new_access_token_jwt",
        "expiresIn": 3600
    }
}

Response (Error - 401):
{
    "status": "error",
    "message": "Refresh token expired or invalid",
    "errorCode": "INVALID_REFRESH_TOKEN"
}
```

#### 4. Logout
```
POST /api/v1/auth/logout

Headers:
Authorization: Bearer <access_token>

Request: {}

Response (Success - 200):
{
    "status": "success",
    "message": "Logged out successfully"
}
```

---

### 4.2 Student APIs

#### 1. Complete Student Profile
```
PUT /api/v1/students/profile

Headers:
Authorization: Bearer <access_token>

Request:
{
    "bio": "I want to improve my English",
    "learningLevel": "BEGINNER",
    "country": "India",
    "timezone": "IST",
    "preferredSessionDuration": 60,
    "notificationPreferences": {
        "emailNotifications": true,
        "pushNotifications": true,
        "smsNotifications": false
    }
}

Response (Success - 200):
{
    "status": "success",
    "data": {
        "studentId": "student_uuid",
        "userId": "user_uuid",
        "bio": "I want to improve my English",
        "learningLevel": "BEGINNER",
        "country": "India",
        "timezone": "IST",
        "completedSessionsCount": 0,
        "walletBalance": 0,
        "averageRating": 0,
        "createdAt": "2024-05-23T10:00:00Z"
    }
}
```

#### 2. Get Student Profile
```
GET /api/v1/students/profile

Headers:
Authorization: Bearer <access_token>

Response (Success - 200):
{
    "status": "success",
    "data": {
        "studentId": "student_uuid",
        "userId": "user_uuid",
        "fullName": "John Doe",
        "phoneNumber": "+919876543210",
        "profileImageUrl": "https://s3.amazonaws.com/...",
        "bio": "I want to improve my English",
        "learningLevel": "BEGINNER",
        "country": "India",
        "timezone": "IST",
        "completedSessionsCount": 5,
        "totalSessionsCount": 8,
        "averageRating": 4.5,
        "walletBalance": 1500,
        "updatedAt": "2024-05-23T11:00:00Z"
    }
}
```

#### 3. Update Student Profile
```
PUT /api/v1/students/profile

Headers:
Authorization: Bearer <access_token>

Request:
{
    "bio": "Updated bio",
    "learningLevel": "INTERMEDIATE",
    "country": "USA"
}

Response (Success - 200):
{
    "status": "success",
    "data": {...updated profile data...}
}
```

#### 4. Upload Profile Picture
```
POST /api/v1/students/profile/upload-picture

Headers:
Authorization: Bearer <access_token>
Content-Type: multipart/form-data

Request:
{
    "profileImage": <file>
}

Response (Success - 200):
{
    "status": "success",
    "data": {
        "imageUrl": "https://s3.amazonaws.com/...",
        "uploadedAt": "2024-05-23T12:00:00Z"
    }
}
```

---

### 4.3 Tutor APIs

#### 1. Register as Tutor
```
POST /api/v1/tutors/register

Headers:
Authorization: Bearer <access_token>

Request:
{
    "bio": "I have 10 years of teaching experience",
    "yearsOfExperience": 10,
    "hourlyRate": 500,
    "languages": ["English", "Hindi"],
    "specializations": [
        {
            "name": "Business English",
            "proficiencyLevel": "EXPERT",
            "yearsOfExperience": 8
        },
        {
            "name": "IELTS Preparation",
            "proficiencyLevel": "ADVANCED",
            "yearsOfExperience": 5
        }
    ],
    "education": {
        "degree": "Masters in English",
        "institution": "Delhi University",
        "year": 2015
    },
    "country": "India",
    "timezone": "IST"
}

Response (Success - 201):
{
    "status": "success",
    "message": "Tutor profile created successfully",
    "data": {
        "tutorId": "tutor_uuid",
        "userId": "user_uuid",
        "verificationStatus": "PENDING",
        "bio": "I have 10 years of teaching experience",
        "yearsOfExperience": 10,
        "hourlyRate": 500,
        "averageRating": 0,
        "completedSessions": 0,
        "message": "Your profile is under verification. This usually takes 24-48 hours",
        "createdAt": "2024-05-23T12:30:00Z"
    }
}
```

#### 2. Get Tutor Profile (Self)
```
GET /api/v1/tutors/profile

Headers:
Authorization: Bearer <access_token>

Response (Success - 200):
{
    "status": "success",
    "data": {
        "tutorId": "tutor_uuid",
        "userId": "user_uuid",
        "fullName": "Jane Smith",
        "phoneNumber": "+919876543210",
        "profileImageUrl": "https://...",
        "bio": "I have 10 years of teaching experience",
        "yearsOfExperience": 10,
        "hourlyRate": 500,
        "languages": ["English", "Hindi"],
        "specializations": [...],
        "verificationStatus": "VERIFIED",
        "averageRating": 4.8,
        "totalCompletedSessions": 250,
        "totalEarnings": 125000,
        "isFeatured": true,
        "featuredUntil": "2024-06-23",
        "activeStudentsCount": 15,
        "nextAvailability": "2024-05-24T08:00:00Z",
        "updatedAt": "2024-05-23T11:00:00Z"
    }
}
```

#### 3. Update Tutor Profile
```
PUT /api/v1/tutors/profile

Headers:
Authorization: Bearer <access_token>

Request:
{
    "bio": "Updated bio",
    "hourlyRate": 600,
    "yearsOfExperience": 11,
    "languages": ["English", "Hindi", "Spanish"]
}

Response (Success - 200):
{
    "status": "success",
    "data": {...updated tutor profile...}
}
```

#### 4. Add/Update Specialization
```
POST /api/v1/tutors/specializations

Headers:
Authorization: Bearer <access_token>

Request:
{
    "name": "Conversational English",
    "proficiencyLevel": "EXPERT",
    "yearsOfExperience": 8
}

Response (Success - 201):
{
    "status": "success",
    "data": {
        "specializationId": "spec_uuid",
        "name": "Conversational English",
        "proficiencyLevel": "EXPERT",
        "yearsOfExperience": 8
    }
}
```

#### 5. Add Availability Slots
```
POST /api/v1/tutors/availability-slots

Headers:
Authorization: Bearer <access_token>

Request:
{
    "dayOfWeek": 0, // Monday
    "startTime": "08:00",
    "endTime": "17:00",
    "isRecurring": true,
    "recurringUntil": "2024-12-31",
    "maxSlotsPerDay": 4
}

Response (Success - 201):
{
    "status": "success",
    "data": {
        "slotId": "slot_uuid",
        "dayOfWeek": 0,
        "startTime": "08:00",
        "endTime": "17:00",
        "isRecurring": true,
        "maxSlotsPerDay": 4,
        "createdAt": "2024-05-23T13:00:00Z"
    }
}
```

#### 6. Get Availability Slots
```
GET /api/v1/tutors/availability-slots

Headers:
Authorization: Bearer <access_token>

Response (Success - 200):
{
    "status": "success",
    "data": [
        {
            "slotId": "slot_uuid",
            "dayOfWeek": 0,
            "startTime": "08:00",
            "endTime": "17:00",
            "isRecurring": true,
            "maxSlotsPerDay": 4,
            "isActive": true
        },
        ...
    ],
    "pagination": {
        "totalItems": 7,
        "totalPages": 1,
        "currentPage": 1,
        "pageSize": 20
    }
}
```

#### 7. Block Availability Slots
```
POST /api/v1/tutors/block-slots

Headers:
Authorization: Bearer <access_token>

Request:
{
    "blockedDate": "2024-05-25",
    "startTime": "08:00",
    "endTime": "12:00",
    "reason": "Personal emergency"
}

Response (Success - 201):
{
    "status": "success",
    "data": {
        "blockId": "block_uuid",
        "blockedDate": "2024-05-25",
        "startTime": "08:00",
        "endTime": "12:00",
        "reason": "Personal emergency"
    }
}
```

#### 8. Get Earnings Dashboard
```
GET /api/v1/tutors/earnings?month=05&year=2024

Headers:
Authorization: Bearer <access_token>

Response (Success - 200):
{
    "status": "success",
    "data": {
        "totalEarnings": 45000,
        "thisMonthEarnings": 12000,
        "pendingPayouts": 5000,
        "sessions": [
            {
                "bookingId": "booking_uuid",
                "studentName": "John Doe",
                "sessionDate": "2024-05-20",
                "sessionAmount": 500,
                "commissionPercentage": 20,
                "commissionAmount": 100,
                "netEarnings": 400,
                "paymentStatus": "PENDING"
            }
        ]
    }
}
```

---

### 4.4 Tutor Discovery & Filtering APIs

#### 1. Get All Tutors with Filtering
```
GET /api/v1/tutors?
    page=1&
    pageSize=20&
    search=business&
    expertise=Business English&
    minRating=4.0&
    maxPrice=1000&
    sortBy=rating&
    sortOrder=DESC

Headers:
Authorization: Bearer <access_token> (optional)

Response (Success - 200):
{
    "status": "success",
    "data": [
        {
            "tutorId": "tutor_uuid",
            "userId": "user_uuid",
            "fullName": "Jane Smith",
            "profileImageUrl": "https://...",
            "bio": "I have 10 years of teaching experience",
            "yearsOfExperience": 10,
            "hourlyRate": 500,
            "averageRating": 4.8,
            "completedSessions": 250,
            "languages": ["English", "Hindi"],
            "specializations": ["Business English", "IELTS"],
            "isFavorite": false,
            "isVerified": true,
            "nextAvailability": "2024-05-24T08:00:00Z",
            "hasIntroVideo": true
        },
        ...
    ],
    "pagination": {
        "totalItems": 45,
        "totalPages": 3,
        "currentPage": 1,
        "pageSize": 20,
        "hasNextPage": true,
        "hasPreviousPage": false
    },
    "filters": {
        "availableExpertise": ["Business English", "IELTS", "Conversational English", ...],
        "priceRange": {
            "min": 300,
            "max": 2000,
            "average": 650
        },
        "ratingRange": {
            "min": 0,
            "max": 5
        }
    }
}

Validation Rules:
- page: min=1, default=1
- pageSize: min=1, max=100, default=20
- minRating: min=0, max=5
- maxPrice: min=0
- sortBy: rating|experience|price|completedSessions
- sortOrder: ASC|DESC
```

#### 2. Get Tutor Details
```
GET /api/v1/tutors/{tutorId}

Headers:
Authorization: Bearer <access_token> (optional)

Response (Success - 200):
{
    "status": "success",
    "data": {
        "tutorId": "tutor_uuid",
        "userId": "user_uuid",
        "fullName": "Jane Smith",
        "phoneNumber": "+919876543210",
        "profileImageUrl": "https://...",
        "bio": "I have 10 years of teaching experience",
        "yearsOfExperience": 10,
        "hourlyRate": 500,
        "averageRating": 4.8,
        "totalCompletedSessions": 250,
        "languages": ["English", "Hindi"],
        "specializations": [
            {
                "name": "Business English",
                "proficiencyLevel": "EXPERT",
                "yearsOfExperience": 8
            }
        ],
        "education": {
            "degree": "Masters in English",
            "institution": "Delhi University",
            "year": 2015
        },
        "certifications": [
            {
                "name": "TESOL Certification",
                "fileUrl": "https://...",
                "expiryDate": "2025-06-01"
            }
        ],
        "introVideoUrl": "https://...",
        "verificationStatus": "VERIFIED",
        "verificationDate": "2024-04-15",
        "isFeatured": true,
        "featuredUntil": "2024-06-23",
        "activeStudentsCount": 15,
        "country": "India",
        "timezone": "IST",
        "nextAvailability": "2024-05-24T08:00:00Z",
        "isFavorite": false,
        "reviews": [
            {
                "reviewId": "review_uuid",
                "rating": 5,
                "reviewText": "Excellent teacher!",
                "reviewerName": "John Doe",
                "reviewDate": "2024-05-20",
                "aspects": {
                    "communication": 5,
                    "accent": 5,
                    "teachingQuality": 5
                }
            }
        ],
        "reviewStatistics": {
            "totalReviews": 145,
            "averageRating": 4.8,
            "ratingDistribution": {
                "5": 120,
                "4": 20,
                "3": 5,
                "2": 0,
                "1": 0
            },
            "aspectsAverageRating": {
                "communication": 4.8,
                "accent": 4.7,
                "teachingQuality": 4.9
            }
        }
    }
}
```

#### 3. Get Available Slots for Tutor
```
GET /api/v1/tutors/{tutorId}/available-slots?
    date=2024-05-25&
    timezone=IST

Headers:
Authorization: Bearer <access_token>

Response (Success - 200):
{
    "status": "success",
    "data": {
        "tutorId": "tutor_uuid",
        "tutorName": "Jane Smith",
        "date": "2024-05-25",
        "slots": [
            {
                "slotId": "slot_uuid",
                "startTime": "08:00",
                "endTime": "09:00",
                "isAvailable": true,
                "booked": false
            },
            {
                "slotId": "slot_uuid",
                "startTime": "09:00",
                "endTime": "10:00",
                "isAvailable": true,
                "booked": false
            },
            {
                "slotId": "slot_uuid",
                "startTime": "10:00",
                "endTime": "11:00",
                "isAvailable": false,
                "booked": true,
                "reason": "Already booked"
            }
        ]
    }
}
```

#### 4. Search Tutors (Full-Text Search)
```
GET /api/v1/tutors/search?query=business+english+teacher

Headers:
Authorization: Bearer <access_token> (optional)

Response (Success - 200):
{
    "status": "success",
    "data": [
        {
            "tutorId": "tutor_uuid",
            "fullName": "Jane Smith",
            "profileImageUrl": "https://...",
            "bio": "I teach business english with focus on communication skills",
            "hourlyRate": 500,
            "averageRating": 4.8,
            "completedSessions": 250,
            "matchScore": 0.95
        }
    ],
    "pagination": {
        "totalItems": 12,
        "pageSize": 20
    }
}
```

---

### 4.5 Booking APIs

#### 1. Create Booking
```
POST /api/v1/bookings

Headers:
Authorization: Bearer <access_token>

Request:
{
    "tutorId": "tutor_uuid",
    "sessionDate": "2024-05-25",
    "sessionStartTime": "08:00",
    "sessionDurationMinutes": 60,
    "couponCode": "SUMMER20",
    "notes": "Please focus on pronunciation"
}

Response (Success - 201):
{
    "status": "success",
    "message": "Booking created successfully",
    "data": {
        "bookingId": "booking_uuid",
        "studentId": "student_uuid",
        "tutorId": "tutor_uuid",
        "tutorName": "Jane Smith",
        "sessionDate": "2024-05-25",
        "sessionStartTime": "08:00",
        "sessionEndTime": "09:00",
        "sessionDurationMinutes": 60,
        "hourlyRate": 500,
        "totalAmount": 500,
        "discountAmount": 100,
        "couponCode": "SUMMER20",
        "finalAmount": 400,
        "bookingStatus": "PENDING",
        "paymentStatus": "PENDING",
        "nextStep": "Complete payment to confirm booking",
        "notes": "Please focus on pronunciation",
        "createdAt": "2024-05-23T14:00:00Z",
        "paymentDetails": {
            "orderId": "razorpay_order_id",
            "currency": "INR",
            "amount": 40000, // in paise
            "key": "razorpay_api_key",
            "email": "student@example.com",
            "phoneNumber": "+919876543210"
        }
    }
}

Validation Rules:
- sessionDate: must be >= today
- sessionStartTime: valid time format HH:MM
- sessionDurationMinutes: 25, 50, or 60
- tutorId: valid UUID
- couponCode: optional
```

#### 2. Get Booking Details
```
GET /api/v1/bookings/{bookingId}

Headers:
Authorization: Bearer <access_token>

Response (Success - 200):
{
    "status": "success",
    "data": {
        "bookingId": "booking_uuid",
        "studentId": "student_uuid",
        "studentName": "John Doe",
        "tutorId": "tutor_uuid",
        "tutorName": "Jane Smith",
        "tutorProfileImage": "https://...",
        "sessionDate": "2024-05-25",
        "sessionStartTime": "08:00",
        "sessionEndTime": "09:00",
        "sessionDurationMinutes": 60,
        "hourlyRate": 500,
        "totalAmount": 500,
        "discountAmount": 100,
        "finalAmount": 400,
        "bookingStatus": "CONFIRMED",
        "sessionStatus": "UPCOMING",
        "paymentStatus": "SUCCESS",
        "meetingLink": "https://englishyaari.com/room/meeting_room_uuid",
        "notes": "Please focus on pronunciation",
        "createdAt": "2024-05-23T14:00:00Z",
        "paymentDetails": {
            "paymentId": "payment_uuid",
            "transactionId": "razorpay_txn_id",
            "paidAt": "2024-05-23T14:05:00Z"
        }
    }
}
```

#### 3. Get Student's Bookings (Upcoming & Past)
```
GET /api/v1/bookings?
    type=upcoming&
    page=1&
    pageSize=10

Headers:
Authorization: Bearer <access_token>

Query Parameters:
- type: upcoming|past|all (default: all)
- status: pending|confirmed|cancelled|completed (optional)
- page: default=1
- pageSize: default=10

Response (Success - 200):
{
    "status": "success",
    "data": [
        {
            "bookingId": "booking_uuid",
            "tutorName": "Jane Smith",
            "tutorProfileImage": "https://...",
            "sessionDate": "2024-05-25",
            "sessionStartTime": "08:00",
            "sessionEndTime": "09:00",
            "sessionStatus": "UPCOMING",
            "bookingStatus": "CONFIRMED",
            "hourlyRate": 500,
            "finalAmount": 400,
            "meetingLink": "https://...",
            "timeUntilSession": "2 days, 18 hours"
        }
    ],
    "pagination": {
        "totalItems": 5,
        "totalPages": 1,
        "currentPage": 1,
        "pageSize": 10
    }
}
```

#### 4. Get Tutor's Bookings
```
GET /api/v1/tutors/bookings?
    type=upcoming&
    page=1&
    pageSize=10

Headers:
Authorization: Bearer <access_token> (Tutor only)

Response (Success - 200):
{
    "status": "success",
    "data": [
        {
            "bookingId": "booking_uuid",
            "studentName": "John Doe",
            "studentProfileImage": "https://...",
            "studentLevel": "BEGINNER",
            "sessionDate": "2024-05-25",
            "sessionStartTime": "08:00",
            "sessionEndTime": "09:00",
            "sessionStatus": "UPCOMING",
            "bookingStatus": "CONFIRMED",
            "notes": "Please focus on pronunciation",
            "meetingLink": "https://...",
            "timeUntilSession": "2 days, 18 hours"
        }
    ]
}
```

#### 5. Accept Booking (Tutor)
```
POST /api/v1/bookings/{bookingId}/accept

Headers:
Authorization: Bearer <access_token> (Tutor only)

Request:
{
    "notes": "Looking forward to the session"
}

Response (Success - 200):
{
    "status": "success",
    "message": "Booking accepted successfully",
    "data": {
        "bookingId": "booking_uuid",
        "bookingStatus": "CONFIRMED",
        "acceptedAt": "2024-05-23T14:10:00Z"
    }
}
```

#### 6. Reject Booking (Tutor)
```
POST /api/v1/bookings/{bookingId}/reject

Headers:
Authorization: Bearer <access_token> (Tutor only)

Request:
{
    "reason": "Schedule conflict"
}

Response (Success - 200):
{
    "status": "success",
    "message": "Booking rejected successfully",
    "data": {
        "bookingId": "booking_uuid",
        "bookingStatus": "CANCELLED",
        "rejectedAt": "2024-05-23T14:10:00Z",
        "refundStatus": "INITIATED"
    }
}
```

#### 7. Cancel Booking
```
POST /api/v1/bookings/{bookingId}/cancel

Headers:
Authorization: Bearer <access_token>

Request:
{
    "reason": "Personal emergency"
}

Response (Success - 200):
{
    "status": "success",
    "message": "Booking cancelled successfully",
    "data": {
        "bookingId": "booking_uuid",
        "bookingStatus": "CANCELLED",
        "refundStatus": "INITIATED",
        "refundAmount": 400,
        "refundNote": "Refund will be processed within 3-5 business days"
    }
}
```

---

### 4.6 Session APIs

#### 1. Get Meeting Link/Join Session
```
GET /api/v1/sessions/{bookingId}/join

Headers:
Authorization: Bearer <access_token>

Response (Success - 200):
{
    "status": "success",
    "data": {
        "bookingId": "booking_uuid",
        "roomId": "room_uuid",
        "meetingLink": "https://englishyaari.com/room/room_uuid",
        "isReadyToJoin": true,
        "otherUserName": "Jane Smith",
        "otherUserImage": "https://...",
        "sessionStartTime": "2024-05-25T08:00:00Z",
        "timeUntilStart": "5 minutes",
        "socketUrl": "wss://api.englishyaari.com/socket",
        "peerConfig": {
            "iceServers": [
                {"urls": ["stun:stun.l.google.com:19302"]},
                {"urls": ["stun:stun1.l.google.com:19302"]}
            ]
        },
        "signalingConfig": {
            "roomId": "room_uuid",
            "userId": "user_uuid",
            "sessionToken": "session_token_jwt",
            "serverUrl": "wss://api.englishyaari.com"
        }
    }
}

Response (Error - 403):
{
    "status": "error",
    "message": "Session has not started yet",
    "errorCode": "SESSION_NOT_STARTED",
    "timeUntilStart": "30 minutes"
}
```

#### 2. Start Session (Server-side)
```
POST /api/v1/sessions/{bookingId}/start

Headers:
Authorization: Bearer <access_token> (Tutor or internal service)

Request: {}

Response (Success - 200):
{
    "status": "success",
    "data": {
        "sessionId": "session_uuid",
        "bookingId": "booking_uuid",
        "roomId": "room_uuid",
        "status": "ACTIVE",
        "startedAt": "2024-05-25T08:00:00Z"
    }
}
```

#### 3. Complete Session
```
POST /api/v1/sessions/{bookingId}/complete

Headers:
Authorization: Bearer <access_token>

Request:
{
    "actualDurationSeconds": 3600,
    "connectionQuality": "GOOD",
    "notes": "Student was very attentive"
}

Response (Success - 200):
{
    "status": "success",
    "data": {
        "sessionId": "session_uuid",
        "bookingId": "booking_uuid",
        "sessionStatus": "COMPLETED",
        "completedAt": "2024-05-25T09:00:00Z",
        "actualDurationMinutes": 60,
        "connectionQuality": "GOOD",
        "nextStep": "Submit review",
        "canSubmitReview": true
    }
}
```

#### 4. Get Session Details
```
GET /api/v1/sessions/{bookingId}

Headers:
Authorization: Bearer <access_token>

Response (Success - 200):
{
    "status": "success",
    "data": {
        "sessionId": "session_uuid",
        "bookingId": "booking_uuid",
        "studentName": "John Doe",
        "tutorName": "Jane Smith",
        "sessionDate": "2024-05-25",
        "sessionStartTime": "08:00",
        "sessionEndTime": "09:00",
        "sessionStatus": "COMPLETED",
        "actualDurationSeconds": 3600,
        "connectionQuality": "GOOD",
        "studentJoinedAt": "2024-05-25T08:02:00Z",
        "tutorJoinedAt": "2024-05-25T08:00:00Z",
        "studentLeftAt": "2024-05-25T09:00:00Z",
        "tutorLeftAt": "2024-05-25T09:01:00Z",
        "recordingUrl": "https://recordings.englishyaari.com/...",
        "notes": "Student was very attentive"
    }
}
```

---

### 4.7 Payment APIs

#### 1. Initiate Payment
```
POST /api/v1/payments/initiate

Headers:
Authorization: Bearer <access_token>

Request:
{
    "bookingId": "booking_uuid",
    "paymentMethod": "CARD",
    "savePaymentMethod": false
}

Response (Success - 200):
{
    "status": "success",
    "data": {
        "paymentId": "payment_uuid",
        "bookingId": "booking_uuid",
        "orderId": "razorpay_order_id",
        "amount": 40000, // in paise
        "currency": "INR",
        "key": "razorpay_api_key",
        "email": "student@example.com",
        "phoneNumber": "+919876543210",
        "customerName": "John Doe",
        "description": "Session booking with Jane Smith",
        "notes": {
            "bookingId": "booking_uuid",
            "tutorId": "tutor_uuid"
        }
    }
}
```

#### 2. Verify Payment
```
POST /api/v1/payments/verify

Headers:
Authorization: Bearer <access_token>

Request:
{
    "paymentId": "razorpay_payment_id",
    "orderId": "razorpay_order_id",
    "signature": "razorpay_signature",
    "bookingId": "booking_uuid"
}

Response (Success - 200):
{
    "status": "success",
    "message": "Payment verified successfully",
    "data": {
        "paymentId": "payment_uuid",
        "bookingId": "booking_uuid",
        "paymentStatus": "SUCCESS",
        "bookingStatus": "CONFIRMED",
        "amount": 400,
        "transactionId": "razorpay_txn_id",
        "paidAt": "2024-05-23T14:05:00Z",
        "nextStep": "Session will start at scheduled time"
    }
}

Response (Error - 400):
{
    "status": "error",
    "message": "Payment verification failed",
    "errorCode": "PAYMENT_VERIFICATION_FAILED"
}
```

#### 3. Refund Payment
```
POST /api/v1/payments/{paymentId}/refund

Headers:
Authorization: Bearer <access_token> (Admin or system)

Request:
{
    "reason": "Booking cancelled by student",
    "notes": "Full refund"
}

Response (Success - 200):
{
    "status": "success",
    "message": "Refund initiated successfully",
    "data": {
        "paymentId": "payment_uuid",
        "refundStatus": "INITIATED",
        "refundAmount": 400,
        "refundGatewayId": "razorpay_refund_id",
        "initiatedAt": "2024-05-23T14:20:00Z",
        "expectedCompletionDate": "2024-05-26"
    }
}
```

#### 4. Get Payment History
```
GET /api/v1/payments?
    type=all&
    page=1&
    pageSize=20

Headers:
Authorization: Bearer <access_token>

Response (Success - 200):
{
    "status": "success",
    "data": [
        {
            "paymentId": "payment_uuid",
            "bookingId": "booking_uuid",
            "tutorName": "Jane Smith",
            "amount": 400,
            "paymentMethod": "CARD",
            "paymentStatus": "SUCCESS",
            "transactionId": "razorpay_txn_id",
            "paidAt": "2024-05-23T14:05:00Z"
        }
    ],
    "pagination": {
        "totalItems": 25,
        "totalPages": 2,
        "currentPage": 1,
        "pageSize": 20
    }
}
```

---

### 4.8 Review & Rating APIs

#### 1. Submit Review
```
POST /api/v1/reviews

Headers:
Authorization: Bearer <access_token> (Student only)

Request:
{
    "bookingId": "booking_uuid",
    "rating": 5,
    "reviewText": "Excellent teacher! Very patient and knowledgeable.",
    "aspects": {
        "communication": 5,
        "accent": 4,
        "teachingQuality": 5
    }
}

Response (Success - 201):
{
    "status": "success",
    "message": "Review submitted successfully",
    "data": {
        "reviewId": "review_uuid",
        "bookingId": "booking_uuid",
        "rating": 5,
        "reviewText": "Excellent teacher! Very patient and knowledgeable.",
        "aspects": {
            "communication": 5,
            "accent": 4,
            "teachingQuality": 5
        },
        "submittedAt": "2024-05-25T10:30:00Z"
    }
}

Validation Rules:
- rating: 1-5, required
- reviewText: max 1000 characters
- aspects: object with keys: communication, accent, teachingQuality (optional)
- bookingId: must be completed session
```

#### 2. Get Reviews for Tutor
```
GET /api/v1/tutors/{tutorId}/reviews?
    page=1&
    pageSize=10&
    sortBy=rating&
    sortOrder=DESC

Headers:
Authorization: Bearer <access_token> (optional)

Response (Success - 200):
{
    "status": "success",
    "data": [
        {
            "reviewId": "review_uuid",
            "rating": 5,
            "reviewText": "Excellent teacher!",
            "reviewerName": "John Doe",
            "reviewDate": "2024-05-25",
            "aspects": {
                "communication": 5,
                "accent": 4,
                "teachingQuality": 5
            },
            "verifiedSession": true
        }
    ],
    "statistics": {
        "totalReviews": 145,
        "averageRating": 4.8,
        "ratingDistribution": {
            "5": 120,
            "4": 20,
            "3": 5,
            "2": 0,
            "1": 0
        },
        "aspectsAverageRating": {
            "communication": 4.8,
            "accent": 4.7,
            "teachingQuality": 4.9
        }
    },
    "pagination": {
        "totalItems": 145,
        "totalPages": 15,
        "currentPage": 1,
        "pageSize": 10
    }
}
```

#### 3. Update Review
```
PUT /api/v1/reviews/{reviewId}

Headers:
Authorization: Bearer <access_token>

Request:
{
    "rating": 4,
    "reviewText": "Good teacher, could improve on accent",
    "aspects": {
        "communication": 4,
        "accent": 3,
        "teachingQuality": 4
    }
}

Response (Success - 200):
{
    "status": "success",
    "data": {...updated review...}
}
```

---

### 4.9 Favorites APIs

#### 1. Add Tutor to Favorites
```
POST /api/v1/favorites

Headers:
Authorization: Bearer <access_token>

Request:
{
    "tutorId": "tutor_uuid"
}

Response (Success - 201):
{
    "status": "success",
    "message": "Tutor added to favorites",
    "data": {
        "favoriteId": "favorite_uuid",
        "tutorId": "tutor_uuid",
        "tutorName": "Jane Smith",
        "addedAt": "2024-05-23T15:00:00Z"
    }
}
```

#### 2. Get Favorite Tutors
```
GET /api/v1/favorites?page=1&pageSize=20

Headers:
Authorization: Bearer <access_token>

Response (Success - 200):
{
    "status": "success",
    "data": [
        {
            "favoriteId": "favorite_uuid",
            "tutorId": "tutor_uuid",
            "tutorName": "Jane Smith",
            "profileImage": "https://...",
            "hourlyRate": 500,
            "averageRating": 4.8,
            "nextAvailability": "2024-05-24T08:00:00Z",
            "addedAt": "2024-05-23T15:00:00Z"
        }
    ],
    "pagination": {
        "totalItems": 5,
        "totalPages": 1,
        "currentPage": 1,
        "pageSize": 20
    }
}
```

#### 3. Remove from Favorites
```
DELETE /api/v1/favorites/{favoriteId}

Headers:
Authorization: Bearer <access_token>

Response (Success - 200):
{
    "status": "success",
    "message": "Tutor removed from favorites"
}
```

---

### 4.10 Subscription APIs

#### 1. Get Available Subscriptions
```
GET /api/v1/subscriptions

Headers:
Authorization: Bearer <access_token> (optional)

Response (Success - 200):
{
    "status": "success",
    "data": [
        {
            "subscriptionId": "sub_uuid",
            "name": "Starter Pack",
            "description": "Perfect for beginners",
            "price": 499,
            "currency": "INR",
            "durationDays": 30,
            "totalSessions": 4,
            "costPerSession": 124.75,
            "discount": 0,
            "features": [
                "4 sessions per month",
                "1 tutor of choice",
                "Access to resource library",
                "Email support"
            ],
            "isPopular": false
        },
        {
            "subscriptionId": "sub_uuid",
            "name": "Pro Pack",
            "description": "For serious learners",
            "price": 1299,
            "currency": "INR",
            "durationDays": 30,
            "totalSessions": 12,
            "costPerSession": 108.25,
            "discount": 15,
            "features": [
                "12 sessions per month",
                "Any tutor of choice",
                "Full resource library",
                "Priority support",
                "Custom learning path"
            ],
            "isPopular": true
        }
    ]
}
```

#### 2. Subscribe to Plan
```
POST /api/v1/students/subscriptions

Headers:
Authorization: Bearer <access_token>

Request:
{
    "subscriptionId": "sub_uuid",
    "paymentMethod": "CARD",
    "autoRenew": true
}

Response (Success - 201):
{
    "status": "success",
    "message": "Subscription activated successfully",
    "data": {
        "subscriptionId": "student_sub_uuid",
        "planName": "Pro Pack",
        "startDate": "2024-05-23",
        "endDate": "2024-06-23",
        "sessionsRemaining": 12,
        "autoRenew": true,
        "paymentDetails": {
            "orderId": "razorpay_order_id",
            "amount": 1299,
            "currency": "INR"
        }
    }
}
```

#### 3. Get Current Subscription
```
GET /api/v1/students/subscriptions/current

Headers:
Authorization: Bearer <access_token>

Response (Success - 200):
{
    "status": "success",
    "data": {
        "subscriptionId": "student_sub_uuid",
        "planName": "Pro Pack",
        "startDate": "2024-05-23",
        "endDate": "2024-06-23",
        "daysRemaining": 31,
        "sessionsRemaining": 8,
        "sessionsUsed": 4,
        "isActive": true,
        "autoRenew": true,
        "canRenew": true,
        "renewalPrice": 1299
    }
}
```

---

### 4.11 Notification APIs

#### 1. Get Notifications
```
GET /api/v1/notifications?page=1&pageSize=20&unreadOnly=false

Headers:
Authorization: Bearer <access_token>

Response (Success - 200):
{
    "status": "success",
    "data": [
        {
            "notificationId": "notif_uuid",
            "type": "SESSION_REMINDER",
            "title": "Session starting soon",
            "message": "Your session with Jane Smith starts in 15 minutes",
            "actionUrl": "/sessions/booking_uuid",
            "isRead": false,
            "data": {
                "bookingId": "booking_uuid",
                "tutorName": "Jane Smith"
            },
            "createdAt": "2024-05-25T07:45:00Z"
        }
    ],
    "unreadCount": 3,
    "pagination": {
        "totalItems": 45,
        "totalPages": 3,
        "currentPage": 1,
        "pageSize": 20
    }
}
```

#### 2. Mark Notification as Read
```
PUT /api/v1/notifications/{notificationId}/read

Headers:
Authorization: Bearer <access_token>

Request: {}

Response (Success - 200):
{
    "status": "success",
    "data": {
        "notificationId": "notif_uuid",
        "isRead": true,
        "readAt": "2024-05-25T07:50:00Z"
    }
}
```

#### 3. Mark All Notifications as Read
```
PUT /api/v1/notifications/read-all

Headers:
Authorization: Bearer <access_token>

Request: {}

Response (Success - 200):
{
    "status": "success",
    "message": "All notifications marked as read"
}
```

---

### 4.12 Coupon APIs

#### 1. Validate Coupon
```
POST /api/v1/coupons/validate

Headers:
Authorization: Bearer <access_token>

Request:
{
    "couponCode": "SUMMER20",
    "bookingAmount": 500
}

Response (Success - 200):
{
    "status": "success",
    "data": {
        "couponCode": "SUMMER20",
        "discountType": "PERCENTAGE",
        "discountValue": 20,
        "maxDiscount": 100,
        "originalAmount": 500,
        "discountAmount": 100,
        "finalAmount": 400,
        "message": "Coupon applied successfully"
    }
}

Response (Error - 400):
{
    "status": "error",
    "message": "Coupon is not valid or expired",
    "errorCode": "INVALID_COUPON"
}
```

---

### 4.13 Home & Content APIs

#### 1. Get Home Page Data
```
GET /api/v1/home

Headers:
Authorization: Bearer <access_token> (optional)

Response (Success - 200):
{
    "status": "success",
    "data": {
        "userGreeting": "Hey Rohit Kumar Srivastava",
        "currentDate": "23 May, 2024",
        "tagline": "Chase your dream with EnglishYaari!",
        "banners": [
            {
                "bannerId": "banner_uuid",
                "title": "How EnglishYaari works?",
                "description": "Skyrocket your English fluency",
                "bannerImageUrl": "https://...",
                "actionText": "Explore now",
                "actionUrl": "/explore"
            }
        ],
        "trialSession": {
            "title": "Book 1-on-1 Trial",
            "description": "Try for 25 minutes",
            "price": 99,
            "actionText": "Book Now @99",
            "actionUrl": "/book-trial"
        },
        "subscriptionPromo": {
            "title": "Choose your plan",
            "description": "Practice with experts",
            "actionText": "Subscribe",
            "actionUrl": "/subscriptions"
        },
        "offers": [
            {
                "offerId": "offer_uuid",
                "title": "EY Summer SALE",
                "description": "Avail upto 30% OFF",
                "discountPercentage": 30,
                "bannerImageUrl": "https://...",
                "validUntil": "11:59 PM",
                "actionUrl": "/offers/offer_uuid"
            }
        ],
        "featuredTutors": [
            {
                "tutorId": "tutor_uuid",
                "name": "Jane Smith",
                "profileImage": "https://...",
                "rating": 4.8,
                "sessionsCompleted": 250,
                "nextAvailability": "2024-05-24T08:00:00Z",
                "hourlyRate": 500
            }
        ],
        "testimonials": [
            {
                "testimonialId": "test_uuid",
                "studentName": "John Doe",
                "profileImage": "https://...",
                "rating": 5,
                "comment": "Best platform for learning English!",
                "date": "2024-05-20"
            }
        ]
    }
}
```

#### 2. Get Offers
```
GET /api/v1/offers

Headers:
Authorization: Bearer <access_token> (optional)

Response (Success - 200):
{
    "status": "success",
    "data": [
        {
            "offerId": "offer_uuid",
            "title": "EY Summer SALE",
            "description": "Avail upto 30% OFF",
            "offerType": "SEASONAL",
            "discountPercentage": 30,
            "validFrom": "2024-05-01",
            "validUntil": "2024-05-31",
            "bannerImageUrl": "https://...",
            "actionUrl": "/offers/offer_uuid"
        }
    ]
}
```

---

### 4.14 Admin APIs

#### 1. Verify Tutor
```
POST /api/v1/admin/tutors/{tutorId}/verify

Headers:
Authorization: Bearer <access_token> (Admin only)

Request:
{
    "status": "VERIFIED",
    "notes": "All documents verified successfully"
}

Response (Success - 200):
{
    "status": "success",
    "message": "Tutor verified successfully",
    "data": {
        "tutorId": "tutor_uuid",
        "verificationStatus": "VERIFIED",
        "verifiedAt": "2024-05-23T16:00:00Z",
        "verifiedByAdmin": "admin_name"
    }
}
```

#### 2. Block/Unblock User
```
POST /api/v1/admin/users/{userId}/block

Headers:
Authorization: Bearer <access_token> (Admin only)

Request:
{
    "action": "BLOCK",
    "reason": "Inappropriate behavior"
}

Response (Success - 200):
{
    "status": "success",
    "data": {
        "userId": "user_uuid",
        "isBlocked": true,
        "blockedAt": "2024-05-23T16:05:00Z"
    }
}
```

#### 3. Manage Featured Tutors
```
POST /api/v1/admin/featured-tutors

Headers:
Authorization: Bearer <access_token> (Admin only)

Request:
{
    "tutorId": "tutor_uuid",
    "startDate": "2024-05-23",
    "endDate": "2024-06-23",
    "positionOrder": 1
}

Response (Success - 201):
{
    "status": "success",
    "data": {
        "featuredId": "featured_uuid",
        "tutorId": "tutor_uuid",
        "startDate": "2024-05-23",
        "endDate": "2024-06-23",
        "positionOrder": 1
    }
}
```

#### 4. Get Admin Dashboard Stats
```
GET /api/v1/admin/dashboard?
    startDate=2024-05-01&
    endDate=2024-05-31

Headers:
Authorization: Bearer <access_token> (Admin only)

Response (Success - 200):
{
    "status": "success",
    "data": {
        "summary": {
            "totalUsers": 5234,
            "totalTutors": 345,
            "totalStudents": 4889,
            "totalSessions": 12456,
            "totalRevenue": 6234500,
            "activeUsers": 2345,
            "newUsersThisMonth": 456
        },
        "revenueData": {
            "totalRevenue": 6234500,
            "tutorCommission": 4987600,
            "platformEarnings": 1246900,
            "monthlyTrend": [
                {
                    "date": "2024-05-01",
                    "revenue": 200000
                }
            ]
        },
        "sessionStats": {
            "totalSessions": 12456,
            "completedSessions": 11234,
            "cancelledSessions": 1000,
            "averageSessionDuration": 3600,
            "completionRate": 90.2
        },
        "tutorStats": {
            "totalTutors": 345,
            "verifiedTutors": 298,
            "pendingVerification": 35,
            "topTutors": [
                {
                    "tutorId": "tutor_uuid",
                    "name": "Jane Smith",
                    "rating": 4.8,
                    "sessionsCompleted": 250,
                    "earnings": 125000
                }
            ]
        }
    }
}
```

---

## 5. AUTHENTICATION & AUTHORIZATION

### 5.1 JWT Token Structure

```javascript
{
    "typ": "JWT",
    "alg": "HS256"
}

{
    "sub": "user_uuid",
    "userId": "user_uuid",
    "phoneNumber": "+919876543210",
    "role": "STUDENT",
    "iat": 1684848000,
    "exp": 1684851600,
    "iss": "englishyaari",
    "aud": "englishyaari-mobile"
}
```

### 5.2 Role-Based Access Control

```
STUDENT:
- GET /api/v1/students/profile
- GET /api/v1/tutors (browse)
- POST /api/v1/bookings
- GET /api/v1/bookings
- POST /api/v1/reviews
- GET /api/v1/notifications
- POST /api/v1/favorites

TUTOR:
- GET /api/v1/tutors/profile
- PUT /api/v1/tutors/profile
- POST /api/v1/tutors/availability-slots
- GET /api/v1/tutors/bookings
- POST /api/v1/bookings/{id}/accept
- POST /api/v1/bookings/{id}/reject
- GET /api/v1/tutors/earnings

ADMIN:
- GET /api/v1/admin/users
- POST /api/v1/admin/users/{id}/block
- POST /api/v1/admin/tutors/{id}/verify
- POST /api/v1/admin/offers
- GET /api/v1/admin/dashboard
- POST /api/v1/admin/featured-tutors
```

---

## 6. REAL-TIME SYSTEMS

### 6.1 WebSocket Events (Socket.IO)

#### User Connection
```javascript
// Client connects and joins room
socket.emit('join_room', {
    roomId: 'room_uuid',
    userId: 'user_uuid',
    userName: 'John Doe',
    userType: 'STUDENT'
});

// Server broadcasts user joined
socket.on('user_joined', {
    roomId: 'room_uuid',
    userId: 'user_uuid',
    userName: 'John Doe',
    timestamp: '2024-05-25T08:00:00Z'
});
```

#### WebRTC Signaling
```javascript
// Offer
socket.emit('offer', {
    to: 'other_user_id',
    offer: {
        type: 'offer',
        sdp: '...'
    }
});

// Answer
socket.emit('answer', {
    to: 'other_user_id',
    answer: {
        type: 'answer',
        sdp: '...'
    }
});

// ICE Candidate
socket.emit('ice_candidate', {
    to: 'other_user_id',
    candidate: {
        candidate: '...',
        sdpMLineIndex: 0,
        sdpMid: 'video'
    }
});
```

#### Session Events
```javascript
// Session started
socket.emit('session_started', {
    sessionId: 'session_uuid',
    roomId: 'room_uuid',
    timestamp: '2024-05-25T08:00:00Z'
});

// User left
socket.emit('user_left', {
    userId: 'user_uuid',
    timestamp: '2024-05-25T09:00:00Z',
    reason: 'normal|disconnected'
});

// Session ended
socket.emit('session_ended', {
    sessionId: 'session_uuid',
    duration: 3600,
    timestamp: '2024-05-25T09:00:00Z'
});
```

#### Chat Messages
```javascript
socket.emit('send_message', {
    roomId: 'room_uuid',
    message: 'Hello!',
    timestamp: '2024-05-25T08:05:00Z'
});

socket.on('receive_message', {
    userId: 'user_uuid',
    userName: 'Jane Smith',
    message: 'Hello!',
    timestamp: '2024-05-25T08:05:00Z'
});
```

### 6.2 Notification System

#### Push Notification Types
```
BOOKING_CONFIRMATION:
{
    "title": "Booking Confirmed",
    "body": "Your session with Jane Smith on May 25 at 8:00 AM is confirmed",
    "data": {
        "bookingId": "booking_uuid",
        "action": "OPEN_BOOKING"
    }
}

SESSION_REMINDER:
{
    "title": "Session Starting Soon",
    "body": "Your session with Jane Smith starts in 15 minutes",
    "data": {
        "bookingId": "booking_uuid",
        "action": "JOIN_SESSION"
    }
}

BOOKING_ACCEPTED:
{
    "title": "Booking Accepted",
    "body": "Jane Smith accepted your booking for May 25",
    "data": {
        "bookingId": "booking_uuid"
    }
}

PAYMENT_SUCCESS:
{
    "title": "Payment Successful",
    "body": "Payment of ₹400 received for booking",
    "data": {
        "paymentId": "payment_uuid"
    }
}

REVIEW_RECEIVED:
{
    "title": "New Review",
    "body": "Jane Smith gave you a 5-star review",
    "data": {
        "reviewId": "review_uuid"
    }
}
```

---

## 7. PAYMENT SYSTEM

### 7.1 Razorpay Integration Flow

```
1. Create Booking
   ├─ Calculate amount
   ├─ Apply coupon
   └─ Store booking with PENDING status

2. Initiate Payment
   ├─ Create Razorpay order
   ├─ Return order details to frontend
   └─ Store order_id in database

3. Frontend Razorpay Integration
   ├─ Show Razorpay payment modal
   ├─ User completes payment
   └─ Razorpay returns payment result

4. Verify Payment
   ├─ Verify signature
   ├─ Update booking to CONFIRMED
   ├─ Update payment status
   └─ Create session record

5. Webhook Handler
   ├─ Listen to payment.failed
   ├─ Listen to payment.authorized
   ├─ Update database
   └─ Send notifications
```

### 7.2 Payment Webhook

```
POST /api/v1/webhooks/razorpay

Headers:
X-Razorpay-Signature: signature

Request:
{
    "event": "payment.authorized",
    "created_at": 1684848000,
    "payload": {
        "payment": {
            "entity": {
                "id": "pay_xyz123",
                "entity": "payment",
                "amount": 40000,
                "currency": "INR",
                "status": "authorized",
                "method": "card",
                "description": "Session booking",
                "order_id": "order_xyz",
                "notes": {
                    "bookingId": "booking_uuid"
                }
            }
        }
    }
}

Response: 200 OK
```

---

## 8. REDIS STRATEGY

### 8.1 Cache Keys Structure

```
# OTP Storage (15 minute expiry)
otp:{phoneNumber} = { code, attempts, expiryTime }
otp_lock:{phoneNumber} = 1 (with 1 hour expiry for rate limiting)

# Session Management (30 minute expiry)
session:{sessionToken} = { userId, role, permissions }

# Online Users (persistent)
online_users:student:{studentId} = { status: "online", lastSeen }
online_users:tutor:{tutorId} = { status: "online", lastSeen }

# Tutor Availability Cache (24 hour expiry)
tutor_slots:{tutorId}:{date} = [
    { slotId, startTime, endTime, available, booked }
]

# Featured Tutors Cache (1 hour expiry)
featured_tutors = [
    { tutorId, name, rating, position }
]

# Tutor Search Index (1 hour expiry)
search_index:tutors = sorted set of tutor documents

# Booking Locks (5 minute expiry)
booking_lock:{tutorId}:{date}:{time} = 1
(Prevents double-booking)

# User Wallet Balance (5 minute expiry)
wallet:{userId} = { balance, lastUpdated }

# Rate Limiting
api_calls:{userId}:{endpoint} = counter (1 minute window)

# Realtime Presence
room:{roomId}:users = { userId: { name, joinedAt } }
user:{userId}:rooms = [roomId]

# Notifications Queue
notifications:pending = [{ userId, notificationId }]

# Session Cache (30 minute expiry)
session:{bookingId} = {
    bookingId, studentId, tutorId, startTime, status
}
```

### 8.2 Redis Connection Pool

```java
@Configuration
public class RedisConfig {
    @Bean
    public RedisConnectionFactory redisConnectionFactory() {
        JedisClientConfiguration.JedisClientConfigurationBuilder jedisClientConfiguration
            = JedisClientConfiguration.builder();
        jedisClientConfiguration.usePooling().poolConfig(jedisPoolConfig());

        return new JedisConnectionFactory(jedisClientConfiguration.build());
    }

    @Bean
    public JedisPoolConfig jedisPoolConfig() {
        JedisPoolConfig jedisPoolConfig = new JedisPoolConfig();
        jedisPoolConfig.setMaxTotal(20);
        jedisPoolConfig.setMaxIdle(10);
        jedisPoolConfig.setMinIdle(5);
        jedisPoolConfig.setTestOnBorrow(true);
        jedisPoolConfig.setTestOnReturn(true);
        return jedisPoolConfig;
    }

    @Bean
    public RedisTemplate<String, Object> redisTemplate() {
        RedisTemplate<String, Object> template = new RedisTemplate<>();
        template.setConnectionFactory(redisConnectionFactory());
        // Configure serialization
        return template;
    }
}
```

---

## 9. FOLDER STRUCTURE

```
englishyaari-backend/
├── src/
│   ├── main/
│   │   ├── java/
│   │   │   └── com/englishyaari/
│   │   │       ├── EYBackendApplication.java
│   │   │       ├── config/
│   │   │       │   ├── RedisConfig.java
│   │   │       │   ├── SecurityConfig.java
│   │   │       │   ├── WebSocketConfig.java
│   │   │       │   ├── CorsConfig.java
│   │   │       │   ├── JwtConfig.java
│   │   │       │   ├── S3Config.java
│   │   │       │   └── RazorpayConfig.java
│   │   │       ├── controller/
│   │   │       │   ├── AuthController.java
│   │   │       │   ├── StudentController.java
│   │   │       │   ├── TutorController.java
│   │   │       │   ├── BookingController.java
│   │   │       │   ├── SessionController.java
│   │   │       │   ├── PaymentController.java
│   │   │       │   ├── ReviewController.java
│   │   │       │   ├── NotificationController.java
│   │   │       │   ├── HomeController.java
│   │   │       │   ├── SubscriptionController.java
│   │   │       │   ├── FavoriteController.java
│   │   │       │   ├── CouponController.java
│   │   │       │   └── AdminController.java
│   │   │       ├── service/
│   │   │       │   ├── AuthService.java
│   │   │       │   ├── StudentService.java
│   │   │       │   ├── TutorService.java
│   │   │       │   ├── BookingService.java
│   │   │       │   ├── SessionService.java
│   │   │       │   ├── PaymentService.java
│   │   │       │   ├── ReviewService.java
│   │   │       │   ├── NotificationService.java
│   │   │       │   ├── SubscriptionService.java
│   │   │       │   ├── FavoriteService.java
│   │   │       │   ├── CouponService.java
│   │   │       │   ├── FileUploadService.java
│   │   │       │   ├── TutorFilteringService.java
│   │   │       │   ├── AvailabilityService.java
│   │   │       │   └── AdminService.java
│   │   │       ├── repository/
│   │   │       │   ├── UserRepository.java
│   │   │       │   ├── StudentProfileRepository.java
│   │   │       │   ├── TutorProfileRepository.java
│   │   │       │   ├── BookingRepository.java
│   │   │       │   ├── PaymentRepository.java
│   │   │       │   ├── ReviewRepository.java
│   │   │       │   ├── TutorAvailabilitySlotRepository.java
│   │   │       │   ├── BlockedSlotRepository.java
│   │   │       │   ├── NotificationRepository.java
│   │   │       │   ├── FavoriteRepository.java
│   │   │       │   ├── CouponRepository.java
│   │   │       │   ├── SubscriptionRepository.java
│   │   │       │   ├── StudentSubscriptionRepository.java
│   │   │       │   ├── OfferRepository.java
│   │   │       │   └── SessionRepository.java
│   │   │       ├── entity/
│   │   │       │   ├── User.java
│   │   │       │   ├── StudentProfile.java
│   │   │       │   ├── TutorProfile.java
│   │   │       │   ├── Booking.java
│   │   │       │   ├── Payment.java
│   │   │       │   ├── Review.java
│   │   │       │   ├── TutorAvailabilitySlot.java
│   │   │       │   ├── BlockedSlot.java
│   │   │       │   ├── Notification.java
│   │   │       │   ├── Favorite.java
│   │   │       │   ├── Coupon.java
│   │   │       │   ├── Subscription.java
│   │   │       │   ├── StudentSubscription.java
│   │   │       │   ├── Offer.java
│   │   │       │   ├── Session.java
│   │   │       │   ├── TutorEarnings.java
│   │   │       │   ├── WalletTransaction.java
│   │   │       │   ├── TutorExpertise.java
│   │   │       │   └── AdminLog.java
│   │   │       ├── dto/
│   │   │       │   ├── request/
│   │   │       │   │   ├── SendOtpRequest.java
│   │   │       │   │   ├── VerifyOtpRequest.java
│   │   │       │   │   ├── CreateBookingRequest.java
│   │   │       │   │   ├── SubmitReviewRequest.java
│   │   │       │   │   └── ... (other request DTOs)
│   │   │       │   ├── response/
│   │   │       │   │   ├── AuthResponse.java
│   │   │       │   │   ├── TutorProfileResponse.java
│   │   │       │   │   ├── BookingResponse.java
│   │   │       │   │   └── ... (other response DTOs)
│   │   │       │   └── mapper/
│   │   │       │       ├── UserMapper.java
│   │   │       │       ├── BookingMapper.java
│   │   │       │       └── ... (other mappers)
│   │   │       ├── security/
│   │   │       │   ├── JwtTokenProvider.java
│   │   │       │   ├── JwtAuthenticationFilter.java
│   │   │       │   ├── UserPrincipal.java
│   │   │       │   ├── CustomAuthenticationEntryPoint.java
│   │   │       │   └── CustomAccessDeniedHandler.java
│   │   │       ├── exception/
│   │   │       │   ├── GlobalExceptionHandler.java
│   │   │       │   ├── ApiException.java
│   │   │       │   ├── ResourceNotFoundException.java
│   │   │       │   ├── UnauthorizedException.java
│   │   │       │   ├── ValidationException.java
│   │   │       │   └── PaymentException.java
│   │   │       ├── websocket/
│   │   │       │   ├── WebSocketEventHandler.java
│   │   │       │   ├── RoomEventHandler.java
│   │   │       │   ├── SignalingHandler.java
│   │   │       │   └── NotificationEventHandler.java
│   │   │       ├── util/
│   │   │       │   ├── JwtUtil.java
│   │   │       │   ├── OtpUtil.java
│   │   │       │   ├── ValidationUtil.java
│   │   │       │   ├── TimeUtil.java
│   │   │       │   ├── S3Util.java
│   │   │       │   ├── RazorpayUtil.java
│   │   │       │   └── CacheUtil.java
│   │   │       ├── filter/
│   │   │       │   ├── RequestLoggingFilter.java
│   │   │       │   ├── RateLimitingFilter.java
│   │   │       │   └── CorsFilter.java
│   │   │       ├── listener/
│   │   │       │   ├── ApplicationStartupListener.java
│   │   │       │   └── ... (event listeners)
│   │   │       └── scheduler/
│   │   │           ├── NotificationScheduler.java
│   │   │           ├── BookingScheduler.java
│   │   │           ├── PayoutScheduler.java
│   │   │           └── CleanupScheduler.java
│   │   └── resources/
│   │       ├── application.yml
│   │       ├── application-dev.yml
│   │       ├── application-prod.yml
│   │       ├── application-test.yml
│   │       ├── db/
│   │       │   └── migration/
│   │       │       ├── V1__initial_schema.sql
│   │       │       ├── V2__add_indexes.sql
│   │       │       └── ... (migration files)
│   │       └── logback-spring.xml
│   └── test/
│       ├── java/com/englishyaari/
│       │   ├── controller/
│       │   │   └── AuthControllerTest.java
│       │   ├── service/
│       │   │   └── BookingServiceTest.java
│       │   ├── repository/
│       │   │   └── UserRepositoryTest.java
│       │   └── util/
│       │       └── JwtUtilTest.java
│       └── resources/
│           ├── application-test.yml
│           └── test-data.sql
├── docker-compose.yml
├── Dockerfile
├── pom.xml
└── README.md
```

---

## 10. SECURITY BEST PRACTICES

### 10.1 Input Validation
```java
@PostMapping("/auth/send-otp")
public ResponseEntity<?> sendOtp(@Valid @RequestBody SendOtpRequest request) {
    // Validation happens automatically with @Valid
    // Additional custom validation
    if (!isValidPhoneNumber(request.getPhoneNumber())) {
        throw new ValidationException("Invalid phone number");
    }
    return ResponseEntity.ok(authService.sendOtp(request));
}
```

### 10.2 Rate Limiting
```java
@Component
public class RateLimitingFilter extends OncePerRequestFilter {
    @Override
    protected void doFilterInternal(HttpServletRequest request, 
                                    HttpServletResponse response, 
                                    FilterChain filterChain)
            throws ServletException, IOException {
        String userId = getUserIdFromRequest(request);
        String endpoint = request.getRequestURI();
        String key = userId + ":" + endpoint;
        
        int requestCount = redisTemplate.opsForValue()
            .increment(key).intValue();
        
        if (requestCount > MAX_REQUESTS_PER_MINUTE) {
            response.setStatus(429);
            response.getWriter().write("Too many requests");
            return;
        }
        
        filterChain.doFilter(request, response);
    }
}
```

### 10.3 SQL Injection Prevention
```java
@Repository
public interface BookingRepository extends JpaRepository<Booking, UUID> {
    // Use parameterized queries
    @Query("SELECT b FROM Booking b WHERE b.studentId = :studentId")
    List<Booking> findByStudentId(@Param("studentId") UUID studentId);
}
```

### 10.4 XSS Protection
```java
@Configuration
public class SecurityConfig extends WebSecurityConfigurerAdapter {
    @Override
    protected void configure(HttpSecurity http) throws Exception {
        http
            .headers()
            .xssProtection()
            .and()
            .contentSecurityPolicy("script-src 'self'");
    }
}
```

### 10.5 CSRF Protection
```java
@PostMapping("/bookings")
@CsrfToken
public ResponseEntity<?> createBooking(@Valid @RequestBody CreateBookingRequest request) {
    return ResponseEntity.ok(bookingService.createBooking(request));
}
```

### 10.6 Secure Password Storage
```java
@Service
public class AuthService {
    @Autowired
    private PasswordEncoder passwordEncoder;
    
    public void registerUser(RegisterRequest request) {
        User user = new User();
        user.setPassword(passwordEncoder.encode(request.getPassword()));
        userRepository.save(user);
    }
}
```

### 10.7 Secure Payment Handling
```java
@Service
public class PaymentService {
    public PaymentVerificationResponse verifyPayment(PaymentVerificationRequest request) {
        // Never log sensitive payment data
        String signature = generateSignature(request.getOrderId(), request.getPaymentId());
        
        if (!signature.equals(request.getSignature())) {
            throw new PaymentException("Payment verification failed");
        }
        
        // Update payment status
        return new PaymentVerificationResponse(...);
    }
}
```

---

## 11. DEPLOYMENT & SCALING

### 11.1 Docker Deployment

```dockerfile
# Dockerfile
FROM openjdk:17-jdk-slim

WORKDIR /app

COPY target/englishyaari-backend-1.0.0.jar app.jar

EXPOSE 8080 8443 8081

# Health check
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
    CMD curl -f http://localhost:8080/api/v1/health || exit 1

ENTRYPOINT ["java", "-jar", "app.jar"]
```

### 11.2 Docker Compose for Local Development

```yaml
# docker-compose.yml
version: '3.8'

services:
  postgres:
    image: postgres:15-alpine
    environment:
      POSTGRES_DB: englishyaari
      POSTGRES_USER: ey_user
      POSTGRES_PASSWORD: secure_password
    ports:
      - "5432:5432"
    volumes:
      - postgres_data:/var/lib/postgresql/data

  redis:
    image: redis:7-alpine
    ports:
      - "6379:6379"
    volumes:
      - redis_data:/data

  backend:
    build: .
    environment:
      SPRING_DATASOURCE_URL: jdbc:postgresql://postgres:5432/englishyaari
      SPRING_DATASOURCE_USERNAME: ey_user
      SPRING_DATASOURCE_PASSWORD: secure_password
      SPRING_REDIS_HOST: redis
      SPRING_REDIS_PORT: 6379
    ports:
      - "8080:8080"
      - "8081:8081"
    depends_on:
      - postgres
      - redis

volumes:
  postgres_data:
  redis_data:
```

### 11.3 Kubernetes Deployment (Optional)

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: englishyaari-backend
spec:
  replicas: 3
  selector:
    matchLabels:
      app: englishyaari-backend
  template:
    metadata:
      labels:
        app: englishyaari-backend
    spec:
      containers:
      - name: backend
        image: englishyaari-backend:latest
        ports:
        - containerPort: 8080
        env:
        - name: SPRING_DATASOURCE_URL
          valueFrom:
            secretKeyRef:
              name: db-secret
              key: url
        resources:
          requests:
            memory: "512Mi"
            cpu: "250m"
          limits:
            memory: "1Gi"
            cpu: "500m"
        livenessProbe:
          httpGet:
            path: /api/v1/health
            port: 8080
          initialDelaySeconds: 30
          periodSeconds: 10
        readinessProbe:
          httpGet:
            path: /api/v1/health
            port: 8080
          initialDelaySeconds: 10
          periodSeconds: 5
```

### 11.4 Scaling Strategies

#### Horizontal Scaling
- Load balancer (Nginx/HAProxy) distributes traffic
- Multiple backend instances behind load balancer
- PostgreSQL replication for read scaling
- Redis cluster for distributed caching

#### Database Optimization
- Connection pooling (HikariCP)
- Query optimization & indexing
- Partitioning high-volume tables
- Read replicas for analytics

#### Caching Strategy
- Redis for session management
- Cache-aside pattern for frequently accessed data
- Cache invalidation strategy
- Circuit breakers for failed services

#### Microservices (Future)
```
monolith → microservices
├── Auth Service
├── Booking Service
├── Payment Service
├── Notification Service
├── Video Call Service
└── Admin Service
```

---

## 12. IMPLEMENTATION CHECKLIST

### Phase 1: Authentication & Core Setup (Week 1-2)
- [ ] Set up Spring Boot project structure
- [ ] Configure PostgreSQL database
- [ ] Implement authentication (OTP + JWT)
- [ ] Create User, StudentProfile, TutorProfile entities
- [ ] Implement user registration & login
- [ ] Set up Redis for caching
- [ ] Implement JWT token validation

### Phase 2: Tutor Management (Week 3-4)
- [ ] Create TutorProfile management APIs
- [ ] Implement availability slot management
- [ ] Create blocked slots functionality
- [ ] Implement expertise management
- [ ] Create tutor listing & filtering APIs
- [ ] Implement tutor search functionality
- [ ] Add tutor verification system

### Phase 3: Booking & Session (Week 5-6)
- [ ] Create booking APIs
- [ ] Implement slot availability checking
- [ ] Prevent double-booking logic
- [ ] Create session APIs
- [ ] Implement WebRTC signaling
- [ ] Add session recording setup

### Phase 4: Payment Integration (Week 7-8)
- [ ] Integrate Razorpay
- [ ] Create payment APIs
- [ ] Implement payment verification
- [ ] Add refund handling
- [ ] Create webhook handlers
- [ ] Implement coupon system

### Phase 5: Reviews & Notifications (Week 9-10)
- [ ] Create review APIs
- [ ] Implement rating system
- [ ] Set up Firebase Cloud Messaging
- [ ] Create notification APIs
- [ ] Implement WebSocket notifications
- [ ] Add email notifications

### Phase 6: Subscriptions & Offers (Week 11-12)
- [ ] Create subscription plans
- [ ] Implement subscription management
- [ ] Add offer management
- [ ] Create subscription payment flow
- [ ] Implement subscription validation

### Phase 7: Admin & Dashboard (Week 13-14)
- [ ] Create admin APIs
- [ ] Implement user management
- [ ] Add analytics dashboard
- [ ] Create tutor verification panel
- [ ] Add reporting system
- [ ] Implement admin logs

### Phase 8: Testing & Deployment (Week 15-16)
- [ ] Unit testing (70% coverage)
- [ ] Integration testing
- [ ] Load testing
- [ ] Security testing
- [ ] Docker containerization
- [ ] CI/CD setup
- [ ] Production deployment

---

## 13. ADDITIONAL FEATURES & ENHANCEMENTS

### Future Enhancements
1. **AI-Powered Tutor Recommendation**
   - ML model to recommend tutors based on student profile
   - Personalized learning path suggestions

2. **Group Sessions**
   - Allow multiple students to book session with one tutor
   - Reduced pricing for group sessions

3. **Gamification**
   - Badges & achievements for students
   - Leaderboards
   - Streak tracking

4. **Live Classes**
   - Scheduled live classes for groups
   - Record and share later

5. **AI Tutor (Chatbot)**
   - AI-powered chatbot for basic questions
   - 24/7 availability

6. **Mobile App Enhancements**
   - Offline support for resources
   - Video caching
   - Better battery management

7. **Advanced Analytics**
   - Student progress tracking
   - Learning insights
   - Tutor performance metrics

8. **Marketplace for Resources**
   - Tutors can sell study materials
   - Students can access resources

9. **Referral Program**
   - Incentivize user referrals
   - Referral commissions

10. **Language Expansion**
    - Support for multiple Indian languages
    - Multi-language UI

---

## CONCLUSION

This documentation provides a complete, production-ready backend architecture for the EnglishYaari application. All APIs, database schemas, and systems are documented with examples and validation rules. 

The architecture is scalable, secure, and follows Spring Boot best practices. The team can follow the implementation checklist to build this system incrementally over 16 weeks.

For any questions or clarifications, refer to specific sections or create detailed issue tickets for implementation.

---

**Document Version**: 1.0
**Last Updated**: May 23, 2024
**Status**: Ready for Development

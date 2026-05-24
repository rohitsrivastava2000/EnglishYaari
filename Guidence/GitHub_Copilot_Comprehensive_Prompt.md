# GITHUB COPILOT PROMPT - EnglishYaari Backend Project Generation

**Read this entire prompt before starting. Copy and use in GitHub Copilot or your IDE.**

---

## COMPREHENSIVE PROJECT GENERATION PROMPT

```
You are an expert Spring Boot architect. Generate a complete, production-ready backend for EnglishYaari, 
an online English tutoring platform using React Native frontend.

PROJECT SPECIFICATIONS:
==================

TECH STACK:
- Spring Boot 3.x (Latest stable)
- PostgreSQL 15+
- Redis 7.x (for caching & real-time)
- JWT + Firebase OTP Authentication
- Razorpay Payment Gateway Integration
- WebSocket (Socket.IO) for real-time notifications
- AWS S3 for file storage
- Docker & Docker Compose
- Maven for build

PROJECT STRUCTURE:
- Generate complete folder structure as per the architecture document
- Implement all entities, repositories, services, controllers
- Create DTOs for all request/response objects
- Implement all 14 API endpoint groups (Auth, Student, Tutor, Booking, Session, Payment, Review, 
  Notification, Subscription, Favorite, Coupon, Home, Admin)
- Add comprehensive error handling
- Implement security features (JWT, RBAC, rate limiting)
- Create configuration classes for all external services

DATABASE SETUP:
- PostgreSQL schema with all 23+ tables
- Proper foreign keys and constraints
- Indexes on frequently queried columns
- UUIDs for primary keys
- Timestamp fields (created_at, updated_at, deleted_at)
- Soft delete support
- JSONB fields for flexible data

DETAILED REQUIREMENTS:

1. ENTITIES (Create all entities with proper JPA annotations):
   - User (with role: STUDENT, TUTOR, ADMIN)
   - StudentProfile
   - TutorProfile
   - TutorAvailabilitySlot
   - BlockedSlot
   - Booking (with multiple status enums)
   - Payment (with Razorpay integration)
   - Review (with rating aspects)
   - Notification
   - Subscription
   - StudentSubscription
   - Favorite
   - Coupon
   - Offer
   - TutorExpertise
   - WalletTransaction
   - Session
   - TutorEarnings
   - FeaturedTutor
   - AdminLog
   
   For each entity:
   - Use UUID as primary key
   - Add @EntityListeners(AuditingEntityListener.class) for audit fields
   - Add proper validation annotations (@NotNull, @Size, etc.)
   - Add JPA relationships with proper fetch types
   - Add toString(), equals(), hashCode() methods
   - Add Lombok @Getter, @Setter, @AllArgsConstructor, @NoArgsConstructor

2. REPOSITORIES (Create Spring Data JPA repositories):
   - Extend JpaRepository<Entity, UUID>
   - Add custom query methods with @Query
   - Add pagination support
   - Add custom filtering queries
   - Proper naming conventions
   - Example queries:
     * UserRepository.findByPhoneNumber(String phoneNumber)
     * TutorProfileRepository.findAllByVerificationStatusAndIsActive()
     * BookingRepository.findUpcomingBookingsForStudent()
     * ReviewRepository.findByReviewedUserId(UUID userId)

3. DTOs (Create Request and Response DTOs):
   - SendOtpRequest, VerifyOtpRequest, AuthResponse
   - CreateBookingRequest, BookingResponse, BookingDetailsResponse
   - TutorProfileRequest, TutorProfileResponse, TutorListItemResponse
   - SubmitReviewRequest, ReviewResponse, ReviewStatsResponse
   - CreatePaymentRequest, PaymentVerificationRequest, PaymentResponse
   - SubscriptionResponse, StudentSubscriptionResponse
   - NotificationResponse, NotificationListResponse
   - Use Lombok @Data, @Builder for DTOs
   - Add validation annotations
   - Create MapStruct mappers for entity to DTO conversion

4. SERVICES (Implement all business logic):

   A. AuthService:
      - sendOtp(SendOtpRequest) - Generates OTP, stores in Redis with 15-min expiry, rate limit to 3/hour
      - verifyOtp(VerifyOtpRequest) - Verifies OTP, creates user, returns JWT tokens
      - refreshToken(String refreshToken) - Returns new access token
      - logout(UUID userId) - Invalidates tokens
      - getUserByIdOrThrow(UUID userId) - Utility method
      - Change password functionality
      - OTP expiry and resend logic with Redis

   B. StudentService:
      - completeProfile(StudentProfileRequest) - Complete student profile
      - getProfile(UUID studentId) - Get profile with stats
      - updateProfile(StudentProfileRequest) - Update profile
      - uploadProfilePicture(MultipartFile) - Upload to S3
      - getCompletedSessionsCount(UUID studentId)
      - getDashboardStats(UUID studentId)

   C. TutorService:
      - registerAsTutor(TutorRegistrationRequest) - Register tutor with PENDING verification
      - updateProfile(TutorProfileRequest) - Update profile
      - getProfile(UUID tutorId) - Get complete profile with reviews
      - uploadIntroVideo(MultipartFile) - Upload to S3
      - addSpecialization(TutorExpertiseRequest)
      - getEarningsDashboard(UUID tutorId, int month, int year)
      - getTutorStats(UUID tutorId)
      - getActiveStudentsList(UUID tutorId)

   D. TutorFilteringService:
      - filterTutorsWithAvailability(FilterCriteria) - Complex filtering logic
        * By expertise, rating, price range, availability
        * Pagination support
        * Sorting (by rating, price, experience, completedSessions)
        * Search functionality (full-text search ready)
      - getAvailableSlotsForTutor(UUID tutorId, LocalDate date)
      - checkIfTutorAvailable(UUID tutorId, LocalDate date, LocalTime startTime)
      - getTutorsByExpertise(String expertise)

   E. AvailabilityService:
      - addAvailabilitySlot(UUID tutorId, AvailabilitySlotRequest)
        * Generate recurring slots for entire month
        * Prevent overlapping slots
        * Validate slot timing
      - updateAvailabilitySlot(UUID slotId, AvailabilitySlotRequest)
      - deleteAvailabilitySlot(UUID slotId)
      - blockSlots(UUID tutorId, BlockedSlotRequest)
      - getAvailableSlots(UUID tutorId, LocalDate date, int maxSlots)
      - generateSlotTimings(LocalTime start, LocalTime end, int duration) - Generate 30/60 min slots
      - checkDoubleBooking(UUID tutorId, LocalDate date, LocalTime startTime, LocalTime endTime)

   F. BookingService:
      - createBooking(CreateBookingRequest) - Create pending booking
        * Validate tutor availability
        * Lock slots in Redis to prevent double-booking (5-min lock)
        * Calculate pricing
        * Apply coupon if valid
        * Return order details for payment
      - confirmBooking(UUID bookingId, PaymentVerificationRequest) - Called after payment verification
      - getBookingDetails(UUID bookingId) - Get full booking info
      - getUpcomingBookings(UUID userId) - For student
      - getCompletedBookings(UUID userId) - For student
      - getTutorBookings(UUID tutorId) - For tutor
      - acceptBooking(UUID bookingId, String notes) - Tutor accepts
      - rejectBooking(UUID bookingId, String reason) - Tutor rejects
      - cancelBooking(UUID bookingId, String reason) - Student cancels
      - autoCompleteSessionIfNoShow(UUID bookingId) - Scheduler task
      - generateMeetingRoom(UUID bookingId) - Create meeting room

   G. SessionService:
      - getSessionForJoining(UUID bookingId) - Check if can join, return WebRTC config
      - startSession(UUID bookingId) - Mark session as active
      - endSession(UUID bookingId, SessionEndRequest)
      - getSessionDetails(UUID bookingId)
      - recordSessionMetrics(UUID sessionId, SessionMetricsRequest)
      - updateConnectionQuality(UUID sessionId, String quality)

   H. PaymentService:
      - initiatePayment(PaymentInitiationRequest) - Create Razorpay order
      - verifyPayment(PaymentVerificationRequest) - Verify Razorpay signature
      - processRefund(UUID paymentId, String reason) - Initiate refund
      - handlePaymentWebhook(PaymentWebhookRequest) - Webhook handler
      - getPaymentHistory(UUID userId, Pageable)
      - validateCoupon(String couponCode, BigDecimal amount)
      - calculateFinalAmount(BigDecimal amount, String couponCode)

   I. ReviewService:
      - submitReview(SubmitReviewRequest) - Create review (only for completed sessions)
      - updateReview(UUID reviewId, SubmitReviewRequest) - Update own review
      - getReviewsForTutor(UUID tutorId, Pageable)
      - getReviewStatistics(UUID tutorId) - Average rating, distribution, aspect ratings
      - flagReviewAsInappropriate(UUID reviewId, String reason)
      - calculateTutorAverageRating(UUID tutorId) - Recalculate and cache

   J. NotificationService:
      - sendNotification(UUID userId, NotificationRequest) - Save and push
      - getNotifications(UUID userId, Pageable)
      - markAsRead(UUID notificationId)
      - markAllAsRead(UUID userId)
      - sendSessionReminder(UUID bookingId) - 15 min before session
      - sendBookingConfirmation(UUID bookingId)
      - sendPaymentNotification(UUID paymentId)
      - sendReviewNotification(UUID reviewId)
      - Integration with Firebase Cloud Messaging for push

   K. SubscriptionService:
      - getAvailableSubscriptions()
      - subscribeToplan(UUID studentId, SubscriptionRequest)
      - getCurrentSubscription(UUID studentId)
      - isSubscriptionActive(UUID studentId)
      - getSessionsRemaining(UUID studentId)
      - useSessionFromSubscription(UUID studentId)
      - autoRenewSubscription(UUID studentSubscriptionId) - Scheduler
      - cancelSubscription(UUID studentSubscriptionId)

   L. FavoriteService:
      - addToFavorites(UUID studentId, UUID tutorId)
      - removeFromFavorites(UUID studentId, UUID tutorId)
      - getFavoriteTutors(UUID studentId, Pageable)
      - isTutorFavorite(UUID studentId, UUID tutorId)
      - getFavoriteTutorsCount(UUID studentId)

   M. CouponService:
      - validateCoupon(String code, BigDecimal amount, UUID studentId)
      - calculateDiscount(String code, BigDecimal amount)
      - incrementCouponUsage(String code)
      - checkCouponValidity(Coupon coupon)
      - checkUserEligibility(Coupon coupon, UUID userId)

   N. FileUploadService:
      - uploadToS3(MultipartFile, String folder) - Returns S3 URL
      - deleteFromS3(String s3Url)
      - generatePresignedUrl(String s3Key, int expiryMinutes)
      - validateFileSize(MultipartFile) - Max 10MB
      - validateFileType(MultipartFile, List<String> allowed)
      - Use AWS S3 SDK

   O. AdminService:
      - verifyTutor(UUID tutorId, String status, String notes)
      - blockUser(UUID userId, String reason)
      - unblockUser(UUID userId)
      - getDashboardStats(LocalDate startDate, LocalDate endDate)
      - getRevenueStats(LocalDate startDate, LocalDate endDate)
      - getFeaturedTutors()
      - featureTutor(UUID tutorId, LocalDate endDate)
      - unfeatureTutor(UUID tutorId)
      - getAdminLogs(Pageable)
      - logAdminAction(UUID adminId, String action, String entity, UUID entityId)

5. CONTROLLERS (Implement all REST endpoints):

   A. AuthController:
      - POST /api/v1/auth/send-otp
      - POST /api/v1/auth/verify-otp
      - POST /api/v1/auth/refresh-token
      - POST /api/v1/auth/logout
      - Add input validation with @Valid
      - Add @RateLimiter annotation (custom)

   B. StudentController:
      - PUT /api/v1/students/profile
      - GET /api/v1/students/profile
      - POST /api/v1/students/profile/upload-picture
      - @PreAuthorize("hasRole('STUDENT')")

   C. TutorController:
      - POST /api/v1/tutors/register
      - GET /api/v1/tutors/profile
      - PUT /api/v1/tutors/profile
      - POST /api/v1/tutors/specializations
      - GET /api/v1/tutors/specializations
      - POST /api/v1/tutors/availability-slots
      - GET /api/v1/tutors/availability-slots
      - PUT /api/v1/tutors/availability-slots/{id}
      - DELETE /api/v1/tutors/availability-slots/{id}
      - POST /api/v1/tutors/block-slots
      - GET /api/v1/tutors/earnings
      - @PreAuthorize("hasRole('TUTOR')")

   D. TutorDiscoveryController:
      - GET /api/v1/tutors (with filtering, pagination, sorting)
      - GET /api/v1/tutors/search (full-text search)
      - GET /api/v1/tutors/{tutorId}
      - GET /api/v1/tutors/{tutorId}/available-slots
      - GET /api/v1/tutors/{tutorId}/reviews
      - Add @CacheableUser annotation for tutor list

   E. BookingController:
      - POST /api/v1/bookings
      - GET /api/v1/bookings/{id}
      - GET /api/v1/bookings (with type filter: upcoming/past)
      - POST /api/v1/bookings/{id}/cancel
      - GET /api/v1/tutors/bookings (tutor view)
      - POST /api/v1/bookings/{id}/accept (tutor)
      - POST /api/v1/bookings/{id}/reject (tutor)
      - @PreAuthorize for appropriate roles

   F. SessionController:
      - GET /api/v1/sessions/{bookingId}/join
      - POST /api/v1/sessions/{bookingId}/start
      - POST /api/v1/sessions/{bookingId}/complete
      - GET /api/v1/sessions/{bookingId}
      - Security: Allow only booking participants

   G. PaymentController:
      - POST /api/v1/payments/initiate
      - POST /api/v1/payments/verify
      - POST /api/v1/payments/{id}/refund
      - GET /api/v1/payments
      - POST /api/v1/webhooks/razorpay (webhook endpoint)
      - Webhook validation with Razorpay signature

   H. ReviewController:
      - POST /api/v1/reviews
      - PUT /api/v1/reviews/{id}
      - GET /api/v1/tutors/{tutorId}/reviews
      - GET /api/v1/reviews/{id}
      - Only allow review for completed sessions

   I. NotificationController:
      - GET /api/v1/notifications
      - PUT /api/v1/notifications/{id}/read
      - PUT /api/v1/notifications/read-all
      - DELETE /api/v1/notifications/{id}

   J. SubscriptionController:
      - GET /api/v1/subscriptions
      - POST /api/v1/students/subscriptions
      - GET /api/v1/students/subscriptions/current
      - PUT /api/v1/students/subscriptions/{id}/cancel

   K. FavoriteController:
      - POST /api/v1/favorites
      - GET /api/v1/favorites
      - DELETE /api/v1/favorites/{id}

   L. CouponController:
      - POST /api/v1/coupons/validate

   M. HomeController:
      - GET /api/v1/home
      - GET /api/v1/offers

   N. AdminController:
      - POST /api/v1/admin/tutors/{id}/verify
      - POST /api/v1/admin/users/{id}/block
      - POST /api/v1/admin/featured-tutors
      - GET /api/v1/admin/dashboard
      - All protected with @PreAuthorize("hasRole('ADMIN')")

6. CONFIGURATIONS:

   A. SecurityConfig:
      - JWT authentication filter
      - CORS configuration (React Native mobile origin)
      - CSRF protection
      - Password encoder (BCrypt)
      - Authentication manager
      - Role-based authorization

   B. JwtConfig/JwtTokenProvider:
      - Generate JWT access token (30 min expiry)
      - Generate JWT refresh token (7 days expiry)
      - Validate JWT signature
      - Extract claims from token
      - Use HS256 algorithm

   C. RedisConfig:
      - Connection factory with pooling
      - Template configuration
      - Serialization settings
      - 20 max connections, 10 idle
      - Configure expiry defaults

   D. WebSocketConfig (Socket.IO):
      - Enable Socket.IO messaging
      - Configure namespace: /socket.io
      - Event handlers for:
        * user_joined, user_left
        * offer, answer, ice_candidate (WebRTC signaling)
        * send_message, receive_message (chat)
        * session_started, session_ended
        * connection quality updates
      - Broadcast events to rooms

   E. S3Config:
      - AWS credentials setup
      - S3 client bean
      - Bucket configuration
      - Region: ap-south-1 (India)

   F. RazorpayConfig:
      - Razorpay API key and secret setup
      - Create RazorpayClient bean
      - Webhook secret for signature verification

   G. CacheConfig:
      - Cache manager setup
      - Cache TTL configurations
      - Cache eviction policies
      - Cache key strategies

   H. AsyncConfig:
      - Async executor for background tasks
      - Thread pool: coreSize=5, maxSize=10
      - For sending notifications, emails, etc.

   I. JpaAuditingConfig:
      - Enable @CreatedDate, @LastModifiedDate
      - Custom AuditAware for @CreatedBy, @LastModifiedBy

7. EXCEPTION HANDLING:

   Create custom exceptions:
   - ApiException (base)
   - ResourceNotFoundException
   - UnauthorizedException
   - ValidationException
   - PaymentException
   - DuplicateResourceException
   - BusinessLogicException

   Create GlobalExceptionHandler with @ControllerAdvice:
   - Handle all exceptions
   - Return ApiResponse with error code, message, timestamp
   - Log all exceptions
   - Different HTTP status codes based on exception type

8. SECURITY FEATURES:

   A. Input Validation:
      - @NotNull, @NotBlank, @Size, @Email annotations
      - Custom validators
      - Regex validation for phone numbers
      - Date validation

   B. Rate Limiting:
      - Implement @RateLimiter custom annotation
      - Use Redis for tracking requests
      - 100 requests/minute for general endpoints
      - 5 OTP requests/hour per phone number
      - Return 429 Too Many Requests

   C. HTTPS & Security Headers:
      - X-Content-Type-Options: nosniff
      - X-Frame-Options: DENY
      - X-XSS-Protection: 1; mode=block
      - Strict-Transport-Security
      - Content-Security-Policy

   D. Logging & Monitoring:
      - Use SLF4J with Logback
      - Log all API requests (but not sensitive data)
      - Log all errors
      - Structured logging with JSON format
      - Implement AdminLog entity for audit trail

9. TESTING:

   Create unit tests (use JUnit 5 + Mockito):
   - AuthServiceTest
   - BookingServiceTest
   - PaymentServiceTest
   - TutorFilteringServiceTest
   - ReviewServiceTest

   Create integration tests:
   - AuthControllerTest
   - BookingControllerTest
   - PaymentWebhookTest

   Create test utilities:
   - TestDataBuilder
   - MockS3Setup
   - MockRazorpaySetup

10. ADDITIONAL FILES:

    A. Docker Files:
       - Dockerfile for application
       - docker-compose.yml with postgres, redis, backend

    B. Configuration Files:
       - application.yml (base)
       - application-dev.yml
       - application-prod.yml
       - application-test.yml

    C. Database Migration Scripts (Flyway/Liquibase):
       - V1__initial_schema.sql (all tables)
       - V2__add_indexes.sql
       - V3__add_audit_columns.sql

    D. Documentation:
       - README.md
       - API_DOCUMENTATION.md
       - DEPLOYMENT_GUIDE.md
       - DEVELOPER_SETUP.md

    E. pom.xml:
       - All required dependencies
       - Spring Boot 3.x starters
       - Spring Data JPA, Security, WebSocket
       - PostgreSQL driver
       - Redis (Lettuce)
       - AWS SDK
       - JWT (jjwt)
       - Razorpay SDK
       - Lombok, MapStruct
       - Test dependencies

IMPORTANT IMPLEMENTATION NOTES:
==============================

1. TRANSACTION MANAGEMENT:
   - Use @Transactional on service methods
   - Implement transaction isolation levels where needed
   - Handle transaction rollback on payment failures

2. CACHING STRATEGY:
   - Cache tutor profiles (1 hour)
   - Cache featured tutors list (30 minutes)
   - Cache session details (15 minutes)
   - Cache user notifications (5 minutes)
   - Use Redis for all caching

3. ASYNC & SCHEDULED TASKS:
   - @Scheduled for:
     * Sending session reminders (15 min before)
     * Auto-completing no-show sessions
     * Expiring pending bookings (1 hour after creation if unpaid)
     * Renewing subscriptions
     * Calculating payouts
   - Use @Async for long-running operations

4. VALIDATION:
   - Validate all inputs
   - Business logic validation (e.g., can't book in past)
   - Database constraints validation
   - Custom validators for complex rules

5. ERROR HANDLING:
   - Return proper HTTP status codes
   - Include error details in response
   - Log all errors with context
   - User-friendly error messages

6. PAGINATION:
   - Use Spring Data Pageable interface
   - Default page size: 20
   - Max page size: 100
   - Include totalElements, totalPages in response

7. SOFT DELETE:
   - Implement soft delete for users, bookings
   - Create @SQLDelete and @Where JPA annotations
   - Filter deleted records in queries

8. TIMESTAMPS:
   - Use LocalDateTime for all timestamps
   - Store in UTC in database
   - Convert to user's timezone in response
   - Add @CreatedDate and @LastModifiedDate

9. IDEMPOTENCY:
   - Implement idempotent keys for payments
   - Store idempotency keys in cache
   - Return same response for duplicate requests

10. AUDIT TRAIL:
    - Log all admin actions
    - Log tutor verification changes
    - Log user blocks/unblocks
    - Store old and new values

GENERATE CODE WITH:
===================
1. Full package structure with all classes
2. All entity classes with relationships
3. All repository interfaces
4. All DTO classes with builders
5. All service classes with complete business logic
6. All controller classes with endpoints
7. All configuration classes
8. Exception handling setup
9. Security configuration
10. Redis configuration
11. WebSocket configuration
12. Database migration scripts
13. Docker files
14. pom.xml with all dependencies
15. Application properties files
16. Basic unit tests
17. README with setup instructions

OUTPUT REQUIREMENTS:
===================
- Generate production-quality code
- Use Java 17+ features
- Follow Spring Boot best practices
- Add comprehensive Javadoc comments
- Add inline comments for complex logic
- Use meaningful variable names
- Follow SOLID principles
- Implement proper error handling
- Include all necessary imports
- Generate complete, runnable code
- No placeholder comments like "TODO"
- Include sample test data SQL file

START GENERATING NOW!
```

---

## Additional Prompts for Specific Features

### Prompt 2: For Tutor Filtering Algorithm

```
Create a sophisticated TutorFilteringService for EnglishYaari that implements advanced filtering 
with the following requirements:

FILTERING CRITERIA:
- Expertise (multi-select)
- Hourly rate (min-max range)
- Average rating (min-max)
- Availability on specific date
- Languages spoken
- Years of experience (min-max)
- Verified status only
- Is featured (boolean)
- Search text (full-text on name, bio)

SORTING OPTIONS:
- Relevance (default based on search)
- Rating (highest first)
- Price (lowest first)
- Experience (most first)
- Completed sessions (most first)
- Newest tutors
- Popularity

PERFORMANCE REQUIREMENTS:
- Response time < 500ms for 10K+ tutors
- Support pagination (default 20, max 100)
- Cache results for 1 hour
- Use database indexes effectively
- Consider using Elasticsearch for full-text search (optional)

RETURN FORMAT:
```json
{
  "tutors": [...TutorListItem...],
  "pagination": {...},
  "appliedFilters": {...},
  "availableFilters": {
    "expertise": [...],
    "priceRange": {...},
    "ratingRange": {...}
  }
}
```

Implement with:
- Spring Data JPA Specification for dynamic queries
- Redis caching
- Database query optimization
- Proper indexing strategy
```

### Prompt 3: For Payment Integration

```
Implement complete Razorpay payment integration for EnglishYaari with:

FEATURES:
1. Payment Initiation:
   - Create Razorpay order
   - Return order details for frontend
   - Store order in database

2. Payment Verification:
   - Verify Razorpay signature
   - Check amount matches
   - Check order exists
   - Update payment status
   - Update booking status

3. Refund Handling:
   - Initiate full/partial refund
   - Track refund status
   - Handle refund failures
   - Store refund transaction

4. Webhook Handler:
   - Verify webhook signature
   - Handle payment.authorized
   - Handle payment.failed
   - Handle payment.captured
   - Handle refund.created
   - Retry mechanism for failed webhooks

5. Error Handling:
   - Network failures
   - Invalid signatures
   - Amount mismatches
   - Duplicate payments
   - Timeout handling

IDEMPOTENCY:
- Use idempotency keys
- Cache results
- Handle duplicate requests

SECURITY:
- Store Razorpay API key in environment variables
- Validate all signatures
- Don't log sensitive payment data
- Use HTTPS for all API calls
- Rate limit webhook endpoints
```

### Prompt 4: For WebSocket/Real-time System

```
Create a comprehensive WebSocket system for EnglishYaari using Socket.IO with:

1. SESSION MANAGEMENT:
   - User connection handling
   - Room creation for video sessions
   - User authentication via JWT
   - Graceful disconnect handling
   - Reconnection support with 30-second window

2. WebRTC SIGNALING:
   - Offer/Answer exchange
   - ICE candidate gathering
   - Connection negotiation
   - Error handling for failed connections

3. EVENTS:
   - user_joined: { roomId, userId, userName }
   - user_left: { roomId, userId, reason }
   - offer: { to, sdp }
   - answer: { to, sdp }
   - ice_candidate: { to, candidate }
   - send_message: { message, timestamp }
   - receive_message: { message, timestamp }
   - session_started: { sessionId }
   - session_ended: { sessionId, duration }

4. NOTIFICATIONS:
   - Real-time booking confirmation
   - Session reminders
   - Payment notifications
   - Review notifications
   - Real-time user presence

5. PERFORMANCE:
   - Use Redis pub/sub for scaling to multiple instances
   - Connection pooling
   - Message queuing for notifications
   - Rate limiting per user

6. MONITORING:
   - Track active connections
   - Monitor message throughput
   - Log all events
   - Monitor WebSocket health
```

### Prompt 5: For Admin Dashboard APIs

```
Create comprehensive Admin Dashboard APIs for EnglishYaari with:

1. DASHBOARD STATISTICS (date range configurable):
   - Total users (students + tutors)
   - New users this month
   - Active users today/this month
   - Total sessions (completed/cancelled)
   - Total revenue
   - Platform earnings vs tutor commission
   - Monthly revenue trend

2. TUTOR MANAGEMENT:
   - Get all tutors with verification status
   - Verify/reject tutor
   - Feature/unfeature tutor
   - Block/unblock tutor
   - View tutor analytics
   - View tutor reviews
   - View tutor earnings

3. USER MANAGEMENT:
   - Get all users with filters
   - Block/unblock user
   - View user activity
   - View user bookings
   - Handle user disputes

4. FINANCIAL ANALYTICS:
   - Revenue by tutor
   - Commission breakdown
   - Payout status
   - Refund statistics
   - Coupon usage

5. SESSION ANALYTICS:
   - Sessions by date
   - Completion rate
   - Average session duration
   - Most popular expertise
   - Peak hours analysis

6. REPORTS:
   - Export to CSV/PDF
   - Date range filtering
   - Custom report builder
   - Scheduled report generation

7. AUDIT LOGS:
   - All admin actions
   - User block/unblock logs
   - Tutor verification logs
   - Payment modifications
```

---

## How to Use These Prompts

### Method 1: GitHub Copilot in VS Code
1. Open GitHub Copilot in VS Code
2. Open a new file (e.g., PROMPT.md)
3. Paste the main prompt above
4. Use Copilot to generate code
5. For each section, create a new file and copy the relevant prompt

### Method 2: OpenAI API / Claude API
```bash
# Use the prompt with OpenAI GPT-4
curl https://api.openai.com/v1/chat/completions \
  -H "Authorization: Bearer YOUR_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "model": "gpt-4",
    "messages": [
      {
        "role": "user",
        "content": "[PASTE THE PROMPT HERE]"
      }
    ]
  }'
```

### Method 3: JetBrains IDEs with AI Assistant
1. Open your IDE (IntelliJ IDEA, WebStorm, etc.)
2. Use AI Assistant feature
3. Paste the prompt
4. Generate code

### Method 4: Command Line with CLI Tools
```bash
# Using GitHub Copilot CLI
gh copilot suggest "Create a Spring Boot entity for..."
```

---

## Project Setup Instructions

### 1. Create Maven Project
```bash
mvn archetype:generate \
  -DgroupId=com.englishyaari \
  -DartifactId=englishyaari-backend \
  -DarchetypeArtifactId=maven-archetype-quickstart \
  -DinteractiveMode=false

cd englishyaari-backend
```

### 2. Create Folder Structure
```bash
mkdir -p src/main/java/com/englishyaari/{config,controller,service,repository,entity,dto,security,exception,util,websocket,scheduler,listener,filter}
mkdir -p src/main/resources/db/migration
mkdir -p src/test/java/com/englishyaari
```

### 3. Use Copilot to Generate Files
Follow the prompt for each folder/component:
- Start with entities
- Then repositories
- Then DTOs
- Then services
- Then controllers
- Then configurations
- Finally, tests

### 4. Copy Database Schema
Use the schema from the architecture document to create migration files

### 5. Setup Docker
Use the docker-compose.yml from the architecture document

### 6. Run Application
```bash
mvn clean install
docker-compose up
mvn spring-boot:run
```

---

## Validation Checklist After Generation

- [ ] All 19+ entities created with proper relationships
- [ ] All repositories with custom query methods
- [ ] All DTOs with validation annotations
- [ ] All 14+ service classes with complete business logic
- [ ] All controllers with proper endpoints
- [ ] Security configuration with JWT
- [ ] Redis configuration
- [ ] WebSocket configuration
- [ ] Exception handling setup
- [ ] Database migration scripts
- [ ] Docker configuration
- [ ] pom.xml with all dependencies
- [ ] Basic unit tests
- [ ] Application properties files
- [ ] README with setup instructions
- [ ] API documentation

---

**Prompt Version**: 1.0  
**Last Updated**: May 23, 2024  
**Status**: Ready for Use with GitHub Copilot

Use this prompt as-is or modify based on your specific requirements.

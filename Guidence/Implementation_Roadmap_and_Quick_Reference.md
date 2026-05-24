# EnglishYaari Backend - Quick Reference Guide & Implementation Roadmap

## Quick Reference: Key Endpoints by Feature

### Authentication
```
POST /api/v1/auth/send-otp
POST /api/v1/auth/verify-otp
POST /api/v1/auth/refresh-token
POST /api/v1/auth/logout
```

### Student Operations
```
PUT /api/v1/students/profile
GET /api/v1/students/profile
POST /api/v1/students/profile/upload-picture
```

### Tutor Operations
```
POST /api/v1/tutors/register
GET /api/v1/tutors/profile
PUT /api/v1/tutors/profile
POST /api/v1/tutors/specializations
GET /api/v1/tutors/specializations
POST /api/v1/tutors/availability-slots
GET /api/v1/tutors/availability-slots
PUT /api/v1/tutors/availability-slots/{id}
DELETE /api/v1/tutors/availability-slots/{id}
POST /api/v1/tutors/block-slots
GET /api/v1/tutors/earnings
```

### Tutor Discovery & Browsing
```
GET /api/v1/tutors (filtering, pagination, sorting)
GET /api/v1/tutors/search (full-text search)
GET /api/v1/tutors/{tutorId}
GET /api/v1/tutors/{tutorId}/available-slots
GET /api/v1/tutors/{tutorId}/reviews
```

### Bookings
```
POST /api/v1/bookings (create booking)
GET /api/v1/bookings/{id} (get details)
GET /api/v1/bookings (student's bookings - upcoming/past)
POST /api/v1/bookings/{id}/cancel
GET /api/v1/tutors/bookings (tutor's bookings)
POST /api/v1/bookings/{id}/accept (tutor accepts)
POST /api/v1/bookings/{id}/reject (tutor rejects)
```

### Sessions & Video Calls
```
GET /api/v1/sessions/{bookingId}/join (get meeting link)
POST /api/v1/sessions/{bookingId}/start
POST /api/v1/sessions/{bookingId}/complete
GET /api/v1/sessions/{bookingId} (get details)
```

### Payments
```
POST /api/v1/payments/initiate
POST /api/v1/payments/verify
POST /api/v1/payments/{id}/refund
GET /api/v1/payments
POST /api/v1/webhooks/razorpay (webhook)
POST /api/v1/coupons/validate
```

### Reviews & Ratings
```
POST /api/v1/reviews
PUT /api/v1/reviews/{id}
GET /api/v1/tutors/{tutorId}/reviews
GET /api/v1/reviews/{id}
```

### Notifications
```
GET /api/v1/notifications
PUT /api/v1/notifications/{id}/read
PUT /api/v1/notifications/read-all
DELETE /api/v1/notifications/{id}
```

### Subscriptions
```
GET /api/v1/subscriptions
POST /api/v1/students/subscriptions
GET /api/v1/students/subscriptions/current
PUT /api/v1/students/subscriptions/{id}/cancel
```

### Favorites
```
POST /api/v1/favorites
GET /api/v1/favorites
DELETE /api/v1/favorites/{id}
```

### Home & Content
```
GET /api/v1/home
GET /api/v1/offers
```

### Admin Operations
```
POST /api/v1/admin/tutors/{id}/verify
POST /api/v1/admin/users/{id}/block
POST /api/v1/admin/featured-tutors
GET /api/v1/admin/dashboard
```

---

## Response Format Standard

All API responses follow this format:

### Success Response
```json
{
  "status": "success",
  "message": "Optional success message",
  "data": { /* actual response data */ },
  "timestamp": "2024-05-23T10:30:00Z"
}
```

### Paginated Response
```json
{
  "status": "success",
  "data": [ /* array of items */ ],
  "pagination": {
    "totalItems": 100,
    "totalPages": 5,
    "currentPage": 1,
    "pageSize": 20,
    "hasNextPage": true,
    "hasPreviousPage": false
  }
}
```

### Error Response
```json
{
  "status": "error",
  "message": "User-friendly error message",
  "errorCode": "ERROR_CODE_CONSTANT",
  "details": "Technical details if available",
  "timestamp": "2024-05-23T10:30:00Z"
}
```

---

## Database Schema Quick Reference

### User Table
| Column | Type | Notes |
|--------|------|-------|
| id | UUID | PK |
| phone_number | VARCHAR | Unique, required |
| email | VARCHAR | Unique, optional |
| full_name | VARCHAR | Required |
| role | ENUM | STUDENT, TUTOR, ADMIN |
| is_verified | BOOLEAN | Email/phone verified |
| is_blocked | BOOLEAN | User blocked by admin |
| created_at | TIMESTAMP | UTC |
| updated_at | TIMESTAMP | UTC |

### Key Tables
- **users** - All users
- **student_profiles** - Student-specific data
- **tutor_profiles** - Tutor-specific data
- **tutor_availability_slots** - Available time slots
- **blocked_slots** - Blocked dates/times
- **bookings** - Session bookings
- **payments** - Payment records
- **sessions** - Session details
- **reviews** - Student reviews
- **subscriptions** - Subscription plans
- **student_subscriptions** - Active subscriptions
- **notifications** - User notifications
- **favorites** - Favorite tutors
- **coupons** - Discount coupons
- **offers** - Marketing offers

---

## Step-by-Step Implementation Roadmap

### WEEK 1-2: Foundation & Authentication

#### Day 1-2: Project Setup
- [ ] Create Maven project structure
- [ ] Setup pom.xml with dependencies
- [ ] Create folders and package structure
- [ ] Setup .gitignore and README

#### Day 3-4: Database & Entities
- [ ] Create User entity
- [ ] Create StudentProfile entity
- [ ] Create TutorProfile entity
- [ ] Create migration files
- [ ] Setup PostgreSQL connection
- [ ] Test database connectivity

#### Day 5: Authentication Entities & DTOs
- [ ] Create authentication DTOs (Request/Response)
- [ ] Create UserRepository
- [ ] Create StudentProfileRepository
- [ ] Create TutorProfileRepository

#### Day 6: Security Configuration
- [ ] Setup JWT configuration
- [ ] Create JwtTokenProvider
- [ ] Create SecurityConfig
- [ ] Create JwtAuthenticationFilter
- [ ] Create custom exception classes

#### Day 7: Authentication Service & Controller
- [ ] Create AuthService
- [ ] Create AuthController
- [ ] Implement send OTP
- [ ] Implement verify OTP
- [ ] Implement JWT token generation
- [ ] Test authentication flow

---

### WEEK 3-4: Tutor Management

#### Day 8-9: Tutor Setup Entities & Repositories
- [ ] Create TutorAvailabilitySlot entity
- [ ] Create BlockedSlot entity
- [ ] Create TutorExpertise entity
- [ ] Create FeaturedTutor entity
- [ ] Create relevant repositories
- [ ] Add database migrations

#### Day 10-11: Tutor Service
- [ ] Create TutorService
- [ ] Implement tutor registration
- [ ] Implement profile update
- [ ] Implement profile retrieval
- [ ] Create TutorProfileRequest/Response DTOs
- [ ] Test tutor operations

#### Day 12-13: Availability & Slots
- [ ] Create AvailabilityService
- [ ] Implement slot creation
- [ ] Implement slot update/delete
- [ ] Implement slot retrieval
- [ ] Implement block slots
- [ ] Add Redis caching for slots
- [ ] Test availability operations

#### Day 14: Tutor Discovery
- [ ] Create TutorFilteringService
- [ ] Implement filtering by expertise
- [ ] Implement filtering by rating/price
- [ ] Implement pagination & sorting
- [ ] Create TutorListItemResponse DTO
- [ ] Add caching
- [ ] Test filtering

---

### WEEK 5-6: Booking System

#### Day 15-16: Booking Entities & Setup
- [ ] Create Booking entity
- [ ] Create Session entity
- [ ] Create BookingRepository
- [ ] Create SessionRepository
- [ ] Add database migrations
- [ ] Create booking DTOs

#### Day 17-18: Booking Service - Part 1
- [ ] Create BookingService
- [ ] Implement booking creation
- [ ] Implement double-booking prevention
- [ ] Implement booking confirmation
- [ ] Implement booking cancellation
- [ ] Add Redis locking mechanism

#### Day 19-20: Booking Service - Part 2 & Controller
- [ ] Implement booking retrieval
- [ ] Implement tutor booking list
- [ ] Create BookingController
- [ ] Create all booking endpoints
- [ ] Test booking flow
- [ ] Test slot availability

#### Day 21: Session Management
- [ ] Create SessionService
- [ ] Implement session start
- [ ] Implement session end
- [ ] Implement session details retrieval
- [ ] Create WebRTC signaling setup
- [ ] Test session operations

---

### WEEK 7-8: Payment Integration

#### Day 22-23: Payment Entities & Razorpay Setup
- [ ] Create Payment entity
- [ ] Create PaymentRepository
- [ ] Setup Razorpay configuration
- [ ] Create payment DTOs
- [ ] Add database migrations

#### Day 24-25: Payment Service - Part 1
- [ ] Create PaymentService
- [ ] Implement payment initiation (create Razorpay order)
- [ ] Implement payment verification
- [ ] Implement signature verification
- [ ] Implement refund initiation
- [ ] Test payment flow

#### Day 26-27: Payment Service - Part 2 & Controller
- [ ] Implement webhook handler
- [ ] Implement idempotency
- [ ] Create PaymentController
- [ ] Create all payment endpoints
- [ ] Test webhook signature verification
- [ ] Test payment scenarios

#### Day 28: Coupon System
- [ ] Create Coupon entity
- [ ] Create CouponService
- [ ] Implement coupon validation
- [ ] Implement discount calculation
- [ ] Test coupon system

---

### WEEK 9-10: Reviews & Notifications

#### Day 29-30: Reviews
- [ ] Create Review entity
- [ ] Create ReviewRepository
- [ ] Create ReviewService
- [ ] Implement review submission
- [ ] Implement review retrieval
- [ ] Implement rating statistics
- [ ] Create ReviewController
- [ ] Test review system

#### Day 31-32: Notifications - Part 1
- [ ] Create Notification entity
- [ ] Create NotificationRepository
- [ ] Create NotificationService
- [ ] Setup Firebase Cloud Messaging
- [ ] Implement notification storage
- [ ] Test notification storage

#### Day 33-34: Notifications - Part 2 & WebSocket
- [ ] Implement notification retrieval
- [ ] Setup WebSocket (Socket.IO)
- [ ] Implement real-time notifications
- [ ] Implement scheduled notifications (session reminders)
- [ ] Create NotificationController
- [ ] Test WebSocket connections

#### Day 35: Content & Home APIs
- [ ] Create HomeController
- [ ] Implement home page data
- [ ] Implement offers listing
- [ ] Create Offer entity if needed

---

### WEEK 11-12: Subscriptions & Advanced Features

#### Day 36-37: Subscriptions
- [ ] Create Subscription entity
- [ ] Create StudentSubscription entity
- [ ] Create SubscriptionService
- [ ] Implement subscription listing
- [ ] Implement subscription purchase
- [ ] Implement subscription validation
- [ ] Create SubscriptionController
- [ ] Test subscription flow

#### Day 38: Favorites
- [ ] Create Favorite entity
- [ ] Create FavoriteService
- [ ] Implement add to favorites
- [ ] Implement remove from favorites
- [ ] Create FavoriteController
- [ ] Test favorites

#### Day 39-40: File Upload & S3
- [ ] Create FileUploadService
- [ ] Setup AWS S3 configuration
- [ ] Implement profile picture upload
- [ ] Implement video upload
- [ ] Test file uploads

#### Day 41-42: Student Service
- [ ] Create StudentService
- [ ] Implement profile completion
- [ ] Implement profile update
- [ ] Implement dashboard stats
- [ ] Create StudentController

---

### WEEK 13-14: Admin & Advanced Features

#### Day 43-44: Admin Service & Controller
- [ ] Create AdminService
- [ ] Implement tutor verification
- [ ] Implement user blocking
- [ ] Implement featured tutors management
- [ ] Create AdminController
- [ ] Test admin operations

#### Day 45-46: Analytics & Reporting
- [ ] Implement dashboard statistics
- [ ] Implement revenue calculations
- [ ] Implement session analytics
- [ ] Implement admin logs
- [ ] Create AdminLog entity

#### Day 47-48: Scheduled Tasks & Cleanup
- [ ] Create NotificationScheduler
- [ ] Implement session reminders (15 min before)
- [ ] Implement auto-complete for no-shows
- [ ] Implement subscription auto-renewal
- [ ] Implement pending booking expiry

#### Day 49-50: Error Handling & Validation
- [ ] Create GlobalExceptionHandler
- [ ] Create custom exceptions
- [ ] Implement request validation
- [ ] Implement proper error responses
- [ ] Test error scenarios

---

### WEEK 15: Testing & Quality

#### Day 51-52: Unit Tests
- [ ] Create AuthServiceTest
- [ ] Create BookingServiceTest
- [ ] Create PaymentServiceTest
- [ ] Create TutorFilteringServiceTest
- [ ] Achieve 70% code coverage

#### Day 53-54: Integration Tests
- [ ] Create AuthControllerTest
- [ ] Create BookingControllerTest
- [ ] Create PaymentWebhookTest
- [ ] Create TutorDiscoveryTest
- [ ] Test end-to-end flows

#### Day 55: Documentation
- [ ] Create comprehensive README
- [ ] Create DEPLOYMENT_GUIDE
- [ ] Create DEVELOPER_SETUP
- [ ] Create API_DOCUMENTATION
- [ ] Add Javadoc comments

---

### WEEK 16: Deployment & Final Testing

#### Day 56-57: Docker & Deployment
- [ ] Create Dockerfile
- [ ] Create docker-compose.yml
- [ ] Test Docker build
- [ ] Setup CI/CD pipeline (GitHub Actions)
- [ ] Test automated builds

#### Day 58-59: Performance Testing & Optimization
- [ ] Load testing
- [ ] Database query optimization
- [ ] Redis optimization
- [ ] API response time analysis
- [ ] Caching strategy validation

#### Day 60: Production Readiness
- [ ] Security audit
- [ ] API rate limiting validation
- [ ] Logging setup
- [ ] Monitoring setup
- [ ] Final deployment

---

## Key Development Tips

### 1. Use Transactional Management
```java
@Service
public class BookingService {
    @Transactional
    public Booking createBooking(CreateBookingRequest request) {
        // DB operations here are atomic
    }
}
```

### 2. Implement Proper Caching
```java
@Cacheable(value = "tutorProfiles", key = "#tutorId", 
           unless = "#result == null")
public TutorProfile getTutorProfile(UUID tutorId) {
    return tutorRepository.findById(tutorId).orElse(null);
}
```

### 3. Use Repository Query Methods
```java
@Repository
public interface BookingRepository extends JpaRepository<Booking, UUID> {
    @Query("SELECT b FROM Booking b WHERE b.studentId = :studentId " +
           "AND b.sessionDate >= CAST(:date AS date) " +
           "ORDER BY b.sessionDate ASC")
    List<Booking> findUpcomingBookings(@Param("studentId") UUID studentId,
                                       @Param("date") LocalDate date);
}
```

### 4. Implement Proper Exception Handling
```java
@ControllerAdvice
public class GlobalExceptionHandler {
    @ExceptionHandler(ResourceNotFoundException.class)
    public ResponseEntity<?> handleNotFound(ResourceNotFoundException ex) {
        return ResponseEntity.status(404)
            .body(new ErrorResponse("error", ex.getMessage(), "NOT_FOUND"));
    }
}
```

### 5. Use DTOs for Request/Response
```java
@Data
@Builder
public class CreateBookingRequest {
    @NotNull(message = "Tutor ID is required")
    private UUID tutorId;
    
    @NotNull(message = "Date is required")
    private LocalDate sessionDate;
    
    @NotNull(message = "Time is required")
    private LocalTime sessionStartTime;
}
```

### 6. Add Pagination
```java
@GetMapping
public ResponseEntity<?> getBookings(
    @RequestParam(defaultValue = "0") int page,
    @RequestParam(defaultValue = "20") int size) {
    Pageable pageable = PageRequest.of(page, size);
    Page<Booking> bookings = bookingRepository.findAll(pageable);
    return ResponseEntity.ok(bookings);
}
```

### 7. Implement Security
```java
@PostMapping
@PreAuthorize("hasRole('STUDENT')")
public ResponseEntity<?> createBooking(@Valid @RequestBody CreateBookingRequest request) {
    // Only students can access this
}
```

### 8. Use Async for Long Operations
```java
@Service
public class NotificationService {
    @Async
    public void sendEmailNotification(String email, String message) {
        // This runs in a separate thread
    }
}
```

---

## Testing Checklist

### Unit Tests
- [ ] AuthService - OTP generation, verification
- [ ] BookingService - Booking creation, cancellation
- [ ] PaymentService - Amount calculation, verification
- [ ] TutorFilteringService - Filter combinations
- [ ] ReviewService - Rating calculations
- [ ] CouponService - Discount calculations

### Integration Tests
- [ ] Complete authentication flow
- [ ] Complete booking flow (create → payment → session → review)
- [ ] Complete payment flow (initiate → verify → webhook)
- [ ] Tutor registration → verification → session
- [ ] Subscription flow

### API Tests
- [ ] All endpoints return correct status codes
- [ ] All endpoints validate input
- [ ] All endpoints require authentication (where needed)
- [ ] All endpoints require authorization (where needed)
- [ ] All error responses have proper format

### Performance Tests
- [ ] API response time < 200ms (non-I/O)
- [ ] Database queries use indexes
- [ ] Caching works correctly
- [ ] Rate limiting works
- [ ] Load test with 1000+ concurrent users

---

## Debugging Tips

### 1. Enable SQL Logging
```yaml
spring:
  jpa:
    show-sql: true
    properties:
      hibernate:
        format_sql: true
        use_sql_comments: true
```

### 2. Enable Debug Logging
```yaml
logging:
  level:
    com.englishyaari: DEBUG
    org.springframework.security: DEBUG
```

### 3. Use Postman for API Testing
- Create Postman collection with all endpoints
- Use environment variables for dynamic values
- Create test scripts for validation
- Create runner for batch testing

### 4. Monitor Redis
```bash
# Open Redis CLI
redis-cli

# Monitor all commands
MONITOR

# Check keys
KEYS *

# Check memory usage
INFO memory
```

### 5. Monitor Database
```bash
# Connect to PostgreSQL
psql -U ey_user -d englishyaari

# View active connections
SELECT * FROM pg_stat_activity;

# Check slow queries
SELECT query, calls, mean_time FROM pg_stat_statements 
ORDER BY mean_time DESC LIMIT 10;
```

---

## Common Issues & Solutions

### Issue 1: "No qualifying bean of type 'JwtTokenProvider'"
**Solution**: Add @EnableConfigurationProperties to your config class

### Issue 2: "Connection refused for PostgreSQL"
**Solution**: Ensure PostgreSQL is running and docker-compose is up

### Issue 3: "Redis connection timeout"
**Solution**: Check Redis service, increase timeout in application.yml

### Issue 4: "JWT token invalid or expired"
**Solution**: Check token expiry time, refresh token if needed

### Issue 5: "Razorpay signature verification failed"
**Solution**: Verify API secret is correct, check webhook signature calculation

### Issue 6: "Booking already exists for this slot"
**Solution**: Clear Redis lock manually: `DEL booking_lock:{tutorId}:{date}:{time}`

### Issue 7: "Socket connection refused"
**Solution**: Ensure WebSocket is enabled, check CORS configuration

### Issue 8: "S3 file upload fails"
**Solution**: Check AWS credentials, verify S3 bucket exists, check IAM permissions

---

## Production Deployment Checklist

### Pre-Deployment
- [ ] Code review completed
- [ ] All tests passing (70%+ coverage)
- [ ] Security audit completed
- [ ] Performance testing done
- [ ] Database migrations tested
- [ ] Docker image built and tested

### Deployment
- [ ] Environment variables set
- [ ] Database migrated
- [ ] Redis cluster setup
- [ ] Load balancer configured
- [ ] SSL certificates installed
- [ ] Monitoring setup (logs, metrics)
- [ ] Backup strategy in place

### Post-Deployment
- [ ] Smoke tests passing
- [ ] API response time acceptable
- [ ] Error rate < 1%
- [ ] Database connections stable
- [ ] Redis cache hit ratio > 70%
- [ ] Alerts configured
- [ ] Documentation updated

---

**Roadmap Version**: 1.0  
**Estimated Duration**: 16 weeks (4 months)  
**Team Size**: 2-3 developers  
**Status**: Ready for Implementation

This roadmap provides a realistic timeline. Adjust based on your team's experience and capacity.

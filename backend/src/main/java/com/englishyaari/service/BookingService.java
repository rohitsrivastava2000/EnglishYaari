package com.englishyaari.service;

import com.englishyaari.dto.request.CreateBookingRequest;
import com.englishyaari.dto.response.BookingResponse;
import com.englishyaari.entity.*;
import com.englishyaari.entity.Booking.BookingStatus;
import com.englishyaari.entity.Booking.SessionStatus;
import com.englishyaari.exception.BadRequestException;
import com.englishyaari.exception.ResourceNotFoundException;
import com.englishyaari.repository.*;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.Duration;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

@Slf4j
@Service
@RequiredArgsConstructor
public class BookingService {

    private final BookingRepository bookingRepository;
    private final StudentProfileRepository studentProfileRepository;
    private final TutorProfileRepository tutorProfileRepository;
    private final CouponRepository couponRepository;
    private final NotificationService notificationService;

    @Transactional
    public BookingResponse createBooking(UUID studentUserId, CreateBookingRequest request) {
        // Get student profile
        StudentProfile student = studentProfileRepository.findByUserId(studentUserId)
                .orElseThrow(() -> new ResourceNotFoundException("Student profile", "userId", studentUserId));
        
        // Get tutor profile
        TutorProfile tutor = tutorProfileRepository.findById(request.getTutorId())
                .orElseThrow(() -> new ResourceNotFoundException("Tutor", "id", request.getTutorId()));
        
        // Validate tutor is verified
        if (tutor.getVerificationStatus() != TutorProfile.VerificationStatus.VERIFIED) {
            throw new BadRequestException("Cannot book session with unverified tutor");
        }
        
        // Validate session date is in the future
        if (request.getSessionDate().isBefore(LocalDate.now())) {
            throw new BadRequestException("Session date must be in the future");
        }
        
        // Check for conflicting bookings
        boolean hasConflict = bookingRepository.existsConflictingBooking(
                tutor.getId(), request.getSessionDate(), request.getSessionStartTime());
        
        if (hasConflict) {
            throw new BadRequestException("This time slot is already booked");
        }
        
        // Calculate amount
        int durationMinutes = request.getSessionDurationMinutes() != null ? 
                request.getSessionDurationMinutes() : 60;
        BigDecimal totalAmount = tutor.getHourlyRate()
                .multiply(BigDecimal.valueOf(durationMinutes))
                .divide(BigDecimal.valueOf(60), 2, BigDecimal.ROUND_HALF_UP);
        
        BigDecimal discountAmount = BigDecimal.ZERO;
        
        // Apply coupon if provided
        if (request.getCouponCode() != null && !request.getCouponCode().isEmpty()) {
            Coupon coupon = couponRepository.findValidCouponByCode(
                    request.getCouponCode(), LocalDate.now())
                    .orElseThrow(() -> new BadRequestException("Invalid or expired coupon code"));
            
            if (coupon.getDiscountType() == Coupon.DiscountType.PERCENTAGE) {
                discountAmount = totalAmount.multiply(coupon.getDiscountValue())
                        .divide(BigDecimal.valueOf(100), 2, BigDecimal.ROUND_HALF_UP);
                if (coupon.getMaxDiscountAmount() != null && 
                        discountAmount.compareTo(coupon.getMaxDiscountAmount()) > 0) {
                    discountAmount = coupon.getMaxDiscountAmount();
                }
            } else {
                discountAmount = coupon.getDiscountValue();
            }
        }
        
        BigDecimal finalAmount = totalAmount.subtract(discountAmount);
        
        // Generate meeting room ID
        String meetingRoomId = "EY-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase();
        String meetingLink = "https://meet.englishyaari.com/room/" + meetingRoomId;
        
        // Create booking
        Booking booking = Booking.builder()
                .student(student)
                .tutor(tutor)
                .sessionDate(request.getSessionDate())
                .sessionStartTime(request.getSessionStartTime())
                .sessionEndTime(request.getSessionEndTime())
                .sessionDurationMinutes(durationMinutes)
                .bookingStatus(BookingStatus.PENDING)
                .sessionStatus(SessionStatus.UPCOMING)
                .totalAmount(totalAmount)
                .discountAmount(discountAmount)
                .finalAmount(finalAmount)
                .couponCode(request.getCouponCode())
                .meetingRoomId(meetingRoomId)
                .meetingLink(meetingLink)
                .notes(request.getNotes())
                .build();
        
        booking = bookingRepository.save(booking);
        
        // Send notifications
        notificationService.sendBookingNotification(booking, "BOOKING_CREATED");
        
        return mapToResponse(booking);
    }

    @Transactional(readOnly = true)
    public BookingResponse getBookingById(UUID bookingId) {
        Booking booking = bookingRepository.findByIdWithDetails(bookingId)
                .orElseThrow(() -> new ResourceNotFoundException("Booking", "id", bookingId));
        return mapToResponse(booking);
    }

    @Transactional(readOnly = true)
    public Page<BookingResponse> getStudentBookings(UUID studentUserId, Pageable pageable) {
        StudentProfile student = studentProfileRepository.findByUserId(studentUserId)
                .orElseThrow(() -> new ResourceNotFoundException("Student profile", "userId", studentUserId));
        
        return bookingRepository.findByStudentId(student.getId(), pageable)
                .map(this::mapToResponse);
    }

    @Transactional(readOnly = true)
    public Page<BookingResponse> getTutorBookings(UUID tutorUserId, Pageable pageable) {
        TutorProfile tutor = tutorProfileRepository.findByUserId(tutorUserId)
                .orElseThrow(() -> new ResourceNotFoundException("Tutor profile", "userId", tutorUserId));
        
        return bookingRepository.findByTutorId(tutor.getId(), pageable)
                .map(this::mapToResponse);
    }

    @Transactional(readOnly = true)
    public List<BookingResponse> getUpcomingStudentBookings(UUID studentUserId) {
        StudentProfile student = studentProfileRepository.findByUserId(studentUserId)
                .orElseThrow(() -> new ResourceNotFoundException("Student profile", "userId", studentUserId));
        
        return bookingRepository.findByStudentIdAndSessionStatusIn(student.getId(), 
                        List.of(SessionStatus.UPCOMING, SessionStatus.IN_PROGRESS))
                .stream()
                .map(this::mapToResponse)
                .toList();
    }

    @Transactional
    public BookingResponse acceptBooking(UUID tutorUserId, UUID bookingId) {
        Booking booking = bookingRepository.findById(bookingId)
                .orElseThrow(() -> new ResourceNotFoundException("Booking", "id", bookingId));
        
        // Verify tutor owns this booking
        if (!booking.getTutor().getUser().getId().equals(tutorUserId)) {
            throw new BadRequestException("You are not authorized to accept this booking");
        }
        
        if (booking.getBookingStatus() != BookingStatus.PENDING) {
            throw new BadRequestException("Only pending bookings can be accepted");
        }
        
        booking.setBookingStatus(BookingStatus.CONFIRMED);
        booking = bookingRepository.save(booking);
        
        // Send notification to student
        notificationService.sendBookingNotification(booking, "BOOKING_ACCEPTED");
        
        return mapToResponse(booking);
    }

    @Transactional
    public BookingResponse cancelBooking(UUID userId, UUID bookingId, String reason) {
        Booking booking = bookingRepository.findById(bookingId)
                .orElseThrow(() -> new ResourceNotFoundException("Booking", "id", bookingId));
        
        User user = booking.getStudent().getUser();
        boolean isStudent = user.getId().equals(userId);
        boolean isTutor = booking.getTutor().getUser().getId().equals(userId);
        
        if (!isStudent && !isTutor) {
            throw new BadRequestException("You are not authorized to cancel this booking");
        }
        
        if (booking.getBookingStatus() == BookingStatus.CANCELLED) {
            throw new BadRequestException("Booking is already cancelled");
        }
        
        // Check cancellation policy (e.g., 24 hours before)
        LocalDateTime sessionDateTime = LocalDateTime.of(
                booking.getSessionDate(), booking.getSessionStartTime());
        if (Duration.between(LocalDateTime.now(), sessionDateTime).toHours() < 2) {
            throw new BadRequestException("Cannot cancel booking less than 2 hours before session");
        }
        
        booking.setBookingStatus(BookingStatus.CANCELLED);
        booking.setSessionStatus(SessionStatus.CANCELLED);
        booking.setReasonForCancellation(reason);
        booking.setCancelledAt(LocalDateTime.now());
        
        booking = bookingRepository.save(booking);
        
        // Send notification
        notificationService.sendBookingNotification(booking, "BOOKING_CANCELLED");
        
        return mapToResponse(booking);
    }

    @Transactional
    public BookingResponse completeSession(UUID bookingId) {
        Booking booking = bookingRepository.findById(bookingId)
                .orElseThrow(() -> new ResourceNotFoundException("Booking", "id", bookingId));
        
        booking.setSessionStatus(SessionStatus.COMPLETED);
        booking.setSessionCompletedAt(LocalDateTime.now());
        booking = bookingRepository.save(booking);
        
        // Update student and tutor stats
        StudentProfile student = booking.getStudent();
        student.setCompletedSessionsCount(student.getCompletedSessionsCount() + 1);
        studentProfileRepository.save(student);
        
        TutorProfile tutor = booking.getTutor();
        tutor.setTotalCompletedSessions(tutor.getTotalCompletedSessions() + 1);
        tutorProfileRepository.save(tutor);
        
        // Send notification
        notificationService.sendBookingNotification(booking, "SESSION_COMPLETED");
        
        return mapToResponse(booking);
    }

    private BookingResponse mapToResponse(Booking booking) {
        return BookingResponse.builder()
                .id(booking.getId())
                .studentId(booking.getStudent().getId())
                .studentName(booking.getStudent().getUser().getFullName())
                .studentProfileImage(booking.getStudent().getUser().getProfileImageUrl())
                .tutorId(booking.getTutor().getId())
                .tutorName(booking.getTutor().getUser().getFullName())
                .tutorProfileImage(booking.getTutor().getUser().getProfileImageUrl())
                .sessionDate(booking.getSessionDate())
                .sessionStartTime(booking.getSessionStartTime())
                .sessionEndTime(booking.getSessionEndTime())
                .sessionDurationMinutes(booking.getSessionDurationMinutes())
                .bookingStatus(booking.getBookingStatus().name())
                .sessionStatus(booking.getSessionStatus().name())
                .totalAmount(booking.getTotalAmount())
                .discountAmount(booking.getDiscountAmount())
                .finalAmount(booking.getFinalAmount())
                .couponCode(booking.getCouponCode())
                .meetingRoomId(booking.getMeetingRoomId())
                .meetingLink(booking.getMeetingLink())
                .notes(booking.getNotes())
                .createdAt(booking.getCreatedAt())
                .updatedAt(booking.getUpdatedAt())
                .build();
    }
}

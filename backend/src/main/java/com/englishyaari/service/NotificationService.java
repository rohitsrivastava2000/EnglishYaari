package com.englishyaari.service;

import com.englishyaari.dto.response.NotificationResponse;
import com.englishyaari.entity.Booking;
import com.englishyaari.entity.Notification;
import com.englishyaari.entity.Notification.NotificationType;
import com.englishyaari.entity.User;
import com.englishyaari.exception.ResourceNotFoundException;
import com.englishyaari.repository.NotificationRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
public class NotificationService {

    private final NotificationRepository notificationRepository;

    @Transactional
    public void sendBookingNotification(Booking booking, String eventType) {
        User studentUser = booking.getStudent().getUser();
        User tutorUser = booking.getTutor().getUser();
        
        switch (eventType) {
            case "BOOKING_CREATED" -> {
                createNotification(tutorUser, NotificationType.BOOKING_CONFIRMATION,
                        "New Booking Request",
                        String.format("You have a new booking request from %s for %s at %s",
                                studentUser.getFullName(),
                                booking.getSessionDate(),
                                booking.getSessionStartTime()));
            }
            case "BOOKING_ACCEPTED" -> {
                createNotification(studentUser, NotificationType.BOOKING_ACCEPTED,
                        "Booking Confirmed",
                        String.format("Your booking with %s has been confirmed for %s at %s",
                                tutorUser.getFullName(),
                                booking.getSessionDate(),
                                booking.getSessionStartTime()));
            }
            case "BOOKING_CANCELLED" -> {
                createNotification(studentUser, NotificationType.BOOKING_REJECTED,
                        "Booking Cancelled",
                        String.format("Your booking for %s has been cancelled",
                                booking.getSessionDate()));
                createNotification(tutorUser, NotificationType.BOOKING_REJECTED,
                        "Booking Cancelled",
                        String.format("Booking with %s for %s has been cancelled",
                                studentUser.getFullName(),
                                booking.getSessionDate()));
            }
            case "SESSION_COMPLETED" -> {
                createNotification(studentUser, NotificationType.SESSION_COMPLETED,
                        "Session Completed",
                        "Your session has been completed. Please rate your tutor!");
                createNotification(tutorUser, NotificationType.SESSION_COMPLETED,
                        "Session Completed",
                        "Your session has been completed successfully.");
            }
        }
    }

    @Transactional
    public Notification createNotification(User user, NotificationType type, String title, String message) {
        Notification notification = Notification.builder()
                .user(user)
                .notificationType(type)
                .title(title)
                .message(message)
                .build();
        
        notification = notificationRepository.save(notification);
        
        // TODO: Send push notification via Firebase
        log.info("Notification created for user {}: {}", user.getId(), title);
        
        return notification;
    }

    @Transactional(readOnly = true)
    public Page<NotificationResponse> getUserNotifications(UUID userId, Pageable pageable) {
        return notificationRepository.findByUserId(userId, pageable)
                .map(this::mapToResponse);
    }

    @Transactional(readOnly = true)
    public List<NotificationResponse> getUnreadNotifications(UUID userId) {
        return notificationRepository.findUnreadByUserId(userId)
                .stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public int getUnreadCount(UUID userId) {
        return notificationRepository.countUnreadByUserId(userId);
    }

    @Transactional
    public void markAsRead(UUID notificationId) {
        Notification notification = notificationRepository.findById(notificationId)
                .orElseThrow(() -> new ResourceNotFoundException("Notification", "id", notificationId));
        
        notification.setIsRead(true);
        notification.setReadAt(LocalDateTime.now());
        notificationRepository.save(notification);
    }

    @Transactional
    public void markAllAsRead(UUID userId) {
        notificationRepository.markAllAsReadByUserId(userId);
    }

    private NotificationResponse mapToResponse(Notification notification) {
        return NotificationResponse.builder()
                .id(notification.getId())
                .notificationType(notification.getNotificationType().name())
                .title(notification.getTitle())
                .message(notification.getMessage())
                .data(notification.getData())
                .isRead(notification.getIsRead())
                .readAt(notification.getReadAt())
                .actionUrl(notification.getActionUrl())
                .createdAt(notification.getCreatedAt())
                .build();
    }
}

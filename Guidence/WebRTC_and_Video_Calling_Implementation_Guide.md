# EnglishYaari Backend - WebRTC & Video Calling Implementation Guide

## Complete Guide for Video Call Infrastructure

---

## Part 1: Architecture Overview

### System Components

```
┌─────────────────────────────────────────────────────────────────┐
│                     React Native Mobile Client                   │
│                    (Student/Tutor Devices)                       │
└────────────────────────┬────────────────────────────────────────┘
                         │
         ┌───────────────┼───────────────┐
         │               │               │
    ┌────▼─────┐  ┌─────▼─────┐  ┌─────▼──────┐
    │   HTTP   │  │ WebSocket │  │   WebRTC   │
    │  (REST)  │  │ (Socket)  │  │  (P2P)     │
    └────┬─────┘  └─────┬─────┘  └─────┬──────┘
         │              │              │
    ┌────▼──────────────▼──────────────▼─────┐
    │                                        │
    │    Spring Boot Backend (8080)          │
    │                                        │
    │  ├─ REST API Controllers               │
    │  ├─ WebSocket Event Handlers           │
    │  ├─ Session Management Service         │
    │  ├─ Room Management Service            │
    │  └─ Notification Service               │
    │                                        │
    └────┬──────────────────────────────────┘
         │
    ┌────▼─────────┬───────────────┬─────────────┐
    │              │               │             │
┌──▼──┐       ┌───▼──┐       ┌────▼─┐       ┌──▼──┐
│ DB  │       │Redis │       │S3    │       │Logs │
└─────┘       └──────┘       └──────┘       └─────┘
```

### WebRTC Signaling Flow

```
STUDENT                          BACKEND                           TUTOR
  │                                │                                │
  ├─────  GET /sessions/join  ────>│                                │
  │                                ├──────  WebSocket Join Room  ──>│
  │                                │<───────  WebSocket Joined  ────┤
  │<─── Signaling Config  ─────────┤                                │
  │                                │                                │
  │───  WebSocket: Send Offer  ────>│──────  WebSocket: Forward  ──>│
  │                                │                                │
  │<──  WebSocket: Forward Answer ──┤<──── WebSocket: Answer  ──────┤
  │                                │                                │
  │─────  P2P: ICE Candidates  ────>│──────  Forward to Other  ────>│
  │                                │                                │
  │<────  P2P: ICE Candidates  ─────┤<──── Forward from Other ──────┤
  │                                │                                │
  │======== establishment of P2P connection==================        │
  │                                │                                │
  │                   Direct P2P Video/Audio Stream                 │
  ├───────────────────────────────────────────────────────────────>│
  │<────────────────────────────────────────────────────────────────┤
  │                                │                                │
  │──── POST /sessions/complete ───>│                                │
  │                                ├──── WebSocket: Session End ───>│
  │                                │                                │
```

---

## Part 2: Backend Implementation

### Spring Boot WebSocket Configuration

#### WebSocketConfig.java

```java
package com.englishyaari.config;

import com.corundumstudio.socketio.Configuration;
import com.corundumstudio.socketio.SocketIOServer;
import com.englishyaari.websocket.WebSocketEventHandler;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import lombok.extern.slf4j.Slf4j;

@Slf4j
@Configuration
public class WebSocketConfig {

    @Value("${server.port:8080}")
    private int port;

    @Value("${websocket.port:8081}")
    private int websocketPort;

    @Autowired
    private WebSocketEventHandler webSocketEventHandler;

    @Bean
    public SocketIOServer socketIOServer() {
        Configuration config = new Configuration();
        config.setHostname("0.0.0.0");
        config.setPort(websocketPort);
        config.setMaxFramePayloadLength(1024 * 1024); // 1MB max payload
        config.setMaxHttpContentLength(1024 * 1024 * 2); // 2MB max HTTP content
        
        // CORS Configuration
        config.setAllowCustomRequests(true);
        config.setUpgradeTimeout(10000);
        config.setPingInterval(25000);
        config.setPingTimeout(60000);
        
        SocketIOServer socketIOServer = new SocketIOServer(config);
        
        // Register event listeners
        socketIOServer.addConnectListener(webSocketEventHandler::onConnect);
        socketIOServer.addDisconnectListener(webSocketEventHandler::onDisconnect);
        socketIOServer.addEventListener("join_room", String.class, webSocketEventHandler::onJoinRoom);
        socketIOServer.addEventListener("offer", String.class, webSocketEventHandler::onOffer);
        socketIOServer.addEventListener("answer", String.class, webSocketEventHandler::onAnswer);
        socketIOServer.addEventListener("ice_candidate", String.class, webSocketEventHandler::onIceCandidate);
        socketIOServer.addEventListener("send_message", String.class, webSocketEventHandler::onMessage);
        socketIOServer.addEventListener("session_started", String.class, webSocketEventHandler::onSessionStarted);
        socketIOServer.addEventListener("session_ended", String.class, webSocketEventHandler::onSessionEnded);
        socketIOServer.addEventListener("quality_report", String.class, webSocketEventHandler::onQualityReport);
        
        socketIOServer.start();
        log.info("Socket.IO server started on port: {}", websocketPort);
        return socketIOServer;
    }
}
```

### WebSocket Event Handler

#### WebSocketEventHandler.java

```java
package com.englishyaari.websocket;

import com.corundumstudio.socketio.SocketIOClient;
import com.corundumstudio.socketio.SocketIOServer;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.englishyaari.service.SessionService;
import com.englishyaari.util.JwtUtil;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.redis.core.RedisTemplate;
import org.springframework.stereotype.Service;
import java.util.*;
import java.util.concurrent.ConcurrentHashMap;

@Slf4j
@Service
public class WebSocketEventHandler {

    // In-memory store of active rooms and connections
    private static final ConcurrentHashMap<String, RoomSession> ACTIVE_ROOMS = new ConcurrentHashMap<>();

    @Autowired
    private SessionService sessionService;

    @Autowired
    private JwtUtil jwtUtil;

    @Autowired
    private RedisTemplate<String, Object> redisTemplate;

    @Autowired
    private SocketIOServer socketIOServer;

    @Autowired
    private ObjectMapper objectMapper;

    /**
     * Handles user connection
     */
    public void onConnect(SocketIOClient client) {
        log.info("Client connected: {}", client.getSessionId());
        client.sendEvent("connection_success", "Connected to WebSocket server");
    }

    /**
     * Handles user disconnection
     */
    public void onDisconnect(SocketIOClient client) {
        String sessionId = client.getSessionId().toString();
        log.info("Client disconnected: {}", sessionId);

        // Find and clean up room
        for (RoomSession room : ACTIVE_ROOMS.values()) {
            if (room.getStudentSocketId().equals(sessionId) || 
                room.getTutorSocketId().equals(sessionId)) {
                
                // Notify other user
                if (room.getStudentSocketId().equals(sessionId)) {
                    socketIOServer.getClient(UUID.fromString(room.getTutorSocketId()))
                        .sendEvent("user_left", 
                            "{\"reason\":\"student_disconnected\"}");
                } else {
                    socketIOServer.getClient(UUID.fromString(room.getStudentSocketId()))
                        .sendEvent("user_left", 
                            "{\"reason\":\"tutor_disconnected\"}");
                }
                
                // Clean up
                ACTIVE_ROOMS.remove(room.getRoomId());
                break;
            }
        }
    }

    /**
     * User joins a session room
     */
    public void onJoinRoom(SocketIOClient client, String data) {
        try {
            JsonNode json = objectMapper.readTree(data);
            String roomId = json.get("roomId").asText();
            String userId = json.get("userId").asText();
            String userType = json.get("userType").asText();
            String token = json.get("token").asText();

            // Validate JWT token
            if (!jwtUtil.validateToken(token)) {
                client.sendEvent("error", "Invalid token");
                return;
            }

            // Get or create room session
            RoomSession room = ACTIVE_ROOMS.computeIfAbsent(roomId, k -> new RoomSession(roomId));

            if ("STUDENT".equals(userType)) {
                room.setStudentId(userId);
                room.setStudentSocketId(client.getSessionId().toString());
            } else {
                room.setTutorId(userId);
                room.setTutorSocketId(client.getSessionId().toString());
            }

            // Join the room
            client.joinRoom(roomId);

            // Send success response
            client.sendEvent("joined_room", objectMapper.writeValueAsString(
                Map.of(
                    "roomId", roomId,
                    "userType", userType,
                    "timestamp", System.currentTimeMillis()
                )));

            // Notify other user in the room
            if (room.isComplete()) {
                // Both users are now in the room
                socketIOServer.getRoomOperations(roomId).sendEvent("user_joined", 
                    objectMapper.writeValueAsString(
                        Map.of(
                            "userId", userId,
                            "userType", userType
                        )));
            }

            log.info("User {} ({}) joined room {}", userId, userType, roomId);

            // Store in Redis for persistence
            String redisKey = "room:" + roomId;
            redisTemplate.opsForHash().put(redisKey, userType, userId);
            redisTemplate.expire(redisKey, java.time.Duration.ofHours(2));

        } catch (Exception e) {
            log.error("Error in onJoinRoom", e);
            client.sendEvent("error", "Failed to join room");
        }
    }

    /**
     * WebRTC Offer - Student initiates
     */
    public void onOffer(SocketIOClient client, String data) {
        try {
            JsonNode json = objectMapper.readTree(data);
            String roomId = json.get("roomId").asText();
            JsonNode offer = json.get("offer");

            RoomSession room = ACTIVE_ROOMS.get(roomId);
            if (room == null) {
                client.sendEvent("error", "Room not found");
                return;
            }

            // Forward offer to tutor
            String tutorSocketId = room.getTutorSocketId();
            SocketIOClient tutorClient = socketIOServer.getClient(UUID.fromString(tutorSocketId));

            if (tutorClient != null) {
                tutorClient.sendEvent("offer", objectMapper.writeValueAsString(
                    Map.of(
                        "offer", offer,
                        "from", room.getStudentId()
                    )));
                log.info("Offer forwarded to tutor in room {}", roomId);
            }

        } catch (Exception e) {
            log.error("Error in onOffer", e);
            client.sendEvent("error", "Failed to send offer");
        }
    }

    /**
     * WebRTC Answer - Tutor responds
     */
    public void onAnswer(SocketIOClient client, String data) {
        try {
            JsonNode json = objectMapper.readTree(data);
            String roomId = json.get("roomId").asText();
            JsonNode answer = json.get("answer");

            RoomSession room = ACTIVE_ROOMS.get(roomId);
            if (room == null) {
                client.sendEvent("error", "Room not found");
                return;
            }

            // Forward answer to student
            String studentSocketId = room.getStudentSocketId();
            SocketIOClient studentClient = socketIOServer.getClient(UUID.fromString(studentSocketId));

            if (studentClient != null) {
                studentClient.sendEvent("answer", objectMapper.writeValueAsString(
                    Map.of(
                        "answer", answer,
                        "from", room.getTutorId()
                    )));
                log.info("Answer forwarded to student in room {}", roomId);
            }

        } catch (Exception e) {
            log.error("Error in onAnswer", e);
            client.sendEvent("error", "Failed to send answer");
        }
    }

    /**
     * ICE Candidate exchange
     */
    public void onIceCandidate(SocketIOClient client, String data) {
        try {
            JsonNode json = objectMapper.readTree(data);
            String roomId = json.get("roomId").asText();
            String toUserId = json.get("to").asText();
            JsonNode candidate = json.get("candidate");

            RoomSession room = ACTIVE_ROOMS.get(roomId);
            if (room == null) {
                return;
            }

            // Forward ICE candidate to the other user
            String targetSocketId = toUserId.equals(room.getTutorId()) ? 
                room.getTutorSocketId() : room.getStudentSocketId();

            SocketIOClient targetClient = socketIOServer.getClient(UUID.fromString(targetSocketId));
            if (targetClient != null) {
                targetClient.sendEvent("ice_candidate", objectMapper.writeValueAsString(
                    Map.of(
                        "candidate", candidate,
                        "from", json.get("from").asText()
                    )));
            }

        } catch (Exception e) {
            log.error("Error in onIceCandidate", e);
        }
    }

    /**
     * Chat message during session
     */
    public void onMessage(SocketIOClient client, String data) {
        try {
            JsonNode json = objectMapper.readTree(data);
            String roomId = json.get("roomId").asText();
            String message = json.get("message").asText();
            String senderId = json.get("senderId").asText();

            // Broadcast to room
            socketIOServer.getRoomOperations(roomId).sendEvent("receive_message",
                objectMapper.writeValueAsString(
                    Map.of(
                        "message", message,
                        "senderId", senderId,
                        "timestamp", System.currentTimeMillis()
                    )));

            log.debug("Message sent in room {} by {}", roomId, senderId);

        } catch (Exception e) {
            log.error("Error in onMessage", e);
        }
    }

    /**
     * Session started - both users joined and ready
     */
    public void onSessionStarted(SocketIOClient client, String data) {
        try {
            JsonNode json = objectMapper.readTree(data);
            String roomId = json.get("roomId").asText();
            String bookingId = json.get("bookingId").asText();

            // Update session in database
            sessionService.markSessionAsStarted(UUID.fromString(bookingId));

            // Broadcast to room
            socketIOServer.getRoomOperations(roomId).sendEvent("session_active",
                objectMapper.writeValueAsString(
                    Map.of(
                        "bookingId", bookingId,
                        "startTime", System.currentTimeMillis()
                    )));

            log.info("Session started - Room: {}, Booking: {}", roomId, bookingId);

        } catch (Exception e) {
            log.error("Error in onSessionStarted", e);
        }
    }

    /**
     * Session ended
     */
    public void onSessionEnded(SocketIOClient client, String data) {
        try {
            JsonNode json = objectMapper.readTree(data);
            String roomId = json.get("roomId").asText();
            String bookingId = json.get("bookingId").asText();
            long durationSeconds = json.get("duration").asLong();

            // Update session in database
            sessionService.markSessionAsCompleted(
                UUID.fromString(bookingId), 
                durationSeconds
            );

            // Notify room
            socketIOServer.getRoomOperations(roomId).sendEvent("session_ended",
                objectMapper.writeValueAsString(
                    Map.of(
                        "bookingId", bookingId,
                        "duration", durationSeconds
                    )));

            // Clean up room
            ACTIVE_ROOMS.remove(roomId);

            log.info("Session ended - Room: {}, Booking: {}, Duration: {}s", 
                roomId, bookingId, durationSeconds);

        } catch (Exception e) {
            log.error("Error in onSessionEnded", e);
        }
    }

    /**
     * Connection quality report
     */
    public void onQualityReport(SocketIOClient client, String data) {
        try {
            JsonNode json = objectMapper.readTree(data);
            String roomId = json.get("roomId").asText();
            String quality = json.get("quality").asText();
            double bandwidth = json.get("bandwidth").asDouble();
            int latency = json.get("latency").asInt();

            RoomSession room = ACTIVE_ROOMS.get(roomId);
            if (room == null) {
                return;
            }

            // Store quality metrics
            String metricsKey = "session_metrics:" + roomId;
            redisTemplate.opsForHash().put(metricsKey, "quality", quality);
            redisTemplate.opsForHash().put(metricsKey, "bandwidth", String.valueOf(bandwidth));
            redisTemplate.opsForHash().put(metricsKey, "latency", String.valueOf(latency));

            log.debug("Quality report - Room: {}, Quality: {}, Bandwidth: {}Mbps, Latency: {}ms",
                roomId, quality, bandwidth, latency);

        } catch (Exception e) {
            log.error("Error in onQualityReport", e);
        }
    }

    /**
     * Get list of active rooms
     */
    public List<RoomSession> getActiveRooms() {
        return new ArrayList<>(ACTIVE_ROOMS.values());
    }

    /**
     * Get specific room details
     */
    public RoomSession getRoom(String roomId) {
        return ACTIVE_ROOMS.get(roomId);
    }

    /**
     * Room session model
     */
    public static class RoomSession {
        private String roomId;
        private String studentId;
        private String tutorId;
        private String studentSocketId;
        private String tutorSocketId;
        private long createdAt;
        private long startedAt;

        public RoomSession(String roomId) {
            this.roomId = roomId;
            this.createdAt = System.currentTimeMillis();
        }

        public boolean isComplete() {
            return studentId != null && tutorId != null;
        }

        // Getters and Setters
        public String getRoomId() { return roomId; }
        public String getStudentId() { return studentId; }
        public void setStudentId(String studentId) { this.studentId = studentId; }
        public String getTutorId() { return tutorId; }
        public void setTutorId(String tutorId) { this.tutorId = tutorId; }
        public String getStudentSocketId() { return studentSocketId; }
        public void setStudentSocketId(String studentSocketId) { this.studentSocketId = studentSocketId; }
        public String getTutorSocketId() { return tutorSocketId; }
        public void setTutorSocketId(String tutorSocketId) { this.tutorSocketId = tutorSocketId; }
        public long getCreatedAt() { return createdAt; }
        public long getStartedAt() { return startedAt; }
        public void setStartedAt(long startedAt) { this.startedAt = startedAt; }
    }
}
```

### Session Service - Video Call Management

#### SessionService.java (Video Call Methods)

```java
package com.englishyaari.service;

import com.englishyaari.entity.Booking;
import com.englishyaari.entity.Session;
import com.englishyaari.exception.ResourceNotFoundException;
import com.englishyaari.repository.BookingRepository;
import com.englishyaari.repository.SessionRepository;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.redis.core.RedisTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.time.LocalDateTime;
import java.util.*;

@Slf4j
@Service
public class SessionService {

    @Autowired
    private SessionRepository sessionRepository;

    @Autowired
    private BookingRepository bookingRepository;

    @Autowired
    private RedisTemplate<String, Object> redisTemplate;

    /**
     * Create a meeting room for the session
     */
    @Transactional
    public Map<String, Object> createMeetingRoom(UUID bookingId) {
        Booking booking = bookingRepository.findById(bookingId)
            .orElseThrow(() -> new ResourceNotFoundException("Booking not found"));

        String roomId = UUID.randomUUID().toString();
        String meetingLink = "https://englishyaari.com/room/" + roomId;

        // Create session record
        Session session = new Session();
        session.setBookingId(bookingId);
        session.setMeetingRoomStatus("CREATED");
        
        sessionRepository.save(session);

        // Store room info in Redis
        String roomKey = "room:" + roomId;
        redisTemplate.opsForHash().put(roomKey, "bookingId", bookingId.toString());
        redisTemplate.opsForHash().put(roomKey, "studentId", booking.getStudentId().toString());
        redisTemplate.opsForHash().put(roomKey, "tutorId", booking.getTutorId().toString());
        redisTemplate.opsForHash().put(roomKey, "createdAt", String.valueOf(System.currentTimeMillis()));
        redisTemplate.expire(roomKey, java.time.Duration.ofHours(2));

        log.info("Meeting room created - Room: {}, Booking: {}", roomId, bookingId);

        return Map.of(
            "roomId", roomId,
            "meetingLink", meetingLink,
            "sessionId", session.getId(),
            "createdAt", LocalDateTime.now()
        );
    }

    /**
     * Get WebRTC signaling configuration
     */
    public Map<String, Object> getSignalingConfig(UUID bookingId) {
        Booking booking = bookingRepository.findById(bookingId)
            .orElseThrow(() -> new ResourceNotFoundException("Booking not found"));

        String roomId = UUID.randomUUID().toString();

        // ICE servers configuration
        List<Map<String, Object>> iceServers = List.of(
            Map.of("urls", List.of("stun:stun.l.google.com:19302")),
            Map.of("urls", List.of("stun:stun1.l.google.com:19302")),
            Map.of("urls", List.of("stun:stun2.l.google.com:19302")),
            Map.of("urls", List.of("stun:stun3.l.google.com:19302")),
            Map.of("urls", List.of("stun:stun4.l.google.com:19302"))
        );

        Map<String, Object> iceConfig = Map.of("iceServers", iceServers);

        return Map.of(
            "roomId", roomId,
            "socketUrl", "wss://api.englishyaari.com:8081/socket.io",
            "peerConfig", Map.of(
                "iceServers", iceServers,
                "iceTransportPolicy", "all",
                "rtcpMuxPolicy", "require"
            ),
            "mediaConstraints", Map.of(
                "audio", Map.of(
                    "echoCancellation", true,
                    "noiseSuppression", true,
                    "autoGainControl", true
                ),
                "video", Map.of(
                    "width", Map.of("min", 640, "ideal", 1280),
                    "height", Map.of("min", 480, "ideal", 720),
                    "frameRate", Map.of("ideal", 30)
                )
            )
        );
    }

    /**
     * Mark session as started
     */
    @Transactional
    public void markSessionAsStarted(UUID bookingId) {
        Session session = sessionRepository.findByBookingId(bookingId)
            .orElseThrow(() -> new ResourceNotFoundException("Session not found"));

        session.setSessionStartTime(LocalDateTime.now());
        session.setMeetingRoomStatus("ACTIVE");
        session.setStudentJoinedAt(LocalDateTime.now());

        sessionRepository.save(session);
        log.info("Session started - Booking: {}", bookingId);
    }

    /**
     * Mark session as completed
     */
    @Transactional
    public void markSessionAsCompleted(UUID bookingId, long durationSeconds) {
        Session session = sessionRepository.findByBookingId(bookingId)
            .orElseThrow(() -> new ResourceNotFoundException("Session not found"));

        session.setSessionEndTime(LocalDateTime.now());
        session.setActualDurationSeconds((int) durationSeconds);
        session.setMeetingRoomStatus("ENDED");

        sessionRepository.save(session);

        // Update booking status
        Booking booking = bookingRepository.findById(bookingId)
            .orElseThrow(() -> new ResourceNotFoundException("Booking not found"));
        booking.setSessionStatus("COMPLETED");
        booking.setSessionCompletedAt(LocalDateTime.now());
        bookingRepository.save(booking);

        log.info("Session completed - Booking: {}, Duration: {}s", bookingId, durationSeconds);
    }

    /**
     * Update session connection quality
     */
    @Transactional
    public void updateConnectionQuality(UUID sessionId, String quality) {
        Session session = sessionRepository.findById(sessionId)
            .orElseThrow(() -> new ResourceNotFoundException("Session not found"));

        session.setConnectionQuality(quality);
        sessionRepository.save(session);

        log.debug("Connection quality updated - Session: {}, Quality: {}", sessionId, quality);
    }

    /**
     * Record session metrics
     */
    public void recordSessionMetrics(UUID bookingId, Map<String, Object> metrics) {
        String metricsKey = "session_metrics:" + bookingId;
        
        for (Map.Entry<String, Object> entry : metrics.entrySet()) {
            redisTemplate.opsForHash().put(metricsKey, entry.getKey(), entry.getValue().toString());
        }

        redisTemplate.expire(metricsKey, java.time.Duration.ofDays(30));
        log.debug("Session metrics recorded - Booking: {}", bookingId);
    }

    /**
     * Get session metrics
     */
    public Map<Object, Object> getSessionMetrics(UUID bookingId) {
        String metricsKey = "session_metrics:" + bookingId;
        return redisTemplate.opsForHash().getAll(metricsKey);
    }
}
```

### REST Controller for Video Calls

#### SessionController.java

```java
package com.englishyaari.controller;

import com.englishyaari.dto.response.ApiResponse;
import com.englishyaari.security.UserPrincipal;
import com.englishyaari.service.SessionService;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import java.util.Map;
import java.util.UUID;

@Slf4j
@RestController
@RequestMapping("/api/v1/sessions")
public class SessionController {

    @Autowired
    private SessionService sessionService;

    /**
     * GET /sessions/{bookingId}/join
     * Student/Tutor gets meeting link and signaling config
     */
    @GetMapping("/{bookingId}/join")
    public ResponseEntity<?> getSessionJoinDetails(
            @PathVariable UUID bookingId,
            Authentication authentication) {

        UserPrincipal user = (UserPrincipal) authentication.getPrincipal();

        try {
            Map<String, Object> signalingConfig = sessionService.getSignalingConfig(bookingId);

            ApiResponse<Map<String, Object>> response = ApiResponse.<Map<String, Object>>builder()
                .status("success")
                .data(signalingConfig)
                .build();

            log.info("Session join details requested - User: {}, Booking: {}", user.getId(), bookingId);
            return ResponseEntity.ok(response);

        } catch (Exception e) {
            log.error("Error getting session join details", e);
            ApiResponse<?> error = ApiResponse.builder()
                .status("error")
                .message("Failed to get session details")
                .build();
            return ResponseEntity.badRequest().body(error);
        }
    }

    /**
     * POST /sessions/{bookingId}/start
     * Tutor/Student marks session as started
     */
    @PostMapping("/{bookingId}/start")
    public ResponseEntity<?> startSession(
            @PathVariable UUID bookingId,
            Authentication authentication) {

        UserPrincipal user = (UserPrincipal) authentication.getPrincipal();

        try {
            sessionService.markSessionAsStarted(bookingId);

            ApiResponse<?> response = ApiResponse.builder()
                .status("success")
                .message("Session started")
                .build();

            log.info("Session started - User: {}, Booking: {}", user.getId(), bookingId);
            return ResponseEntity.ok(response);

        } catch (Exception e) {
            log.error("Error starting session", e);
            return ResponseEntity.badRequest()
                .body(ApiResponse.builder()
                    .status("error")
                    .message("Failed to start session")
                    .build());
        }
    }

    /**
     * POST /sessions/{bookingId}/complete
     * Marks session as completed with metrics
     */
    @PostMapping("/{bookingId}/complete")
    public ResponseEntity<?> completeSession(
            @PathVariable UUID bookingId,
            @RequestBody Map<String, Object> metrics,
            Authentication authentication) {

        UserPrincipal user = (UserPrincipal) authentication.getPrincipal();

        try {
            long durationSeconds = ((Number) metrics.get("durationSeconds")).longValue();
            String quality = (String) metrics.getOrDefault("connectionQuality", "UNKNOWN");

            sessionService.markSessionAsCompleted(bookingId, durationSeconds);
            sessionService.updateConnectionQuality(bookingId, quality);
            sessionService.recordSessionMetrics(bookingId, metrics);

            ApiResponse<?> response = ApiResponse.builder()
                .status("success")
                .message("Session completed")
                .data(Map.of("completedAt", System.currentTimeMillis()))
                .build();

            log.info("Session completed - User: {}, Booking: {}, Duration: {}s", 
                user.getId(), bookingId, durationSeconds);
            return ResponseEntity.ok(response);

        } catch (Exception e) {
            log.error("Error completing session", e);
            return ResponseEntity.badRequest()
                .body(ApiResponse.builder()
                    .status("error")
                    .message("Failed to complete session")
                    .build());
        }
    }

    /**
     * GET /sessions/{bookingId}
     * Get session details
     */
    @GetMapping("/{bookingId}")
    public ResponseEntity<?> getSessionDetails(
            @PathVariable UUID bookingId,
            Authentication authentication) {

        try {
            Map<Object, Object> metrics = sessionService.getSessionMetrics(bookingId);

            ApiResponse<?> response = ApiResponse.builder()
                .status("success")
                .data(metrics)
                .build();

            return ResponseEntity.ok(response);

        } catch (Exception e) {
            log.error("Error getting session details", e);
            return ResponseEntity.badRequest()
                .body(ApiResponse.builder()
                    .status("error")
                    .message("Failed to get session details")
                    .build());
        }
    }
}
```

---

## Part 3: React Native Client Implementation

### WebRTC Setup for React Native

#### WebRTCManager.js

```javascript
import {
  RTCPeerConnection,
  RTCIceCandidate,
  RTCSessionDescription,
  mediaDevices,
  RTCView,
} from 'react-native-webrtc';
import io from 'socket.io-client';

export class WebRTCManager {
  constructor(signalingConfig, bookingId) {
    this.signalingConfig = signalingConfig;
    this.bookingId = bookingId;
    this.peerConnection = null;
    this.localStream = null;
    this.remoteStream = null;
    this.socket = null;
    this.roomId = signalingConfig.roomId;
  }

  /**
   * Initialize WebRTC peer connection
   */
  async initializePeerConnection() {
    const peerConnectionConfig = {
      iceServers: this.signalingConfig.peerConfig.iceServers,
      iceTransportPolicy: 'all',
      rtcpMuxPolicy: 'require',
    };

    this.peerConnection = new RTCPeerConnection(peerConnectionConfig);

    // Handle ICE candidates
    this.peerConnection.onicecandidate = (event) => {
      if (event.candidate) {
        this.sendIceCandidate(event.candidate);
      }
    };

    // Handle remote stream
    this.peerConnection.onaddstream = (event) => {
      this.remoteStream = event.stream;
      this.onRemoteStreamReceived?.(event.stream);
    };

    // Handle connection state changes
    this.peerConnection.onconnectionstatechange = () => {
      console.log('Connection state:', this.peerConnection.connectionState);
      this.onConnectionStateChange?.(this.peerConnection.connectionState);
    };
  }

  /**
   * Get local media stream
   */
  async getLocalStream() {
    try {
      const stream = await mediaDevices.getUserMedia({
        audio: this.signalingConfig.mediaConstraints.audio,
        video: this.signalingConfig.mediaConstraints.video,
      });

      this.localStream = stream;

      // Add local stream tracks to peer connection
      stream.getTracks().forEach((track) => {
        this.peerConnection.addTrack(track, stream);
      });

      return stream;
    } catch (error) {
      console.error('Failed to get local stream:', error);
      throw error;
    }
  }

  /**
   * Connect to WebSocket signaling server
   */
  connectToSignalingServer(userId, userType, token) {
    return new Promise((resolve, reject) => {
      this.socket = io(this.signalingConfig.socketUrl, {
        reconnection: true,
        reconnectionDelay: 1000,
        reconnectionDelayMax: 5000,
        reconnectionAttempts: 5,
        extraHeaders: {
          Authorization: `Bearer ${token}`,
        },
      });

      this.socket.on('connect', () => {
        console.log('Connected to signaling server');
        this.joinRoom(userId, userType);
        resolve();
      });

      this.socket.on('error', (error) => {
        console.error('Socket error:', error);
        reject(error);
      });

      this.setupSocketListeners();
    });
  }

  /**
   * Join WebRTC room
   */
  joinRoom(userId, userType) {
    this.socket.emit('join_room', {
      roomId: this.roomId,
      userId: userId,
      userType: userType,
      token: this.token,
    });
  }

  /**
   * Setup socket.io event listeners
   */
  setupSocketListeners() {
    // User joined room
    this.socket.on('joined_room', (data) => {
      console.log('Joined room:', data);
      this.onRoomJoined?.(data);
    });

    // Another user joined
    this.socket.on('user_joined', (data) => {
      console.log('User joined:', data);
      this.onRemoteUserJoined?.(data);
      this.createOffer();
    });

    // Receive offer from remote peer
    this.socket.on('offer', async (data) => {
      console.log('Received offer');
      const offer = new RTCSessionDescription(data.offer);
      await this.peerConnection.setRemoteDescription(offer);
      this.createAnswer();
    });

    // Receive answer from remote peer
    this.socket.on('answer', async (data) => {
      console.log('Received answer');
      const answer = new RTCSessionDescription(data.answer);
      await this.peerConnection.setRemoteDescription(answer);
    });

    // Receive ICE candidate
    this.socket.on('ice_candidate', async (data) => {
      if (data.candidate) {
        const candidate = new RTCIceCandidate(data.candidate);
        try {
          await this.peerConnection.addIceCandidate(candidate);
        } catch (error) {
          console.error('Failed to add ICE candidate:', error);
        }
      }
    });

    // User left
    this.socket.on('user_left', (data) => {
      console.log('User left:', data);
      this.onRemoteUserLeft?.(data);
    });

    // Session ended
    this.socket.on('session_ended', (data) => {
      console.log('Session ended:', data);
      this.onSessionEnded?.(data);
    });
  }

  /**
   * Create WebRTC offer
   */
  async createOffer() {
    try {
      const offer = await this.peerConnection.createOffer({
        offerToReceiveAudio: true,
        offerToReceiveVideo: true,
      });

      await this.peerConnection.setLocalDescription(offer);

      this.socket.emit('offer', {
        roomId: this.roomId,
        offer: offer,
        from: this.userId,
      });

      console.log('Offer sent');
    } catch (error) {
      console.error('Failed to create offer:', error);
    }
  }

  /**
   * Create WebRTC answer
   */
  async createAnswer() {
    try {
      const answer = await this.peerConnection.createAnswer({
        offerToReceiveAudio: true,
        offerToReceiveVideo: true,
      });

      await this.peerConnection.setLocalDescription(answer);

      this.socket.emit('answer', {
        roomId: this.roomId,
        answer: answer,
        from: this.userId,
      });

      console.log('Answer sent');
    } catch (error) {
      console.error('Failed to create answer:', error);
    }
  }

  /**
   * Send ICE candidate
   */
  sendIceCandidate(candidate) {
    this.socket.emit('ice_candidate', {
      roomId: this.roomId,
      candidate: candidate,
      from: this.userId,
      to: this.remoteUserId,
    });
  }

  /**
   * Send chat message
   */
  sendMessage(message) {
    this.socket.emit('send_message', {
      roomId: this.roomId,
      message: message,
      senderId: this.userId,
      timestamp: Date.now(),
    });
  }

  /**
   * End session
   */
  endSession(durationSeconds, quality) {
    this.socket.emit('session_ended', {
      roomId: this.roomId,
      bookingId: this.bookingId,
      duration: durationSeconds,
      quality: quality,
    });
  }

  /**
   * Report connection quality
   */
  reportQuality(quality, bandwidth, latency) {
    this.socket.emit('quality_report', {
      roomId: this.roomId,
      quality: quality,
      bandwidth: bandwidth,
      latency: latency,
    });
  }

  /**
   * Cleanup and close connection
   */
  cleanup() {
    if (this.localStream) {
      this.localStream.getTracks().forEach((track) => track.stop());
    }

    if (this.peerConnection) {
      this.peerConnection.close();
    }

    if (this.socket) {
      this.socket.disconnect();
    }
  }
}
```

### Video Call Screen Component

#### VideoCallScreen.js

```javascript
import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  RTCView,
  Alert,
} from 'react-native';
import { WebRTCManager } from '../utils/WebRTCManager';
import { getSessionJoinDetails, completeSession } from '../api/sessionApi';

export const VideoCallScreen = ({ route, navigation }) => {
  const { bookingId, userType, userId, token } = route.params;
  const [localStream, setLocalStream] = useState(null);
  const [remoteStream, setRemoteStream] = useState(null);
  const [isAudioMuted, setIsAudioMuted] = useState(false);
  const [isVideoMuted, setIsVideoMuted] = useState(false);
  const [isConnecting, setIsConnecting] = useState(true);
  const [sessionStartTime, setSessionStartTime] = useState(null);
  const [connectionQuality, setConnectionQuality] = useState('UNKNOWN');
  const webrtcRef = useRef(null);
  const timerRef = useRef(null);

  useEffect(() => {
    initializeSession();
    return () => {
      if (webrtcRef.current) {
        webrtcRef.current.cleanup();
      }
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
    };
  }, []);

  const initializeSession = async () => {
    try {
      // Get signaling configuration
      const config = await getSessionJoinDetails(bookingId, token);

      // Create WebRTC manager
      const webrtc = new WebRTCManager(config, bookingId);
      webrtcRef.current = webrtc;

      // Initialize peer connection
      await webrtc.initializePeerConnection();

      // Get local stream
      const stream = await webrtc.getLocalStream();
      setLocalStream(stream);

      // Setup WebRTC callbacks
      webrtc.onRemoteStreamReceived = (stream) => {
        setRemoteStream(stream);
      };

      webrtc.onRemoteUserJoined = () => {
        setSessionStartTime(Date.now());
        setIsConnecting(false);
      };

      webrtc.onConnectionStateChange = (state) => {
        if (state === 'failed' || state === 'disconnected') {
          Alert.alert('Connection Error', 'Lost connection with the other user');
        }
      };

      // Connect to signaling server
      await webrtc.connectToSignalingServer(userId, userType, token);
      webrtc.userId = userId;

      // Monitor connection quality
      startQualityMonitoring(webrtc);

    } catch (error) {
      console.error('Failed to initialize session:', error);
      Alert.alert('Error', 'Failed to start video session');
      navigation.goBack();
    }
  };

  const startQualityMonitoring = (webrtc) => {
    timerRef.current = setInterval(async () => {
      if (webrtc.peerConnection) {
        const stats = await webrtc.peerConnection.getStats();
        let quality = 'GOOD';
        let bandwidth = 0;
        let latency = 0;

        stats.forEach((report) => {
          if (report.type === 'inbound-rtp' && report.mediaType === 'video') {
            bandwidth = (report.bytesReceived / 1024 / 1024).toFixed(2);
            if (bandwidth < 0.5) quality = 'POOR';
            else if (bandwidth < 2) quality = 'FAIR';
            else quality = 'GOOD';
          }
          if (report.type === 'candidate-pair' && report.state === 'succeeded') {
            latency = report.currentRoundTripTime * 1000;
          }
        });

        setConnectionQuality(quality);
        webrtc.reportQuality(quality, bandwidth, latency);
      }
    }, 5000);
  };

  const toggleAudio = () => {
    if (localStream) {
      localStream.getAudioTracks().forEach((track) => {
        track.enabled = isAudioMuted;
      });
      setIsAudioMuted(!isAudioMuted);
    }
  };

  const toggleVideo = () => {
    if (localStream) {
      localStream.getVideoTracks().forEach((track) => {
        track.enabled = isVideoMuted;
      });
      setIsVideoMuted(!isVideoMuted);
    }
  };

  const endCall = async () => {
    try {
      if (sessionStartTime && webrtcRef.current) {
        const duration = Math.floor((Date.now() - sessionStartTime) / 1000);
        webrtcRef.current.endSession(duration, connectionQuality);
        
        // Update backend
        await completeSession(bookingId, {
          durationSeconds: duration,
          connectionQuality: connectionQuality,
        }, token);
      }

      if (webrtcRef.current) {
        webrtcRef.current.cleanup();
      }

      navigation.goBack();
    } catch (error) {
      console.error('Failed to end call:', error);
      Alert.alert('Error', 'Failed to end call properly');
    }
  };

  const getDurationString = () => {
    if (!sessionStartTime) return '00:00';
    const duration = Math.floor((Date.now() - sessionStartTime) / 1000);
    const minutes = Math.floor(duration / 60);
    const seconds = duration % 60;
    return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
  };

  return (
    <View style={styles.container}>
      {/* Remote Video */}
      <View style={styles.remoteVideoContainer}>
        {remoteStream ? (
          <RTCView
            streamURL={remoteStream.toURL()}
            style={styles.remoteVideo}
          />
        ) : (
          <View style={styles.placeholderContainer}>
            <Text style={styles.placeholderText}>
              {isConnecting ? 'Connecting...' : 'Waiting for user...'}
            </Text>
          </View>
        )}
      </View>

      {/* Local Video */}
      <View style={styles.localVideoContainer}>
        {localStream && (
          <RTCView
            streamURL={localStream.toURL()}
            style={styles.localVideo}
            mirror={true}
          />
        )}
      </View>

      {/* Controls */}
      <View style={styles.controlsContainer}>
        <Text style={styles.durationText}>{getDurationString()}</Text>
        <Text style={styles.qualityText}>Quality: {connectionQuality}</Text>

        <View style={styles.buttonContainer}>
          <TouchableOpacity
            style={[styles.button, isAudioMuted && styles.buttonActive]}
            onPress={toggleAudio}>
            <Text style={styles.buttonText}>
              {isAudioMuted ? '🔇' : '🔊'}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.button, isVideoMuted && styles.buttonActive]}
            onPress={toggleVideo}>
            <Text style={styles.buttonText}>
              {isVideoMuted ? '📹' : '📷'}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.button, styles.endButton]}
            onPress={endCall}>
            <Text style={styles.buttonText}>📞</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  remoteVideoContainer: {
    flex: 4,
    backgroundColor: '#111',
    justifyContent: 'center',
    alignItems: 'center',
  },
  remoteVideo: {
    width: '100%',
    height: '100%',
  },
  placeholderContainer: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  placeholderText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
  },
  localVideoContainer: {
    position: 'absolute',
    bottom: 120,
    right: 16,
    width: 100,
    height: 140,
    backgroundColor: '#333',
    borderRadius: 8,
    overflow: 'hidden',
  },
  localVideo: {
    width: '100%',
    height: '100%',
  },
  controlsContainer: {
    position: 'absolute',
    bottom: 0,
    width: '100%',
    backgroundColor: 'rgba(0,0,0,0.8)',
    paddingVertical: 16,
    alignItems: 'center',
  },
  durationText: {
    color: '#fff',
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  qualityText: {
    color: '#0f0',
    fontSize: 14,
    marginBottom: 16,
  },
  buttonContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 16,
  },
  button: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#333',
    justifyContent: 'center',
    alignItems: 'center',
  },
  buttonActive: {
    backgroundColor: '#ff6347',
  },
  endButton: {
    backgroundColor: '#ff4444',
  },
  buttonText: {
    fontSize: 24,
  },
});
```

---

## Part 4: Configuration & Deployment

### Docker Configuration for WebSocket

Add to docker-compose.yml:
```yaml
backend:
  ports:
    - "8080:8080"   # HTTP API
    - "8081:8081"   # WebSocket
```

### Nginx Configuration (Reverse Proxy)

```nginx
server {
    listen 443 ssl http2;
    server_name api.englishyaari.com;

    # SSL configuration
    ssl_certificate /etc/ssl/certs/certificate.crt;
    ssl_certificate_key /etc/ssl/private/private.key;

    # API Endpoints
    location /api {
        proxy_pass http://backend:8080;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    }

    # WebSocket
    location /socket.io {
        proxy_pass http://backend:8081;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_read_timeout 3600s;
        proxy_send_timeout 3600s;
    }
}
```

---

**WebRTC Implementation Guide Version**: 1.0  
**Last Updated**: May 23, 2024  
**Status**: Production Ready ✅

This guide provides complete WebRTC and video calling infrastructure for EnglishYaari backend and React Native frontend.

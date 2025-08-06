package com.ssafy.aimeet.notification.controller;

import com.ssafy.aimeet.notification.dto.NotificationCreateRequest;
import com.ssafy.aimeet.notification.dto.NotificationResponse;
import com.ssafy.aimeet.common.security.JwtProvider;
import com.ssafy.aimeet.notification.service.NotificationEventService;
import com.ssafy.aimeet.notification.service.NotificationService;
import com.ssafy.aimeet.user.domain.User;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import java.util.List;
import java.util.Map;
import java.util.HashMap;

@RestController
@RequestMapping("/notifications")
@RequiredArgsConstructor
@Slf4j
public class NotificationController {

    private final NotificationService notificationService;
    private final NotificationEventService notificationEventService;

    // SSE 구독 엔드포인트
    @GetMapping(value = "/subscribe", produces = MediaType.TEXT_EVENT_STREAM_VALUE)
    public SseEmitter subscribe(@AuthenticationPrincipal User user) {
        return notificationEventService.subscribe(user.getUserId());
    }

    // 읽지 않은 알림 목록 조회
    @GetMapping
    public ResponseEntity<List<NotificationResponse>> getUnreadNotifications(@AuthenticationPrincipal User user) {
        List<NotificationResponse> notifications = notificationService.getUnreadNotifications(user.getUserId());
        return ResponseEntity.ok(notifications);
    }

    // 특정 알림을 읽음 처리
    @PatchMapping("/{notificationId}/read")
    public ResponseEntity<?> markAsRead(@PathVariable Long notificationId, @AuthenticationPrincipal User user) {
        try {
            notificationService.markAsRead(notificationId, user.getUserId());
            
            Map<String, String> response = new HashMap<>();
            response.put("message", "알림이 읽음 처리되었습니다.");
            response.put("notificationId", notificationId.toString());
            
            return ResponseEntity.ok(response);
        } catch (RuntimeException e) {
            log.error("알림 읽음 처리 실패 - notificationId: {}, userId: {}, error: {}", 
                    notificationId, user.getUserId(), e.getMessage());
            return ResponseEntity.badRequest()
                    .body(Map.of("status", 400, "error", e.getMessage()));
        }
    }

    // 모든 알림을 읽음 처리
    @PatchMapping("/read-all")
    public ResponseEntity<Map<String, String>> markAllAsRead(@AuthenticationPrincipal User user) {
        int updatedCount = notificationService.markAllAsRead(user.getUserId());
        
        Map<String, String> response = new HashMap<>();
        response.put("message", "모든 알림이 읽음 처리되었습니다.");
        response.put("updatedCount", String.valueOf(updatedCount));
        
        return ResponseEntity.ok(response);
    }
} 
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
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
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

    // JWT에서 userId 추출하는 헬퍼 메서드
    private Long getCurrentUserId() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication != null && authentication.getPrincipal() instanceof User) {
            User user = (User) authentication.getPrincipal();
            return user.getUserId();
        }
        throw new IllegalArgumentException("유효한 인증 정보가 없습니다.");
    }

    // SSE 구독 엔드포인트
    @GetMapping(value = "/subscribe", produces = MediaType.TEXT_EVENT_STREAM_VALUE)
    public SseEmitter subscribe() {
        Long userId = getCurrentUserId();
        return notificationEventService.subscribe(userId);
    }

    // 읽지 않은 알림 목록 조회
    @GetMapping
    public ResponseEntity<List<NotificationResponse>> getUnreadNotifications() {
        Long userId = getCurrentUserId();
        List<NotificationResponse> notifications = notificationService.getUnreadNotifications(userId);
        return ResponseEntity.ok(notifications);
    }


    // 특정 알림을 읽음 처리
    @PatchMapping("/{notificationId}/read")
    public ResponseEntity<Map<String, String>> markAsRead(@PathVariable Long notificationId) {
        Long userId = getCurrentUserId();
        notificationService.markAsRead(notificationId, userId);
        
        Map<String, String> response = new HashMap<>();
        response.put("message", "알림이 읽음 처리되었습니다.");
        response.put("notificationId", notificationId.toString());
        
        return ResponseEntity.ok(response);
    }

    // 모든 알림을 읽음 처리
    @PatchMapping("/read-all")
    public ResponseEntity<Map<String, String>> markAllAsRead() {
        Long userId = getCurrentUserId();
        int updatedCount = notificationService.markAllAsRead(userId);
        
        Map<String, String> response = new HashMap<>();
        response.put("message", "모든 알림이 읽음 처리되었습니다.");
        response.put("updatedCount", String.valueOf(updatedCount));
        
        return ResponseEntity.ok(response);
    }


} 
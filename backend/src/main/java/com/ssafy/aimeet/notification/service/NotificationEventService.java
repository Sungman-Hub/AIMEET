package com.ssafy.aimeet.notification.service;

import com.ssafy.aimeet.notification.dto.NotificationResponse;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import java.io.IOException;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

@Service
@RequiredArgsConstructor
@Slf4j
public class NotificationEventService {

    private final Map<Long, SseEmitter> emitters = new ConcurrentHashMap<>();

    public SseEmitter subscribe(Long userId) {
        SseEmitter emitter = new SseEmitter(Long.MAX_VALUE);
        
        emitter.onCompletion(() -> {
            log.info("SSE 연결 완료: userId={}", userId);
            emitters.remove(userId);
        });
        
        emitter.onTimeout(() -> {
            log.info("SSE 연결 타임아웃: userId={}", userId);
            emitters.remove(userId);
        });
        
        emitter.onError((ex) -> {
            log.error("SSE 연결 에러: userId={}, error={}", userId, ex.getMessage());
            emitters.remove(userId);
        });

        emitters.put(userId, emitter);
        
        // 연결 성공 메시지 전송
        try {
            emitter.send(SseEmitter.event()
                    .name("connect")
                    .data("SSE 연결이 성공했습니다."));
        } catch (IOException e) {
            log.error("SSE 초기 메시지 전송 실패: userId={}", userId, e);
            emitters.remove(userId);
        }
        
        return emitter;
    }

    public void sendNotificationToUser(Long userId, NotificationResponse notification) {
        SseEmitter emitter = emitters.get(userId);
        if (emitter != null) {
            try {
                emitter.send(SseEmitter.event()
                        .name("notification")
                        .data(notification));
                log.info("알림 전송 성공: userId={}, notificationId={}", userId, notification.getId());
            } catch (IOException e) {
                log.error("알림 전송 실패: userId={}, notificationId={}", userId, notification.getId(), e);
                emitters.remove(userId);
            }
        } else {
            log.debug("사용자가 온라인이 아닙니다: userId={}", userId);
        }
    }

    public void sendNotificationToMultipleUsers(List<Long> userIds, NotificationResponse notification) {
        userIds.forEach(userId -> sendNotificationToUser(userId, notification));
    }

    public void disconnect(Long userId) {
        SseEmitter emitter = emitters.remove(userId);
        if (emitter != null) {
            emitter.complete();
            log.info("SSE 연결 해제: userId={}", userId);
        }
    }
} 
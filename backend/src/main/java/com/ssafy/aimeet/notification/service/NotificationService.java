package com.ssafy.aimeet.notification.service;

import com.ssafy.aimeet.notification.domain.Notification;
import com.ssafy.aimeet.notification.dto.NotificationCreateRequest;
import com.ssafy.aimeet.notification.dto.NotificationResponse;
import com.ssafy.aimeet.notification.repository.NotificationRepository;
import com.ssafy.aimeet.user.domain.User;
import com.ssafy.aimeet.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
@Transactional(readOnly = true)
public class NotificationService {

    private final NotificationRepository notificationRepository;
    private final UserRepository userRepository;
    private final NotificationEventService notificationEventService;

    @Transactional
    public NotificationResponse createNotification(NotificationCreateRequest request) {
        User user = userRepository.findById(request.getUserId())
                .orElseThrow(() -> new IllegalArgumentException("사용자를 찾을 수 없습니다."));

        User sender = null;
        if (request.getSenderId() != null) {
            sender = userRepository.findById(request.getSenderId())
                    .orElse(null);
        }

        Notification notification = Notification.builder()
                .user(user)
                .type(request.getType())
                .message(request.getMessage())
                .teamId(request.getTeamId())
                .meetingId(request.getMeetingId())
                .sender(sender)
                .build();

        Notification savedNotification = notificationRepository.save(notification);
        
        // SSE 이벤트 발송
        notificationEventService.sendNotificationToUser(user.getUserId(), NotificationResponse.from(savedNotification));
        
        return NotificationResponse.from(savedNotification);
    }



    public List<NotificationResponse> getUnreadNotifications(Long userId) {
        List<Notification> notifications = notificationRepository.findUnreadByUserId(userId);
        return notifications.stream()
                .map(NotificationResponse::from)
                .collect(Collectors.toList());
    }

    public long getUnreadCount(Long userId) {
        return notificationRepository.countUnreadByUserId(userId);
    }

    @Transactional
    public void markAsRead(Long notificationId, Long userId) {
        int updatedRows = notificationRepository.markAsReadByIdAndUserId(notificationId, userId);
        
        if (updatedRows == 0) {
            log.error("읽지 않은 알림을 찾을 수 없거나 권한이 없습니다 - notificationId: {}, userId: {}", notificationId, userId);
            throw new RuntimeException("해당 알림을 찾을 수 없거나 이미 읽은 알림입니다.");
        }
        
        log.info("알림 읽음 처리 완료 - notificationId: {}, userId: {}", notificationId, userId);
    }

    @Transactional
    public int markAllAsRead(Long userId) {
        return notificationRepository.markAllAsReadByUserId(userId);
    }


} 
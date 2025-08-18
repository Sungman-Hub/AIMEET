package com.ssafy.aimeet.notification.dto;

import com.ssafy.aimeet.common.enums.NotificationType;
import com.ssafy.aimeet.notification.domain.Notification;
import lombok.Builder;
import lombok.Getter;

import java.time.LocalDateTime;

@Getter
@Builder
public class NotificationResponse {
    private Long id;
    private NotificationType type;
    private String message;
    private boolean isRead;
    private Long teamId;
    private Long meetingId;
    private String senderNickname;
    private LocalDateTime createdAt;

    public static NotificationResponse from(Notification notification) {
        return NotificationResponse.builder()
                .id(notification.getId())
                .type(notification.getType())
                .message(notification.getMessage())
                .isRead(notification.isRead())
                .teamId(notification.getTeamId())
                .meetingId(notification.getMeetingId())
                .senderNickname(notification.getSender() != null ? notification.getSender().getNickname() : null)
                .createdAt(notification.getCreatedAt())
                .build();
    }
} 
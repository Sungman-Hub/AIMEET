package com.ssafy.aimeet.notification.dto;

import com.ssafy.aimeet.common.enums.NotificationType;
import lombok.Builder;
import lombok.Getter;

@Getter
@Builder
public class NotificationCreateRequest {
    private Long userId;
    private NotificationType type;
    private String message;
    private Long teamId;
    private Long meetingId;
    private Long senderId;
} 
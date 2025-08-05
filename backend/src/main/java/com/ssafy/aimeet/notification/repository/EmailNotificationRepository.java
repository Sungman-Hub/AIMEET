package com.ssafy.aimeet.notification.repository;

import com.ssafy.aimeet.notification.domain.EmailNotification;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.Instant;
import java.util.List;

public interface EmailNotificationRepository extends JpaRepository<EmailNotification, Long> {

    // notify_time 이 현재 시각 이전이고, 아직 전송되지 않은 알림 조회
    List<EmailNotification> findByNotifyTimeBeforeAndIsSentFalse(Instant now);
}

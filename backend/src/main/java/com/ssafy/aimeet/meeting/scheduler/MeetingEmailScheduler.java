package com.ssafy.aimeet.meeting.scheduler;

import com.ssafy.aimeet.email.dto.EmailRequest;
import com.ssafy.aimeet.email.service.EmailService;
import com.ssafy.aimeet.notification.domain.EmailNotification;
import com.ssafy.aimeet.notification.repository.EmailNotificationRepository;
import jakarta.transaction.Transactional;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.thymeleaf.context.Context;
import org.thymeleaf.TemplateEngine;

import java.time.Instant;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.List;

@Slf4j
@Component
@RequiredArgsConstructor
public class MeetingEmailScheduler {

    private final EmailNotificationRepository emailNotificationRepository;
    private final EmailService emailService;
    private final TemplateEngine templateEngine;

    @Transactional
    @Scheduled(fixedRate = 60000) // 1분마다 실행
    public void sendUpcomingMeetingEmails() {
        Instant now = Instant.now();
        log.debug("📡 회의 예약 메일 검사 시작 - 현재 시각: {}", now);

        List<EmailNotification> notifications = emailNotificationRepository
                .findByNotifyTimeBeforeAndIsSentFalse(now);

        DateTimeFormatter formatter = DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm")
                .withZone(ZoneId.of("Asia/Seoul")); // KST

        for (EmailNotification notification : notifications) {
            String formattedStartTime = formatter.format(notification.getMeeting().getStartTime());

            try {
                Context context = new Context();
                context.setVariable("title", notification.getMeeting().getTitle());
                context.setVariable("startTime", formattedStartTime);
                context.setVariable("meetingId", notification.getMeeting().getMeetingId());

                String html = templateEngine.process("email/meeting_reminder", context);

                // 메일 발송
                emailService.sendHtmlMail(EmailRequest.builder()
                        .to(notification.getUser().getEmail())
                        .subject("AIMeet - 곧 회의가 시작됩니다.")
                        .content(html)
                        .build());

                // 상태 업데이트
                notification.markAsSent();
                log.info("📨 예약 메일 발송 완료 → {}", notification.getUser().getEmail());

            } catch (Exception e) {
                log.error("❌ 메일 발송 실패: {}", notification.getUser().getEmail(), e);
            }
        }
    }
}

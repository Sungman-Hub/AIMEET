package com.ssafy.aimeet.meeting.service;

import com.ssafy.aimeet.common.enums.EmailTemplate;
import com.ssafy.aimeet.email.dto.EmailRequest;
import com.ssafy.aimeet.email.service.EmailService;
import com.ssafy.aimeet.notification.domain.EmailNotification;
import com.ssafy.aimeet.notification.repository.EmailNotificationRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;
import org.thymeleaf.TemplateEngine;
import org.thymeleaf.context.Context;

import java.time.ZoneId;
import java.time.format.DateTimeFormatter;

@Slf4j
@Component
@RequiredArgsConstructor
public class EmailSenderService {

    private final EmailNotificationRepository emailNotificationRepository;
    private final EmailService emailService;
    private final TemplateEngine templateEngine;

    private static final DateTimeFormatter FORMATTER =
            DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm")
                    .withZone(ZoneId.of("Asia/Seoul"));
    private static final int MAX_RETRY = 5;

    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void sendWithNewTransaction(EmailNotification n) {
        try {
            boolean isReminder = n.getTemplate() == EmailTemplate.MEETING_REMINDER;
            String template = isReminder ? "email/meeting_reminder" : "email/meeting_created";
            String subject  = isReminder ? "AIMeet - 회의 시작 30분 전 알림"
                    : "AIMeet - 새로운 회의가 등록되었습니다.";

            long teamId = n.getMeeting().getTeam().getTeamId(); // 팀 ID 조회

            Context ctx = new Context();
            ctx.setVariable("title", n.getMeeting().getTitle());
            ctx.setVariable("teamName", n.getMeeting().getTeam().getName());
            ctx.setVariable("meetingId", n.getMeeting().getMeetingId());
            ctx.setVariable("teamId", teamId);
            ctx.setVariable("startTime", FORMATTER.format(n.getEventTime()));

            String html = templateEngine.process(template, ctx); // 실제  html을 생성하는 부분

            emailService.sendHtmlMail(EmailRequest.builder()
                    .to(n.getUser().getEmail())
                    .subject(subject)
                    .content(html)
                    .build());

            n.markAsSent();
            emailNotificationRepository.save(n);
            log.info("📨 메일 발송 완료 → {} ({})", n.getUser().getEmail(), n.getTemplate());

        } catch (Exception e) {
            if (n.getRetryCount() < MAX_RETRY) {
                n.increaseRetry();
                emailNotificationRepository.save(n);
                log.warn("⚠️ 메일 발송 재시도 예약: 횟수({}/{})", n.getRetryCount(), MAX_RETRY);
            } else {
                log.error("❌ 메일 발송 최종 실패 (재시도 초과): id={}, email={}", n.getId(), n.getUser().getEmail());
            }
        }
    }
}

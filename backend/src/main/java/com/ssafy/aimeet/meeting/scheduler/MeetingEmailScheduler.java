package com.ssafy.aimeet.meeting.scheduler;

import com.ssafy.aimeet.common.enums.EmailTemplate;
import com.ssafy.aimeet.email.dto.EmailRequest;
import com.ssafy.aimeet.email.service.EmailService;
import com.ssafy.aimeet.notification.domain.EmailNotification;
import com.ssafy.aimeet.notification.repository.EmailNotificationRepository;
import jakarta.transaction.Transactional;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.PageRequest;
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

    private static final int BATCH_SIZE = 200;
    private static final int MAX_RETRY  = 5;

    private final EmailNotificationRepository emailNotificationRepository;
    private final EmailService emailService;
    private final TemplateEngine templateEngine;

    @Transactional
    @Scheduled(fixedRate = 60000) // 1분마다 실행
    public void sendUpcomingMeetingEmails() {
        Instant now = Instant.now();
        log.debug("📡 회의 예약 메일 검사 시작 - 현재 시각: {}", now);

        var formatter = DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm")
                .withZone(ZoneId.of("Asia/Seoul"));

        List<EmailNotification> jobs =
                emailNotificationRepository.findDueWithJoins(now, MAX_RETRY, PageRequest.of(0, BATCH_SIZE));

        if (jobs.isEmpty()) {
            log.debug("📡 예약 메일 없음 - {}", now);
            return;
        }
        log.info("📡 예약 메일 처리 시작: {}건", jobs.size());


        for (EmailNotification n : jobs) {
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
                ctx.setVariable("startTime", formatter.format(n.getEventTime()));

                String html = templateEngine.process(template, ctx);

                emailService.sendHtmlMail(EmailRequest.builder()
                        .to(n.getUser().getEmail())
                        .subject(subject)
                        .content(html)
                        .build());

                n.markAsSent();
                log.info("📨 메일 발송 완료 → {} ({})", n.getUser().getEmail(), n.getTemplate());

            } catch (Exception e) {
                n.increaseRetry();
                log.error("❌ 메일 발송 실패({}/{}): id={}, to={}, 이유={}",
                        n.getRetryCount(), MAX_RETRY, n.getId(), n.getUser().getEmail(), e.getMessage(), e);
            }
        }
    }
}

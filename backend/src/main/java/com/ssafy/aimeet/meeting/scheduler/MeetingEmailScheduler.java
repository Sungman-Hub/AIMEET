package com.ssafy.aimeet.meeting.scheduler;

import com.ssafy.aimeet.meeting.service.EmailSenderService;
import com.ssafy.aimeet.notification.domain.EmailNotification;
import com.ssafy.aimeet.notification.repository.EmailNotificationRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.PageRequest;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;

@Slf4j
@Component
@RequiredArgsConstructor
public class MeetingEmailScheduler {

    private static final int BATCH_SIZE = 200;
    private static final int MAX_RETRY  = 5;

    private final EmailNotificationRepository emailNotificationRepository;
    private final EmailSenderService emailSenderService;

    @Transactional
    @Scheduled(fixedRate = 60000) // 1분마다 실행
    public void sendUpcomingMeetingEmails() {
        Instant now = Instant.now();
        log.debug("📡 회의 예약 메일 검사 시작 - 현재 시각: {}", now);

        List<EmailNotification> jobs =
                emailNotificationRepository.findDueWithJoins(now, MAX_RETRY, PageRequest.of(0, BATCH_SIZE));

        if (jobs.isEmpty()) {
            log.debug("📡 예약 메일 없음 - {}", now);
            return;
        }
        log.info("📡 예약 메일 처리 시작: {}건", jobs.size());

        for (EmailNotification n : jobs) {
            emailSenderService.sendWithNewTransaction(n);
        }
    }
}

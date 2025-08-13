package com.ssafy.aimeet.meeting.scheduler;

import com.ssafy.aimeet.common.enums.MemberStatus;
import com.ssafy.aimeet.common.enums.NotificationType;
import com.ssafy.aimeet.meeting.domain.Meeting;
import com.ssafy.aimeet.meeting.repository.MeetingRepository;
import com.ssafy.aimeet.notification.dto.NotificationCreateRequest;
import com.ssafy.aimeet.notification.service.NotificationService;
import com.ssafy.aimeet.team.domain.TeamMember;
import com.ssafy.aimeet.team.repository.TeamMemberRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ConcurrentMap;

@Slf4j
@Component
@RequiredArgsConstructor
public class MeetingNotificationScheduler {

    private final MeetingRepository meetingRepository;
    private final TeamMemberRepository teamMemberRepository;
    private final NotificationService notificationService;

    // 중복 알림 방지를 위한 캐시 (미팅 ID -> 알림 전송 여부)
    private final ConcurrentMap<Long, Boolean> notificationSentCache = new ConcurrentHashMap<>();

    /**
     * 미팅 시작 5분 전에 팀원들에게 알림 전송
     */
    @Transactional
    @Scheduled(fixedRate = 60000) // 1분마다 실행
    public void sendMeetingReminderNotifications() {
        Instant now = Instant.now();
        Instant fiveMinutesFromNow = now.plus(5, ChronoUnit.MINUTES);
        
        log.info("미팅 알림 검사 시작 - 현재 시각: {}, 5분 후: {}", now, fiveMinutesFromNow);

        try {
            // 모든 미팅을 조회하고 시간 범위로 필터링
            List<Meeting> allMeetings = meetingRepository.findAll();
            List<Meeting> upcomingMeetings = allMeetings.stream()
                    .filter(meeting -> {
                        Instant startTime = meeting.getStartTime();
                        return startTime.isAfter(now) && startTime.isBefore(fiveMinutesFromNow);
                    })
                    .toList();
            
            log.info("5분 후 시작 예정 미팅 수: {}", upcomingMeetings.size());

            for (Meeting meeting : upcomingMeetings) {
                // 이미 알림을 보낸 미팅인지 확인
                if (!notificationSentCache.containsKey(meeting.getMeetingId())) {
                    sendMeetingReminderToTeamMembers(meeting);
                    // 알림 전송 완료 표시
                    notificationSentCache.put(meeting.getMeetingId(), true);
                } else {
                    log.debug("이미 알림을 보낸 미팅입니다 - 미팅 ID: {}", meeting.getMeetingId());
                }
            }

            // 캐시 정리 (1시간 전 미팅들은 캐시에서 제거)
            cleanupCache(now);

        } catch (Exception e) {
            log.error("미팅 알림 전송 중 오류 발생", e);
        }
    }

    /**
     * 특정 미팅의 팀원들에게 알림 전송
     */
    private void sendMeetingReminderToTeamMembers(Meeting meeting) {
        log.info("미팅 알림 전송 시작 - 미팅 ID: {}, 팀 ID: {}, 제목: {}", 
                meeting.getMeetingId(), meeting.getTeam().getTeamId(), meeting.getTitle());

        try {
            // 팀의 모든 ACCEPTED 멤버 조회
            List<TeamMember> teamMembers = teamMemberRepository.findByTeamAndStatus(
                    meeting.getTeam(), MemberStatus.ACCEPTED);

            log.info("팀 멤버 수: {}", teamMembers.size());

            // 각 팀원에게 알림 전송
            for (TeamMember member : teamMembers) {
                try {
                    // 알림 메시지 포맷: "[{팀 이름}] {시간}에 회의가 시작됩니다."
                    String teamName = meeting.getTeam().getName();
                    Instant startTime = meeting.getStartTime();
                    String formattedTime = startTime == null
                            ? ""
                            : DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm")
                                .withZone(ZoneId.systemDefault())
                                .format(startTime);
                    String message = String.format("[%s] %s에 회의가 시작됩니다.", teamName, formattedTime);

                    NotificationCreateRequest notificationRequest = NotificationCreateRequest.builder()
                            .userId(member.getUser().getUserId())
                            .type(NotificationType.MEETING_REMINDER)
                            .message(message)
                            .teamId(meeting.getTeam().getTeamId())
                            .meetingId(meeting.getMeetingId())
                            .senderId(null) // 시스템 알림이므로 발신자 없음
                            .build();

                    notificationService.createNotification(notificationRequest);
                    
                    log.info("미팅 알림 전송 완료 - 수신자: {}, 미팅: {}", 
                            member.getUser().getNickname(), meeting.getTitle());

                } catch (Exception e) {
                    log.error("개별 미팅 알림 전송 실패 - 수신자: {}, 미팅: {}, 오류: {}", 
                            member.getUser().getNickname(), meeting.getTitle(), e.getMessage());
                }
            }

            log.info("미팅 알림 전송 완료 - 미팅 ID: {}, 알림 수신자 수: {}", 
                    meeting.getMeetingId(), teamMembers.size());

        } catch (Exception e) {
            log.error("미팅 알림 전송 실패 - 미팅 ID: {}, 오류: {}", meeting.getMeetingId(), e.getMessage());
        }
    }

    /**
     * 캐시 정리 (1시간 전 미팅들은 캐시에서 제거)
     */
    private void cleanupCache(Instant now) {
        Instant oneHourAgo = now.minus(1, ChronoUnit.HOURS);
        
        notificationSentCache.entrySet().removeIf(entry -> {
            // 미팅 ID로 미팅 정보를 조회하여 시작 시간 확인
            try {
                Meeting meeting = meetingRepository.findById(entry.getKey()).orElse(null);
                if (meeting != null && meeting.getStartTime().isBefore(oneHourAgo)) {
                    log.debug("캐시에서 제거 - 미팅 ID: {}, 시작 시간: {}", 
                            meeting.getMeetingId(), meeting.getStartTime());
                    return true;
                }
            } catch (Exception e) {
                log.warn("캐시 정리 중 오류 - 미팅 ID: {}", entry.getKey(), e);
            }
            return false;
        });
    }
} 
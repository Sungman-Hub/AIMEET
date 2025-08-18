package com.ssafy.aimeet.stt.service;

import com.ssafy.aimeet.meeting.domain.Meeting;
import com.ssafy.aimeet.meeting.repository.MeetingRepository;
import com.ssafy.aimeet.stt.domain.SttLog;
import com.ssafy.aimeet.stt.dto.STTTextRequest;
import com.ssafy.aimeet.stt.repository.STTRepository;
import com.ssafy.aimeet.team.domain.Team;
import com.ssafy.aimeet.team.repository.TeamMemberRepository;
import com.ssafy.aimeet.user.domain.User;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;

import java.time.*;
import java.time.temporal.ChronoUnit;
import java.util.*;

@Slf4j
@Service
@RequiredArgsConstructor
public class STTService {

    private final STTRepository sttRepository;
    private final MeetingRepository meetingRepository;
    private final TeamMemberRepository teamMemberRepository;

    public boolean saveSTTText(STTTextRequest request, User user) {
        Optional<Meeting> meeting = meetingRepository.findById(request.getMeetingId());
        if (meeting.isEmpty()) {
            log.info("미팅 ID: {} - 없음", request.getMeetingId());
            return false;
        }

        Meeting meet = meeting.get();
        Team team = meet.getTeam();

        // 팀원 여부 확인
        boolean isTeamMember = teamMemberRepository.existsByTeamAndUserAndAccepted(team, user);
        if (!isTeamMember) {
            log.warn("STT 저장 실패 - 유저 {} 는 팀 {} 의 수락된 멤버가 아님", user.getUserId(), team.getTeamId());
            return false;
        }

        // KST → UTC 변환
        Instant start = meet.getStartTime();
        Instant end = meet.getEndTime();
        Instant now = Instant.now();

        // 미팅 시간에만 전송하도록 막음
        if (now.isBefore(start) || !now.isBefore(end)) {
            log.warn("STT 저장 실패 - 미팅 시간이 아님 : 시작 시간 {}, 미팅 끝 시간 {}, 현재 시간 {}", start, end, now);
            return false;
        }

        // 미팅에서 녹음 중이 아니면 막음
        if(!meet.isRecording()) {
            log.warn("STT 저장 실패 - 미팅 ID: {}가 녹음 중이 아님", meet.getMeetingId());
            return false;
        }

        SttLog stt = SttLog.builder()
                .meeting(meet)
                .user(user)
                .sttText(request.getSttText())
                .build();

        sttRepository.save(stt);
        log.info("STT 전송 완료. 미팅 ID: {}, 유저 ID: {},", request.getMeetingId(), user.getUserId());
        return true;
    }

    // 매일 새벽 3시에 30일 지난 stt log 삭제
    @Scheduled(cron = "0 0 3 * * ?")
    public void deleteOldSttLogs() {
        Instant cutoff = Instant.now().minus(30, ChronoUnit.DAYS);
        List<SttLog> oldLogs = sttRepository.findByCreatedAtBefore(cutoff);

        if (oldLogs.isEmpty()) {
            log.info("STT 로그 없어 삭제 불가");
            return;
        }

        sttRepository.deleteAll(oldLogs);
        log.info("{}개의 STT 로그 삭제 완료", oldLogs.size());
    }
}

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
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.time.ZoneId;
import java.time.ZonedDateTime;
import java.util.Optional;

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

}

package com.ssafy.aimeet.meeting.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.ssafy.aimeet.meeting.domain.Meeting;
import com.ssafy.aimeet.meeting.dto.MeetingResponse;
import com.ssafy.aimeet.meeting.repository.MeetingRepository;
import com.ssafy.aimeet.stt.domain.SttLog;
import com.ssafy.aimeet.stt.repository.STTRepository;
import com.ssafy.aimeet.team.domain.Team;
import com.ssafy.aimeet.team.repository.TeamMemberRepository;
import com.ssafy.aimeet.user.domain.User;
import com.ssafy.aimeet.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.*;

@Slf4j
@Service
@RequiredArgsConstructor
public class MeetingSummaryService {

    private final STTRepository sttRepository;
    private final MeetingRepository meetingRepository;
    private final UserRepository userRepository;
    private final TeamMemberRepository teamMemberRepository;
    private final ClaudeClient claudeClient;
    private final ObjectMapper objectMapper;

    @Transactional
    public Optional<MeetingResponse> summarizeMeeting(Long meetingId, User user) {
        Optional<Meeting> optionalMeeting = meetingRepository.findById(meetingId);
        if (optionalMeeting.isEmpty()) return Optional.empty();
        Meeting meeting = optionalMeeting.get();

        // 팀원 권한 확인
        if (!teamMemberRepository.existsByTeamAndUserAndAccepted(meeting.getTeam(), user)) return Optional.empty();

        // 회의 로그 구성
        List<SttLog> logs = sttRepository.findByMeetingOrderByCreatedAtAsc(meeting);
        List<String> nicknames = logs.stream()
                .map(log -> userRepository.findById(log.getUser().getUserId())
                        .map(User::getNickname).orElse("알 수 없는 사용자"))
                .distinct()
                .toList();

        StringBuilder builder = new StringBuilder();
        builder.append("[회의 제목: ").append(meeting.getTitle()).append("]\n")
                .append("[회의 일시: ").append(meeting.getStartTime()).append(" ~ ").append(meeting.getEndTime()).append("]\n")
                .append("[팀 유형: ").append(meeting.getTeam().getCategory()).append("]\n")
                .append("[참석자: ").append(String.join(", ", nicknames)).append("]\n\n")
                .append("[로그]\n");

        for (SttLog log : logs) {
            String nickname = userRepository.findById(log.getUser().getUserId())
                    .map(User::getNickname).orElse("알 수 없음");
            builder.append(nickname).append(": ").append(log.getSttText()).append("\n");
        }

        // 프롬프트 구성
        String instruction = """
            당신은 숙련된 회의 요약 전문가입니다. 아래 회의 발언 로그를 요약해 주세요.

            요약에는 다음 항목을 포함하세요:
            1. 회의 주제 (한 문장)
            2. 주요 논의 (3~5 항목)
            3. 결정된 사항과 후속 조치
            4. (선택) 회의 분위기
            """;

        String meetingText = builder.toString();

        try {
            log.info("요약 요청 프롬프트 (chars): {}", instruction.length() + meetingText.length());

            String summary = claudeClient.summarize(instruction, meetingText);
            meeting.updateSummary(summary);
            meetingRepository.save(meeting);

            return Optional.of(MeetingResponse.from(meeting));

        } catch (Exception e) {
            log.error("회의 요약 실패", e);
            return Optional.empty();
        }
    }
}

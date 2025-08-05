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
        StringBuilder builder = new StringBuilder();
        builder.append("[회의 제목: ").append(meeting.getTitle()).append("]\n")
                .append("[회의 일시: ").append(meeting.getStartTime()).append(" ~ ").append(meeting.getEndTime()).append("]\n")
                .append("[팀 유형: ").append(meeting.getTeam().getCategory()).append("]\n")
                .append("[로그]\n");

        for (SttLog log : logs) {
            String nickname = userRepository.findById(log.getUser().getUserId())
                    .map(User::getNickname).orElse("알 수 없음");
            builder.append(nickname).append(": ").append(log.getSttText()).append("\n");
        }

        // 프롬프트 구성
        String instruction = """
            당신은 숙련된 회의 요약 전문가입니다. 아래 회의 발언 로그를 요약해 주세요.
            
            - 이 회의 로그는 음성 인식(STT)을 통해 텍스트로 변환된 것으로, 일부 발화 내용이 왜곡되었거나 불완전할 수 있습니다. 맥락을 고려해 왜곡된 표현을 보완하거나 올바르게 추정하여 요약해 주세요.
            - 의미 없는 감탄사나 반복 표현은 제외하고 핵심만 요약해 주세요.
            - 요약 분량은 1000자 이내로 제한해 주세요.
            
            요약은 다음 4가지 항목으로 나눠서 작성해 주세요:
            1. 회의 주제 (한 문장)
            2. 주요 논의 (3~5 항목)
            3. 주요 결정사항과 다음 단계
            4. (선택) 회의의 전반적 분위기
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

package com.ssafy.aimeet.meeting.service;

import com.ssafy.aimeet.meeting.dto.MeetingListResponse;
import com.ssafy.aimeet.meeting.dto.MeetingUpdateRequest;
import com.ssafy.aimeet.user.domain.User;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import com.ssafy.aimeet.meeting.domain.Meeting;
import com.ssafy.aimeet.meeting.dto.MeetingCreateRequest;
import com.ssafy.aimeet.meeting.dto.MeetingResponse;
import com.ssafy.aimeet.meeting.repository.MeetingRepository;
import com.ssafy.aimeet.user.repository.UserRepository;
import com.ssafy.aimeet.team.repository.TeamRepository;
import com.ssafy.aimeet.team.domain.Team;
import org.springframework.transaction.annotation.Transactional;
import lombok.extern.slf4j.Slf4j;

import java.util.Optional;


import java.time.*;
import java.util.*;

@Slf4j
@Service
@RequiredArgsConstructor
public class MeetingService {

    private final MeetingRepository meetingRepository;
    private final UserRepository userRepository;
    private final TeamRepository teamRepository;

    // 미팅 생성
    @Transactional
    public Optional<Long> createMeeting(MeetingCreateRequest request) {
        Instant start = request.getStartTime();
        Instant end = request.getEndTime();
        Instant now = Instant.now();

        // 미팅 시작 시간이 현재보다 이전이면 실패
        if (start.isBefore(now)) {
            log.warn("미팅 생성 실패 - startTime: {}", start);
            return Optional.empty();
        }

        // 종료 시간이 시작 시간보다 이전이면 실패
        if (end.isBefore(start)) {
            log.warn("미팅 생성 실패 - startTime: {}, endTime: {}", start, end);
            return Optional.empty();
        }

        Optional<User> creatorTmp = userRepository.findById(request.getCreatorId());
        if (creatorTmp.isEmpty())
            return Optional.empty();
        User creator = creatorTmp.get();
        Optional<Team> teamTmp = teamRepository.findById(request.getTeamId());
        if (teamTmp.isEmpty())
            return Optional.empty();
        Team team = teamTmp.get();

        Meeting meeting = Meeting.builder()
                .creator(creator)
                .team(team)
                .title(request.getTitle())
                .isRecording(false)
                .startTime(request.getStartTime())
                .endTime(request.getEndTime())
                .summary(null)
                .build();

        Meeting savedMeeting = meetingRepository.save(meeting);
        log.info("미팅 생성 완료. 미팅 ID: {}, 팀 ID: {}, 생성자 ID: {}",
                savedMeeting.getMeetingId(), savedMeeting.getTeam().getTeamId(), savedMeeting.getCreator().getUserId());

        return Optional.of(savedMeeting.getMeetingId());
    }

    // 미팅 정보 상세 조회
    @Transactional(readOnly = true)
    public Optional<MeetingResponse> getMeeting(Long meetingId) {
        // 미팅을 찾을 수 없을 시 null 반환
        return meetingRepository.findById(meetingId)
                .map(this::toResponse);
    }

    // 미팅 정보 목록 조회
    @Transactional(readOnly = true)
    public List<MeetingListResponse> getMeetingsByTeam(Long teamId) {
        Team team = teamRepository.findById(teamId).orElseThrow();
        List<Meeting> meetings = meetingRepository.findByTeamOrderByStartTimeAsc(team); // startTime 기준 오름차순 정렬
        List<MeetingListResponse> responseList = new ArrayList<>();

        for (Meeting meeting : meetings) {
            responseList.add(toListResponse(meeting));
        }

        return responseList;
    }

    // 미팅 종료
    @Transactional
    public boolean endMeeting(Long meetingId, String summary) {
        Optional<Meeting> optionalMeeting = meetingRepository.findById(meetingId);
        // 미팅을 찾을 수 없을 시 false 반환
        if (optionalMeeting.isEmpty())
            return false;

        Meeting meeting = optionalMeeting.get();
        meeting.updateEndTime(Instant.now());
        
        // TODO: STT 결과 통합, 요약 요청, 출석 로그 계산해서 출석 테이블에 insert
        meeting.updateSummary(summary);
        log.info("미팅 종료 완료. 미팅 ID: {}", meetingId);
        return true;
    }

    // 미팅 수정
    @Transactional
    public boolean updateMeeting(Long meetingId, Long userId, MeetingUpdateRequest request) {
        Optional<Meeting> optionalMeeting = meetingRepository.findById(meetingId);
        // 미팅을 찾을 수 없을 시 false 반환
        if (optionalMeeting.isEmpty())
            return false;
        Meeting meeting = optionalMeeting.get();

        // 팀장/미팅 생성자 권한 확인
        Optional<Team> optionalTeam = teamRepository.findByIdWithLeader(meeting.getTeam().getTeamId());
        boolean isTeamLeader = optionalTeam
                .map(team -> team.getLeader().getUserId().equals(userId))
                .orElse(false);
        if (!meeting.getCreator().getUserId().equals(userId) && !isTeamLeader) {
            return false;
        }

        // 미팅 시작 시 수정 불가
        if (meeting.getStartTime().isBefore(Instant.now()))
            return false;

        if (request.getTitle() != null)
            meeting.updateTitle(request.getTitle());
        if (request.getStartTime() != null)
            meeting.updateStartTime(request.getStartTime());
        if (request.getEndTime() != null)
            meeting.updateEndTime(request.getEndTime());
        if (request.getSummary() != null)
            meeting.updateSummary(request.getSummary());
        log.info("미팅 정보 수정 완료. 미팅 ID: {}, 수정자 ID: {}", meetingId, userId);
        return true;
    }


    // 미팅 삭제
    @Transactional
    public boolean deleteMeeting(Long meetingId, Long userId) {
        Optional<Meeting> optionalMeeting = meetingRepository.findById(meetingId);

        // 미팅을 찾을 수 없을 시 false 반환
        if (optionalMeeting.isEmpty())
            return false;

        Meeting meeting = optionalMeeting.get();

        // 미팅 시작 시 삭제 불가
        if (meeting.getStartTime().isBefore(Instant.now()))
            return false;

        // 팀장/미팅 생성자 권한 확인
        Optional<Team> optionalTeam = teamRepository.findByIdWithLeader(meeting.getTeam().getTeamId());
        boolean isTeamLeader = optionalTeam
                .map(team -> team.getLeader().getUserId().equals(userId))
                .orElse(false);
        if (!meeting.getCreator().getUserId().equals(userId) && !isTeamLeader) {
            return false;
        }

        meetingRepository.deleteById(meetingId);

        log.info("미팅 삭제 완료. 미팅 ID: {}, 삭제자 ID: {}", meetingId, userId);

        return true;
    }

    // 응답
    private MeetingResponse toResponse(Meeting meeting) {
        String creatorName = userRepository.findById(meeting.getCreator().getUserId())
                .map(User::getNickname)
                .orElse("Unknown");
        // List<AttendanceDto> attendanceDtoList = attendanceRepository.findByMeetingId(meeting.getMeetingId()). ...
        return MeetingResponse.builder()
                .meetingId(meeting.getMeetingId())
                .creatorId(meeting.getCreator().getUserId())
                .creatorName(creatorName)
                .teamId(meeting.getTeam().getTeamId())
                .title(meeting.getTitle())
                .isRecording(meeting.isRecording())
                .startTime(meeting.getStartTime())
                .endTime(meeting.getEndTime())
                .createdAt(meeting.getCreatedAt())
                .summary(meeting.getSummary())
                // .attendance(attendanceDtoList)
                .build();
    }

    // 응답
    private MeetingListResponse toListResponse(Meeting meeting) {
        String creatorName = userRepository.findById(meeting.getCreator().getUserId())
                .map(User::getNickname)
                .orElse("Unknown");
        return MeetingListResponse.builder()
                .meetingId(meeting.getMeetingId())
                .creatorId(meeting.getCreator().getUserId())
                .creatorName(creatorName)
                .teamId(meeting.getTeam().getTeamId())
                .title(meeting.getTitle())
                .startTime(meeting.getStartTime())
                .endTime(meeting.getEndTime())
                .createdAt(meeting.getCreatedAt())
                .build();
    }
}

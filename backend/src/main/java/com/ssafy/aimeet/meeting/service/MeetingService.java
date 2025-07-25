package com.ssafy.aimeet.meeting.service;

import com.ssafy.aimeet.meeting.dto.MeetingListResponse;
import com.ssafy.aimeet.meeting.dto.MeetingUpdateRequest;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import com.ssafy.aimeet.meeting.domain.Meeting;
import com.ssafy.aimeet.meeting.dto.MeetingCreateRequest;
import com.ssafy.aimeet.meeting.dto.MeetingResponse;
import com.ssafy.aimeet.meeting.repository.MeetingRepository;
import jakarta.persistence.EntityNotFoundException;

import java.time.*;
import java.util.*;

@Service
@RequiredArgsConstructor
public class MeetingService {

    private final MeetingRepository meetingRepository;
    // private final UserService userService;

    // 미팅 생성하고 meeting_id 반환
    public Long createMeeting(MeetingCreateRequest request) {
        Meeting meeting = Meeting.builder()
                .creatorId(request.getCreatorId())
                .teamId(request.getTeamId())
                .title(request.getTitle())
                .isRecording(false)
                .startTime(request.getStartTime())
                .endTime(request.getEndTime())
                .summary(null)
                .build();

        return meetingRepository.save(meeting).getMeetingId();
    }

    // 미팅 정보 상세 조회
    public MeetingResponse getMeeting(Long meetingId) {
        Meeting meeting = meetingRepository.findById(meetingId)
                .orElseThrow(() -> new EntityNotFoundException("회의를 찾을 수 없습니다."));
        return toResponse(meeting);
    }

    // 미팅 정보 목록 조회
    public List<MeetingListResponse> getMeetingsByTeam(Long teamId) {
        List<Meeting> meetings = meetingRepository.findByTeamId(teamId);
        List<MeetingListResponse> responseList = new ArrayList<>();

        for (Meeting meeting : meetings) {
            responseList.add(toListResponse(meeting));
        }

        return responseList;
    }

    // 미팅 종료
    public void endMeeting(Long meetingId, String summary) {
        Meeting meeting = meetingRepository.findById(meetingId)
                .orElseThrow(() -> new EntityNotFoundException("회의를 찾을 수 없습니다."));
        meeting.updateEndTime(Instant.now());
        meeting.updateSummary(summary);
    }

    // 미팅 수정
    public void updateMeeting(Long meetingId, MeetingUpdateRequest request) {
        Meeting meeting = meetingRepository.findById(meetingId)
                .orElseThrow(() -> new EntityNotFoundException("회의를 찾을 수 없습니다."));

        if (meeting.getStartTime().isBefore(Instant.now())) {
            throw new IllegalStateException("이미 시작된 회의는 수정할 수 없습니다.");
        }

        if (request.getTitle() != null)
            meeting.updateTitle(request.getTitle());

        if (request.getStartTime() != null)
            meeting.updateStartTime(request.getStartTime());

        if (request.getEndTime() != null)
            meeting.updateEndTime(request.getEndTime());

        if (request.getSummary() != null)
            meeting.updateSummary(request.getSummary());
    }


    // 미팅 삭제
    public void deleteMeeting(Long meetingId) {
        Meeting meeting = meetingRepository.findById(meetingId)
                .orElseThrow(() -> new EntityNotFoundException("회의를 찾을 수 없습니다."));

        if (meeting.getStartTime().isBefore(Instant.now())) {
            throw new IllegalStateException("이미 시작된 회의는 삭제할 수 없습니다.");
        }

        meetingRepository.deleteById(meetingId);
    }

    // 응답
    private MeetingResponse toResponse(Meeting meeting) {
        // String creatorName = userService.getUserNameById(meeting.getCreatorId());
        // List<AttendacneDto> attendanceDtoList = attendanceRepository.findByMeetingId(meeting.getMeetingId()). ...
        return MeetingResponse.builder()
                .meetingId(meeting.getMeetingId())
                .creatorId(meeting.getCreatorId())
                // .creatorName(creatorName)
                .teamId(meeting.getTeamId())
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
        //     String creatorName = userService.getUserNameById(meeting.getCreatorId());
        return MeetingListResponse.builder()
                .meetingId(meeting.getMeetingId())
                .creatorId(meeting.getCreatorId())
                // .creatorName(creatorName)
                .teamId(meeting.getTeamId())
                .title(meeting.getTitle())
                .startTime(meeting.getStartTime())
                .endTime(meeting.getEndTime())
                .createdAt(meeting.getCreatedAt())
                .build();
    }
}

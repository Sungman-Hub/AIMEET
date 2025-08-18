package com.ssafy.aimeet.meeting.dto;

import com.fasterxml.jackson.annotation.JsonFormat;
import com.fasterxml.jackson.databind.PropertyNamingStrategies;
import com.fasterxml.jackson.databind.annotation.JsonNaming;
import com.ssafy.aimeet.attendance.dto.AttendanceResponse;
import com.ssafy.aimeet.common.enums.MeetingStatus;
import com.ssafy.aimeet.meeting.domain.Meeting;
import lombok.*;

import java.time.Instant;
import java.util.List;

@Getter
@Builder
@JsonNaming(PropertyNamingStrategies.SnakeCaseStrategy.class)
public class MeetingResponse {
    private Long meetingId;

    private Long creatorId;
    private String creatorName;
    private Long teamId;

    private String title;
    private boolean isRecording;

    // 회의 상태 (SCHEDULED / OPEN / CLOSED)
    private MeetingStatus meetingStatus;

    @JsonFormat(shape = JsonFormat.Shape.STRING, pattern = "yyyy-MM-dd'T'HH:mm:ss'Z'", timezone = "UTC")
    private Instant startTime;
    @JsonFormat(shape = JsonFormat.Shape.STRING, pattern = "yyyy-MM-dd'T'HH:mm:ss'Z'", timezone = "UTC")
    private Instant endTime;
    @JsonFormat(shape = JsonFormat.Shape.STRING, pattern = "yyyy-MM-dd'T'HH:mm:ss'Z'", timezone = "UTC")
    private Instant createdAt;
    private String summary;

    private List<AttendanceResponse> attendance;

    public static MeetingResponse from(Meeting meeting, List<AttendanceResponse> attendanceList) {
        return MeetingResponse.builder()
                .meetingId(meeting.getMeetingId())
                .creatorId(meeting.getCreator().getUserId())
                .creatorName(meeting.getCreator().getNickname())
                .teamId(meeting.getTeam().getTeamId())
                .title(meeting.getTitle())
                .isRecording(meeting.isRecording())
                .meetingStatus(meeting.getMeetingStatus())
                .startTime(meeting.getStartTime())
                .endTime(meeting.getEndTime())
                .createdAt(meeting.getCreatedAt())
                .summary(meeting.getSummary())
                .attendance(attendanceList)
                .build();
    }

    public static MeetingResponse from(Meeting meeting) {
        return from(meeting, List.of()); // 출석 빈 리스트 전달
    }
}

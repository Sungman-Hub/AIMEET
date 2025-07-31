package com.ssafy.aimeet.meeting.dto;

import com.ssafy.aimeet.meeting.domain.Meeting;
import lombok.*;

import java.time.Instant;

@Getter
@Builder
public class MeetingResponse {
    private Long meetingId;

    private Long creatorId;
    private String creatorName;
    private Long teamId;

    private String title;
    private boolean isRecording;
    private Instant startTime;
    private Instant endTime;
    private Instant createdAt;
    private String summary;

//    private List<AttendanceDto> attendance;

    public static MeetingResponse from(Meeting meeting) { //  , List<AttendanceDto> attendance) {
        return MeetingResponse.builder()
                .meetingId(meeting.getMeetingId())
                .creatorId(meeting.getCreator().getUserId())
                .creatorName(meeting.getCreator().getNickname())
                .teamId(meeting.getTeam().getTeamId())
                .title(meeting.getTitle())
                .isRecording(meeting.isRecording())
                .startTime(meeting.getStartTime())
                .endTime(meeting.getEndTime())
                .createdAt(meeting.getCreatedAt())
                .summary(meeting.getSummary())
                //  .attendance(attendance)
                .build();
    }
}

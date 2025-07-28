package com.ssafy.aimeet.meeting.dto;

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
}

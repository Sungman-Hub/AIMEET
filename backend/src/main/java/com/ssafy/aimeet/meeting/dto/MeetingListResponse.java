package com.ssafy.aimeet.meeting.dto;

import lombok.*;

import java.time.Instant;

@Getter
@Builder
public class MeetingListResponse {
    private Long meetingId;

    private Long creatorId;
    private String creatorName;
    private Long teamId;

    private String title;
    private Instant startTime;
    private Instant endTime;
    private Instant createdAt;
}

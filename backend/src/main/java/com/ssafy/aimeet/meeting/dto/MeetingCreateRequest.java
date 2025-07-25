package com.ssafy.aimeet.meeting.dto;

import lombok.*;

import java.time.Instant;

@Getter
@NoArgsConstructor
public class MeetingCreateRequest {
    private Long creatorId;
    private Long teamId;

    private String title;
    private Instant startTime;
    private Instant endTime;
}

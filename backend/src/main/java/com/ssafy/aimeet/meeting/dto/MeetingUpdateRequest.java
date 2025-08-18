package com.ssafy.aimeet.meeting.dto;

import lombok.*;
import java.time.Instant;

@Getter
@NoArgsConstructor
public class MeetingUpdateRequest {
    private String title;
    private Instant startTime;
    private Instant endTime;
    private String summary;
    private Boolean isRecording;
}
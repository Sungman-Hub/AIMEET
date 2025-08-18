// 출석자 한 명 정보
package com.ssafy.aimeet.meeting.dto;

import com.fasterxml.jackson.databind.PropertyNamingStrategies;
import com.fasterxml.jackson.databind.annotation.JsonNaming;
import lombok.Builder;

@Builder
@JsonNaming(PropertyNamingStrategies.SnakeCaseStrategy.class)
public record AttendeeDto(
        Long userId,
        String nickname,
        String profileImage,
        String attendanceStatus // PRESENT, LATE 등
) {}

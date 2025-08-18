package com.ssafy.aimeet.attendance.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotNull;

import java.time.Instant;

@Schema(description = "출석 로그 요청 DTO")
public record AttendanceLogRequest(

        @Schema(description = "회의 ID", example = "1")
        @NotNull
        Long meetingId,

        @Schema(description = "사용자 ID", example = "123")
        @NotNull
        Long userId,

        @Schema(description = "입장 시간 (joinedAt)", example = "2025-07-21T09:00:00Z")
        @NotNull
        Instant joinedAt

) {}

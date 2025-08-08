// 쿼리 결과를 그룹핑하기 위한 행(Row) DTO (meetingId 포함)
package com.ssafy.aimeet.meeting.dto;

public record MeetingAttendeeRow(
        Long meetingId,
        Long userId,
        String nickname,
        String profileImage,
        String attendanceStatus
) {}

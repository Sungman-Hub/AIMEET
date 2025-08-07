package com.ssafy.aimeet.user.dto;

import com.ssafy.aimeet.common.enums.Gender;
import io.swagger.v3.oas.annotations.media.Schema;
import lombok.*;

import java.time.Instant;
import java.time.LocalDate;

@Getter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class UserProfileResponseDto {

    @Schema(description = "유저 ID", example = "31")
    private Long userId;

    @Schema(description = "이메일", example = "ham@naver.com")
    private String email;

    @Schema(description = "닉네임", example = "햄버그")
    private String nickname;

    @Schema(description = "성별", example = "FEMALE")
    private Gender gender;

    @Schema(description = "생일", example = "1995-09-14")
    private LocalDate birth;

    @Schema(description = "프로필 이미지 URL")
    private String profileImage;

    @Schema(description = "가입일", example = "2025-07-31T14:30:00Z")
    private Instant createdAt;

    @Schema(description = "소속 팀 개수", example = "7")
    private int teamCount;

    @Schema(description = "소속 팀들의 전체 회의 개수", example = "31")
    private int meetingCount;

    @Schema(description = "내가 출석한 회의 수", example = "27")
    private int attendenceCount; // *attendanceCount 권장
}
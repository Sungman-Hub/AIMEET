package com.ssafy.aimeet.team.dto;

import com.ssafy.aimeet.common.enums.Gender;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.time.Instant;
import java.time.LocalDate;

@Getter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class TeamAcceptanceResult {
    private Long teamMemberId;     // 팀 멤버 ID
    private Long userId;           // 수락된 사용자 ID
    private String nickname;       // 수락된 사용자 닉네임
    private LocalDate birth;       // 생년월일
    private Gender gender;         // 성별
    private String profileImage;   // 프로필 이미지 URL
    private Long teamId;           // 팀 ID
    private Instant joinedAt;      // 가입 일시
} 
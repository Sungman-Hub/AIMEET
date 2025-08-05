package com.ssafy.aimeet.team.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Getter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class TeamAcceptanceResult {
    private Long acceptedUserId;    // 수락된 사용자 ID
    private String acceptedUserNickname;  // 수락된 사용자 닉네임
    private Long teamId;           // 팀 ID
    private String teamName;       // 팀명
    private Long leaderId;         // 팀장 ID
    private String leaderNickname; // 팀장 닉네임
} 
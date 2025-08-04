package com.ssafy.aimeet.team.dto;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Getter
@NoArgsConstructor
@AllArgsConstructor
public class TeamJoinRequestResult {
    private Long leaderId;              // 팀장 ID
    private String requesterNickname;   // 요청자 닉네임
    private String teamName;            // 팀 이름
} 
package com.ssafy.aimeet.team.dto;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Getter
@NoArgsConstructor
@AllArgsConstructor
public class TeamMemberDeletionResult {
    private String status;        // 삭제된 멤버의 상태 (PENDING, ACCEPTED)
    private Long deletedUserId;   // 삭제된 사용자 ID
    private String teamName;      // 팀 이름
} 
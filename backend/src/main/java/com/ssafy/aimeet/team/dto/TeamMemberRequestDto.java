package com.ssafy.aimeet.team.dto;

import jakarta.validation.constraints.NotNull;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class TeamMemberRequestDto {
    
    @NotNull(message = "팀 ID는 필수입니다.")
    private Long teamId;
    
    @NotNull(message = "사용자 ID는 필수입니다.")
    private Long userId;
} 
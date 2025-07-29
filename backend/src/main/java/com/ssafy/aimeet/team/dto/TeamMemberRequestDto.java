package com.ssafy.aimeet.team.dto;

import jakarta.validation.constraints.NotNull;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class TeamMemberRequestDto {
    
    @NotNull(message = "팀 ID는 필수입니다.")
    private Long teamId;
<<<<<<< HEAD
=======
    
    @NotNull(message = "사용자 ID는 필수입니다.")
    private Long userId;
>>>>>>> feature/file-fixed
} 
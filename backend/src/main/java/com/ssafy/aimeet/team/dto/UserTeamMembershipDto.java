package com.ssafy.aimeet.team.dto;

import com.ssafy.aimeet.common.enums.MemberStatus;
import com.ssafy.aimeet.team.domain.TeamMember;
import lombok.Builder;
import lombok.Getter;

@Getter
@Builder
public class UserTeamMembershipDto {
    private Long teamId;
    private MemberStatus status;
    private Integer isLeader;

    public static UserTeamMembershipDto from(TeamMember teamMember) {
        // 현재 사용자가 해당 팀의 리더인지 확인
        boolean isLeader = teamMember.getTeam().getLeader().getUserId().equals(teamMember.getUser().getUserId());
        
        return UserTeamMembershipDto.builder()
                .teamId(teamMember.getTeam().getTeamId())
                .status(teamMember.getStatus())
                .isLeader(isLeader ? 1 : 0)
                .build();
    }
} 
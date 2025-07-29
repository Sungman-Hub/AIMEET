package com.ssafy.aimeet.team.dto;

import com.ssafy.aimeet.common.enums.AttendanceStatus;
<<<<<<< HEAD
import com.ssafy.aimeet.common.enums.MemberStatus;
=======
>>>>>>> feature/file-fixed
import com.ssafy.aimeet.team.domain.TeamMember;
import lombok.Builder;
import lombok.Getter;

@Getter
public class TeamMemberResponseDto {
    private Long teamMemberId;
    private Long teamId;
    private Long userId;
<<<<<<< HEAD
    private MemberStatus status;

    @Builder
    private TeamMemberResponseDto(Long teamMemberId, Long teamId, Long userId, MemberStatus status) {
=======
    private AttendanceStatus status;

    @Builder
    private TeamMemberResponseDto(Long teamMemberId, Long teamId, Long userId, AttendanceStatus status) {
>>>>>>> feature/file-fixed
        this.teamMemberId = teamMemberId;
        this.teamId = teamId;
        this.userId = userId;
        this.status = status;
    }

    public static TeamMemberResponseDto from(TeamMember teamMember) {
        return TeamMemberResponseDto.builder()
                .teamMemberId(teamMember.getTeamMemberId())
                .teamId(teamMember.getTeam().getTeamId())
                .userId(teamMember.getUser().getUserId())
                .status(teamMember.getStatus())
                .build();
    }
} 
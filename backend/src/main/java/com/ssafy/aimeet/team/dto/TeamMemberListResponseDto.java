package com.ssafy.aimeet.team.dto;

import com.ssafy.aimeet.common.enums.Gender;
import com.ssafy.aimeet.team.domain.TeamMember;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.Instant;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class TeamMemberListResponseDto {
    
    private Long userId;
    private Long teamMemberId;
    private String nickname;
    private Gender gender;
    private String profileImage;
    private Instant joinedAt;
    
    public static TeamMemberListResponseDto from(TeamMember teamMember) {
        return TeamMemberListResponseDto.builder()
                .userId(teamMember.getUser().getUserId())
                .teamMemberId(teamMember.getTeamMemberId())
                .nickname(teamMember.getUser().getNickname())
                .gender(teamMember.getUser().getGender())
                .profileImage(teamMember.getUser().getProfileImage())
                .joinedAt(teamMember.getJoinedAt())
                .build();
    }
} 
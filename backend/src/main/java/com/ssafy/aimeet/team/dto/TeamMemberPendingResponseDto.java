package com.ssafy.aimeet.team.dto;

import com.ssafy.aimeet.team.domain.TeamMember;
import com.ssafy.aimeet.user.domain.User;
import lombok.Getter;
import lombok.Setter;

import java.time.LocalDate;

@Getter
@Setter
public class TeamMemberPendingResponseDto {
    
    private Long teamMemberId;
    private Long userId;
    private String nickname;
    private LocalDate birth;
    private String gender;
    private String profileImage;
    
    public static TeamMemberPendingResponseDto from(TeamMember teamMember) {
        TeamMemberPendingResponseDto dto = new TeamMemberPendingResponseDto();
        User user = teamMember.getUser();
        
        dto.setTeamMemberId(teamMember.getTeamMemberId());
        dto.setUserId(user.getUserId());
        dto.setNickname(user.getNickname());
        dto.setBirth(user.getBirth());
        dto.setGender(user.getGender() != null ? user.getGender().name() : null);
        dto.setProfileImage(user.getProfileImage());
        
        return dto;
    }
} 
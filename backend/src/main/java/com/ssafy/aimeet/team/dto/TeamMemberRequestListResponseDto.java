package com.ssafy.aimeet.team.dto;

import com.fasterxml.jackson.annotation.JsonFormat;
import com.fasterxml.jackson.annotation.JsonProperty;
import com.ssafy.aimeet.common.enums.Gender;
import com.ssafy.aimeet.team.domain.TeamMember;
import lombok.Builder;
import lombok.Getter;

import java.time.LocalDate;

@Getter
public class TeamMemberRequestListResponseDto {
    @JsonProperty("team_member_id")
    private Long teamMemberId;
    
    private Long userId;
    private String nickname;
    
    @JsonFormat(pattern = "yyyy-MM-dd")
    private LocalDate birth;
    
    private Gender gender;
    private String profileImage;

    @Builder
    private TeamMemberRequestListResponseDto(Long teamMemberId, Long userId, String nickname,
                                          LocalDate birth, Gender gender, String profileImage) {
        this.teamMemberId = teamMemberId;
        this.userId = userId;
        this.nickname = nickname;
        this.birth = birth;
        this.gender = gender;
        this.profileImage = profileImage;
    }

    public static TeamMemberRequestListResponseDto from(TeamMember teamMember) {
        return TeamMemberRequestListResponseDto.builder()
                .teamMemberId(teamMember.getTeamMemberId())
                .userId(teamMember.getUser().getUserId())
                .nickname(teamMember.getUser().getNickname())
                .birth(teamMember.getUser().getBirth())
                .gender(teamMember.getUser().getGender())
                .profileImage(teamMember.getUser().getProfileImage())
                .build();
    }
} 
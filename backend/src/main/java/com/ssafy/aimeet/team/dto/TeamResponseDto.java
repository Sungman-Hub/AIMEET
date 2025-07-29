package com.ssafy.aimeet.team.dto;

import com.ssafy.aimeet.team.domain.Team;
import lombok.Builder;
import lombok.Getter;

@Getter
public class TeamResponseDto {
    private Long teamId;
    private Long leaderId;
    private String leaderNickname;
    private String name;
    private String category;
    private String description;
    private String profileImage;
    private Integer maxMembers;
    private Integer currentMembers;
    private Boolean locked;
    private Boolean adminLocked;

    @Builder
    private TeamResponseDto(Long teamId, Long leaderId, String leaderNickname, String name, String category,
                          String description, String profileImage, Integer maxMembers, Integer currentMembers,
                          Boolean locked, Boolean adminLocked) {
        this.teamId = teamId;
        this.leaderId = leaderId;
        this.leaderNickname = leaderNickname;
        this.name = name;
        this.category = category;
        this.description = description;
        this.profileImage = profileImage;
        this.maxMembers = maxMembers;
        this.currentMembers = currentMembers;
        this.locked = locked;
        this.adminLocked = adminLocked;
    }

    public static TeamResponseDto from(Team team, int currentMembers) {
        return TeamResponseDto.builder()
                .teamId(team.getTeamId())
                .leaderId(team.getLeader().getUserId())
                .leaderNickname(team.getLeader().getNickname())
                .name(team.getName())
                .category(team.getCategory())
                .description(team.getDescription())
                .profileImage(team.getProfileImage())
                .maxMembers(team.getMaxMembers())
                .currentMembers(currentMembers)
                .locked(team.getLocked())
                .adminLocked(team.getAdminLocked())
                .build();
    }
} 
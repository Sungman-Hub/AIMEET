package com.ssafy.aimeet.team.dto;

import com.ssafy.aimeet.common.enums.TeamCategory;
import com.ssafy.aimeet.team.domain.Team;
import com.ssafy.aimeet.user.domain.User;
import lombok.Builder;
import lombok.Getter;

import java.time.Instant;

@Getter
public class TeamResponseDto {
    private Long teamId;
    private Long leaderId;
    private String leaderNickname;
    private String name;
    private TeamCategory category;
    private String description;
    private String profileImage;
    private Integer maxMembers;
    private Integer currentMembers;
    private Boolean locked;
    private Boolean adminLocked;
    private Instant createdAt;
    private Instant updatedAt;

    @Builder
    private TeamResponseDto(Long teamId, Long leaderId, String leaderNickname, String name, TeamCategory category,
                          String description, String profileImage, Integer maxMembers, Integer currentMembers,
                          Boolean locked, Boolean adminLocked, Instant createdAt, Instant updatedAt) {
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
        this.createdAt = createdAt;
        this.updatedAt = updatedAt;
    }

    public static TeamResponseDto from(Team team, int currentMembers) {
        User leader = team.getLeader();
        
        // 팀장이 삭제된 경우 기본값 사용
        Long leaderId = leader != null ? leader.getUserId() : null;
        String leaderNickname = leader != null ? leader.getNickname() : "삭제된 사용자";
        
        return TeamResponseDto.builder()
                .teamId(team.getTeamId())
                .leaderId(leaderId)
                .leaderNickname(leaderNickname)
                .name(team.getName())
                .category(team.getCategory())
                .description(team.getDescription())
                .profileImage(team.getProfileImage())
                .maxMembers(team.getMaxMembers())
                .currentMembers(currentMembers)
                .locked(team.getLocked())
                .adminLocked(team.getAdminLocked())
                .createdAt(team.getCreatedAt())
                .updatedAt(team.getUpdatedAt())
                .build();
    }
} 
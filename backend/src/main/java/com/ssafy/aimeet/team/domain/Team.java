package com.ssafy.aimeet.team.domain;

import com.ssafy.aimeet.common.enums.TeamCategory;
import com.ssafy.aimeet.common.enums.TeamCategoryConverter;
import com.ssafy.aimeet.user.domain.User;
import jakarta.persistence.*;
import lombok.AccessLevel;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.time.Instant;

@Entity
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@Table(name = "teams")
public class Team {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "team_id")
    private Long teamId;

    @Column(nullable = false, length = 100)
    private String name;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "leader_id", nullable = false)
    private User leader;

    @Convert(converter = TeamCategoryConverter.class)
    @Column(nullable = false)
    private TeamCategory category;

    @Column(columnDefinition = "TEXT")
    private String description;

    @Column(name = "profile_image", length = 500)
    private String profileImage;

    @Column(name = "max_members")
    private Integer maxMembers;

    private Boolean locked = false;

    @Column(name = "admin_locked")
    private Boolean adminLocked = false;

    @Column(name = "created_at", updatable = false)
    private Instant createdAt;

    @Column(name = "updated_at")
    private Instant updatedAt;

    @PrePersist
    protected void onCreate() {
        this.createdAt = Instant.now();
        this.updatedAt = Instant.now();
    }

    @PreUpdate
    protected void onUpdate() {
        this.updatedAt = Instant.now();
    }

    @Builder
    private Team(String name, User leader, TeamCategory category, String description, Integer maxMembers, Boolean locked) {
        this.name = name;
        this.leader = leader;
        this.category = category;
        this.description = description;
        this.maxMembers = maxMembers;
        this.locked = locked != null ? locked : false;
        this.profileImage = null;
    }

    public void updateTeamInfo(String name, TeamCategory category, String description) {
        this.name = name;
        this.category = category;
        this.description = description;
    }

    public void updateMaxMembers(Integer maxMembers) {
        this.maxMembers = maxMembers;
    }

    public void lockTeam() {
        this.locked = true;
    }

    public void unlockTeam() {
        this.locked = false;
    }

    public void adminLockTeam() {
        this.adminLocked = true;
    }

    public void adminUnlockTeam() {
        this.adminLocked = false;
    }

    public void changeLeader(User newLeader) {
        this.leader = newLeader;
    }

    public void setProfileImage(String profileImage) {
        this.profileImage = profileImage;
    }
} 
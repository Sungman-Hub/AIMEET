package com.ssafy.aimeet.team.domain;

<<<<<<< HEAD
import com.ssafy.aimeet.common.enums.TeamCategory;
import com.ssafy.aimeet.common.enums.TeamCategoryConverter;
=======
>>>>>>> feature/file-fixed
import com.ssafy.aimeet.user.domain.User;
import jakarta.persistence.*;
import lombok.AccessLevel;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;

<<<<<<< HEAD
import java.time.Instant;
=======
import java.time.LocalDateTime;
>>>>>>> feature/file-fixed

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

<<<<<<< HEAD
    @Convert(converter = TeamCategoryConverter.class)
    @Column(nullable = false)
    private TeamCategory category;
=======
    @Column(nullable = false)
    private String category;
>>>>>>> feature/file-fixed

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
<<<<<<< HEAD
    private Instant createdAt;

    @Column(name = "updated_at")
    private Instant updatedAt;

    @PrePersist
    protected void onCreate() {
        this.createdAt = Instant.now();
        this.updatedAt = Instant.now();
=======
    private LocalDateTime createdAt;

    @Column(name = "updated_at")
    private LocalDateTime updatedAt;

    @PrePersist
    protected void onCreate() {
        this.createdAt = LocalDateTime.now();
        this.updatedAt = LocalDateTime.now();
>>>>>>> feature/file-fixed
    }

    @PreUpdate
    protected void onUpdate() {
<<<<<<< HEAD
        this.updatedAt = Instant.now();
    }

    @Builder
    private Team(String name, User leader, TeamCategory category, String description, Integer maxMembers, Boolean locked) {
=======
        this.updatedAt = LocalDateTime.now();
    }

    @Builder
    private Team(String name, User leader, String category, String description, Integer maxMembers, Boolean locked) {
>>>>>>> feature/file-fixed
        this.name = name;
        this.leader = leader;
        this.category = category;
        this.description = description;
        this.maxMembers = maxMembers;
        this.locked = locked != null ? locked : false;
        this.profileImage = null;
    }

<<<<<<< HEAD
    public void updateTeamInfo(String name, TeamCategory category, String description) {
=======
    public void updateTeamInfo(String name, String category, String description) {
>>>>>>> feature/file-fixed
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
} 
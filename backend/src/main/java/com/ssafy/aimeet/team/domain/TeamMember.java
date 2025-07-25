package com.ssafy.aimeet.team.domain;

import com.ssafy.aimeet.common.enums.AttendanceStatus;
import com.ssafy.aimeet.user.domain.User;
import jakarta.persistence.*;
import lombok.AccessLevel;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Entity
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@Table(name = "team_members")
public class TeamMember {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long teamMemberId;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "team_id")
    private Team team;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id")
    private User user;

    @Enumerated(EnumType.STRING)
    private AttendanceStatus status;

    @Column(name = "joined_at")
    private LocalDateTime joinedAt;

    @Builder
    private TeamMember(Team team, User user, AttendanceStatus status) {
        this.team = team;
        this.user = user;
        this.status = status;
    }

    public void updateStatus(AttendanceStatus status) {
        this.status = status;
        if (status == AttendanceStatus.ACCEPTED) {
            this.joinedAt = LocalDateTime.now();
        }
    }

    public void accept() {
        this.status = AttendanceStatus.ACCEPTED;
        this.joinedAt = LocalDateTime.now();
    }
} 
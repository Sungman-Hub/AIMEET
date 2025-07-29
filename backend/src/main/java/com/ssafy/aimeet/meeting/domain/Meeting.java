package com.ssafy.aimeet.meeting.domain;

import com.fasterxml.jackson.annotation.JsonFormat;
<<<<<<< HEAD
=======
import com.ssafy.aimeet.team.domain.Team;
import com.ssafy.aimeet.user.domain.User;
>>>>>>> feature/file-fixed
import jakarta.persistence.*;

import java.time.Instant;
import lombok.*;

@Table(name = "meeting")
@Entity
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class Meeting {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "meeting_id")
    private Long meetingId;

<<<<<<< HEAD
    @Column(name = "creator_id", nullable = false)
    private Long creatorId;
    @Column(name = "team_id", nullable = false)
    private Long teamId;
=======
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "creator_id", nullable = false)
    private User creator;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "team_id", nullable = false)
    private Team team;
>>>>>>> feature/file-fixed

    @Column(nullable = false, length = 200)
    private String title;

    @Column(name = "is_recording", nullable = false)
    private boolean isRecording = false;

    @Column(name = "start_time", nullable = false)
    @JsonFormat(shape = JsonFormat.Shape.STRING, pattern = "yyyy-MM-dd HH:mm:ss")
    private Instant startTime;

    @Column(name = "end_time", nullable = false)
    @JsonFormat(shape = JsonFormat.Shape.STRING, pattern = "yyyy-MM-dd HH:mm:ss")
    private Instant endTime;

    @Column(name = "created_at", updatable = false, insertable = false,
            columnDefinition = "TIMESTAMP DEFAULT CURRENT_TIMESTAMP")
    private Instant createdAt;

    @Lob
    private String summary;

    @Builder
<<<<<<< HEAD
    public Meeting(Long creatorId, Long teamId, String title, Instant startTime, String summary, Instant endTime, boolean isRecording) {
        this.creatorId = creatorId;
        this.teamId = teamId;
=======
    public Meeting(User creator, Team team, String title, Instant startTime, String summary, Instant endTime, boolean isRecording) {
        this.creator = creator;
        this.team = team;
>>>>>>> feature/file-fixed
        this.title = title;
        this.isRecording = isRecording;
        this.startTime = startTime;
        this.endTime = endTime;
        this.summary = summary;
    }

    public void updateSummary(String summary) {
        this.summary = summary;
    }

    public void updateTitle(String title) {
        this.title = title;
    }

    public void updateStartTime(Instant startTime) {
        this.startTime = startTime;
    }

    public void updateEndTime(Instant endTime) {
        this.endTime = endTime;
    }
}
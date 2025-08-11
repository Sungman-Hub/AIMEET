package com.ssafy.aimeet.meeting.domain;

import com.fasterxml.jackson.annotation.JsonFormat;
import com.ssafy.aimeet.common.enums.MeetingStatus;
import com.ssafy.aimeet.team.domain.Team;
import com.ssafy.aimeet.user.domain.User;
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

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "creator_id", nullable = false)
    private User creator;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "team_id", nullable = false)
    private Team team;

    @Column(nullable = false, length = 200)
    private String title;

    @Enumerated(EnumType.STRING)
    @Column(name = "meeting_status", nullable = false)
    private MeetingStatus meetingStatus; // SCHEDULED / OPEN / CLOSED!!!

    @Column(name = "is_recording", nullable = false)
    private boolean isRecording = false;

    @Column(name = "start_time", nullable = false)
    private Instant startTime;

    @Column(name = "end_time", nullable = false)
    private Instant endTime;

    @Column(name = "created_at", updatable = false)
   private Instant createdAt;

    @Lob
    private String summary;

    @Builder
    public Meeting(User creator,
                   Team team,
                   String title,
                   Instant startTime,
                   Instant endTime,
                   String summary,
                   Boolean isRecording,
                   MeetingStatus meetingStatus) {
        this.creator = creator;
        this.team = team;
        this.title = title;
        this.startTime = startTime;
        this.endTime = endTime;
        this.summary = summary;
        this.isRecording = (isRecording != null) && isRecording;
        this.meetingStatus = (meetingStatus != null) ? meetingStatus : MeetingStatus.SCHEDULED;
    }

    @PrePersist
    void onCreate() {
        if (this.createdAt == null) this.createdAt = Instant.now(); // 생성 시각 자동 기록!!!
        if (this.meetingStatus == null) this.meetingStatus = MeetingStatus.SCHEDULED; // 기본 상태!!!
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

    public void setRecording(Boolean isRecording) {
        if (isRecording != null) {
            this.isRecording = isRecording;
        }
    }

    public void setStatus(MeetingStatus status) {
        if (status != null) this.meetingStatus = status;
    }

    public void openNow() {
        this.meetingStatus = MeetingStatus.OPEN;
        this.startTime = Instant.now();
    }

    public void closeNow() {
        this.meetingStatus = MeetingStatus.CLOSED;
        this.endTime = Instant.now();
    }
}
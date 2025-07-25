package com.ssafy.aimeet.meeting.domain;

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

    @Column(name = "creator_id", nullable = false)
    private Long creatorId;
    @Column(name = "team_id", nullable = false)
    private Long teamId;

    @Column(nullable = false, length = 200)
    private String title;

    @Column(name = "is_recording", nullable = false)
    private boolean isRecording = false;

    @Column(name = "start_time", nullable = false)
    private Instant startTime;

    @Column(name = "end_time", nullable = false)
    private Instant endTime;

    @Column(name = "created_at", updatable = false, insertable = false,
            columnDefinition = "TIMESTAMP DEFAULT CURRENT_TIMESTAMP")
    private Instant createdAt;

    @Lob
    private String summary;

    @Builder
    public Meeting(Long creatorId, Long teamId, String title, Instant startTime, String summary, Instant endTime, boolean isRecording) {
        if (title == null || title.trim().isEmpty()) {
            throw new IllegalArgumentException("회의 제목은 필수입니다.");
        }
        if (startTime == null || endTime == null) {
            throw new IllegalArgumentException("회의 시작/종료 시간은 필수입니다.");
        }
        this.creatorId = creatorId;
        this.teamId = teamId;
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
        if (title == null || title.trim().isEmpty()) {
            throw new IllegalArgumentException("회의 제목은 필수입니다.");
        }
        this.title = title;
    }

    public void updateStartTime(Instant startTime) {
        if (startTime == null) {
            throw new IllegalArgumentException("시작 시간은 필수입니다.");
        }
        this.startTime = startTime;
    }

    public void updateEndTime(Instant endTime) {
        if (endTime == null) {
            throw new IllegalArgumentException("종료 시간은 필수입니다.");
        }
        this.endTime = endTime;
    }
}
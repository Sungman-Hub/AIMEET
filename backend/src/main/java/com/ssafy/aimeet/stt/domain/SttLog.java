package com.ssafy.aimeet.stt.domain;

import jakarta.persistence.*;
import lombok.*;
import java.time.Instant;

@Table(name = "stt_logs")
@Entity
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class SttLog {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "log_id")
    private Long logId;

    @Column(name = "meeting_id", nullable = false)
    private Long meetingId;

    @Column(name = "user_id", nullable = false)
    private Long userId;

    @Lob
    @Column(name = "stt_text", nullable = false)
    private String sttText;

    @Column(name = "created_at", updatable = false, insertable = false,
            columnDefinition = "TIMESTAMP DEFAULT CURRENT_TIMESTAMP")
    private Instant createdAt;

    @Builder
    public SttLog(String sttText, Long userId, Long meetingId) {
        this.sttText = sttText;
        this.userId = userId;
        this.meetingId = meetingId;
    }
}

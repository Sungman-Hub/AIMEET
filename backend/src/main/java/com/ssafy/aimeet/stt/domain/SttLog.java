package com.ssafy.aimeet.stt.domain;

import com.ssafy.aimeet.meeting.domain.Meeting;
import com.ssafy.aimeet.user.domain.User;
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

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "meeting_id", nullable = false)
    private Meeting meeting;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @Lob
    @Column(name = "stt_text", nullable = false)
    private String sttText;

    @Column(name = "created_at", updatable = false, insertable = false,
            columnDefinition = "TIMESTAMP DEFAULT CURRENT_TIMESTAMP")
    private Instant createdAt;

    @Builder
    public SttLog(String sttText, User user, Meeting meeting) {
        this.sttText = sttText;
        this.user = user;
        this.meeting = meeting;
    }
}

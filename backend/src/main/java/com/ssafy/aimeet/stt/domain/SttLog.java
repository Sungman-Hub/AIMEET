package com.ssafy.aimeet.stt.domain;

<<<<<<< HEAD
=======
import com.ssafy.aimeet.meeting.domain.Meeting;
import com.ssafy.aimeet.user.domain.User;
>>>>>>> feature/file-fixed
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

<<<<<<< HEAD
    @Column(name = "meeting_id", nullable = false)
    private Long meetingId;

    @Column(name = "user_id", nullable = false)
    private Long userId;
=======
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "meeting_id", nullable = false)
    private Meeting meeting;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;
>>>>>>> feature/file-fixed

    @Lob
    @Column(name = "stt_text", nullable = false)
    private String sttText;

    @Column(name = "created_at", updatable = false, insertable = false,
            columnDefinition = "TIMESTAMP DEFAULT CURRENT_TIMESTAMP")
    private Instant createdAt;

    @Builder
<<<<<<< HEAD
    public SttLog(String sttText, Long userId, Long meetingId) {
        this.sttText = sttText;
        this.userId = userId;
        this.meetingId = meetingId;
=======
    public SttLog(String sttText, User user, Meeting meeting) {
        this.sttText = sttText;
        this.user = user;
        this.meeting = meeting;
>>>>>>> feature/file-fixed
    }
}

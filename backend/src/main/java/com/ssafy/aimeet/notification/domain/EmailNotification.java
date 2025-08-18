package com.ssafy.aimeet.notification.domain;

import com.ssafy.aimeet.common.enums.EmailTemplate;
import com.ssafy.aimeet.meeting.domain.Meeting;
import com.ssafy.aimeet.user.domain.User;
import jakarta.persistence.*;
import lombok.*;
import java.time.Instant;

@Entity
@Table(
        name = "email_notification",
        indexes = {
                @Index(name = "idx_email_due", columnList = "is_sent, notify_time"),
                @Index(name = "idx_email_meeting", columnList = "meeting_id, notify_time")
        }
)
@Getter
@Builder
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@AllArgsConstructor
public class EmailNotification {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "email_notification_id")
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false) // 수신자
    private User user;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "meeting_id", nullable = false)
    private Meeting meeting;

    @Column(name = "event_time", nullable = false)
    private Instant eventTime; // 예: 회의 시작 시간

    @Column(name = "notify_time", nullable = false)
    private Instant notifyTime; // 알림 메일 전송 예정 시간

    @Enumerated(EnumType.STRING)
    @Column(
            name = "template",
            nullable = false,
            columnDefinition = "ENUM('MEETING_CREATED','MEETING_REMINDER')"
    )
    private EmailTemplate template; // 템플릿 종류

    @Column(name = "is_sent", nullable = false)
    private boolean isSent;

    @Column(name = "retry_count", nullable = false)
    private int retryCount;         // 재시도 횟수

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    @PrePersist
    protected void onCreate() {
        Instant now = Instant.now();
        this.createdAt = now;
        this.updatedAt = now;
        if (this.template == null) this.template = EmailTemplate.MEETING_CREATED;
        this.isSent = false;
    }

    @PreUpdate
    protected void onUpdate() {
        this.updatedAt = Instant.now();
    }

    public void markAsSent() {
        this.isSent = true;
    }

    public void increaseRetry() {
        this.retryCount++;
    }
}

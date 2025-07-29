package com.ssafy.aimeet.file.domain;

<<<<<<< HEAD
=======
import com.ssafy.aimeet.meeting.domain.Meeting;
import com.ssafy.aimeet.user.domain.User;
>>>>>>> feature/file-fixed
import jakarta.persistence.*;
import lombok.*;
import java.time.Instant;

@Table(name = "meeting_files")
@Entity
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class MeetingFile {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "file_id")
    private Long fileId;

<<<<<<< HEAD
    @Column(name = "user_id", nullable = false)
    private Long userId;
    @Column(name = "meeting_id", nullable = false)
    private Long meetingId;
=======
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "meeting_id", nullable = false)
    private Meeting meeting;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;
>>>>>>> feature/file-fixed

    @Column(name = "file_name", nullable = false, length = 255)
    private String fileName;

    @Column(name = "file_path", nullable = false, length = 500)
    private String filePath;

    @Column(name = "upload_time", updatable = false, insertable = false,
            columnDefinition = "TIMESTAMP DEFAULT CURRENT_TIMESTAMP")
    private Instant uploadTime;

    @Builder
<<<<<<< HEAD
    public MeetingFile(Long userId, Long meetingId, String fileName, String filePath) {
        this.userId = userId;
        this.meetingId = meetingId;
=======
    public MeetingFile(User user, Meeting meeting, String fileName, String filePath) {
        this.user = user;
        this.meeting = meeting;
>>>>>>> feature/file-fixed
        this.fileName = fileName;
        this.filePath = filePath;
    }
}

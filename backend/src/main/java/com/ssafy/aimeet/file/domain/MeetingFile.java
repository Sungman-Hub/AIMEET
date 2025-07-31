package com.ssafy.aimeet.file.domain;

import com.fasterxml.jackson.annotation.JsonFormat;
import com.ssafy.aimeet.meeting.domain.Meeting;
import com.ssafy.aimeet.user.domain.User;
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

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "meeting_id", nullable = false)
    private Meeting meeting;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @Column(name = "file_name", nullable = false, length = 255)
    private String fileName;

    @Column(name = "file_path", nullable = false, length = 500)
    private String filePath;

    @Column(name = "upload_time", updatable = false)
    @JsonFormat(shape = JsonFormat.Shape.STRING, pattern = "yyyy-MM-dd HH:mm:ss")
    private Instant uploadTime;

    @Builder
    public MeetingFile(User user, Meeting meeting, String fileName, String filePath) {
        this.user = user;
        this.meeting = meeting;
        this.fileName = fileName;
        this.filePath = filePath;
        this.uploadTime = Instant.now();
    }
}

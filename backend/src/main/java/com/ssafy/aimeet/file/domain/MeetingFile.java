package com.ssafy.aimeet.file.domain;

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

    @Column(name = "user_id", nullable = false)
    private Long userId;
    @Column(name = "meeting_id", nullable = false)
    private Long meetingId;

    @Column(name = "file_name", nullable = false, length = 255)
    private String fileName;

    @Column(name = "file_path", nullable = false, length = 500)
    private String filePath;

    @Column(name = "upload_time", updatable = false, insertable = false,
            columnDefinition = "TIMESTAMP DEFAULT CURRENT_TIMESTAMP")
    private Instant uploadTime;

    @Builder
    public MeetingFile(Long userId, Long meetingId, String fileName, String filePath) {
        this.userId = userId;
        this.meetingId = meetingId;
        this.fileName = fileName;
        this.filePath = filePath;
    }
}

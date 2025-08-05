package com.ssafy.aimeet.file.dto;

import com.fasterxml.jackson.databind.PropertyNamingStrategies;
import com.fasterxml.jackson.databind.annotation.JsonNaming;
import com.ssafy.aimeet.file.domain.MeetingFile;
import lombok.Builder;
import lombok.Getter;
import java.time.Instant;

@Getter
@Builder
@JsonNaming(PropertyNamingStrategies.SnakeCaseStrategy.class)
public class FileResponse {
    private Long fileId;
    private Long userId;
    private Long meetingId;
    private String fileName;
    private String filePath;
    private Instant uploadTime;

    public static FileResponse from(MeetingFile file) {
        return FileResponse.builder()
                .fileId(file.getFileId())
                .userId(file.getUser().getUserId())
                .meetingId(file.getMeeting().getMeetingId())
                .fileName(file.getFileName())
                .filePath(file.getFilePath())
                .uploadTime(file.getUploadTime())
                .build();
    }
}

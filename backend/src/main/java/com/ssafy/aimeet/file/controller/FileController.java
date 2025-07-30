package com.ssafy.aimeet.file.controller;

import com.ssafy.aimeet.file.domain.MeetingFile;
import com.ssafy.aimeet.file.dto.FileResponse;
import com.ssafy.aimeet.file.service.FileService;
import com.ssafy.aimeet.user.domain.User;
import io.swagger.v3.oas.annotations.Operation;
import lombok.RequiredArgsConstructor;
import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.net.MalformedURLException;
import java.util.List;

// @RestController
@RequestMapping("/meeting-files")
@RequiredArgsConstructor
public class FileController {

    private final FileService fileService;

    @Operation(summary = "파일 업로드", description = "미팅 기준으로 파일을 업로드합니다.")
    @PostMapping
    public ResponseEntity<?> uploadFile(@RequestParam Long meetingId,
                                           @AuthenticationPrincipal User user,
                                           @RequestPart MultipartFile file) {
        boolean success = fileService.uploadFile(meetingId, user.getUserId(), file);
        if (success)
            return ResponseEntity.ok().build();
        else
            return ResponseEntity.badRequest().build();
    }

    @Operation(summary = "파일 목록 조회", description = "미팅별로 파일 목록을 조회합니다.")
    @GetMapping("/{meetingId}")
    public ResponseEntity<?> getFilesByMeetingId(@PathVariable Long meetingId) {
        List<FileResponse> files = fileService.getFilesByMeetingId(meetingId);
        return ResponseEntity.ok(files);
    }

    @Operation(summary = "파일 삭제", description = "업로드한 파일을 삭제합니다.")
    @DeleteMapping("/{fileId}")
    public ResponseEntity<?> deleteFile(@PathVariable Long fileId, @AuthenticationPrincipal User user) {
        boolean success = fileService.deleteFile(fileId, user.getUserId());
        if (success)
            return ResponseEntity.noContent().build();
        else
            return ResponseEntity.badRequest().build();
    }

    @Operation(summary = "파일 다운로드", description = "파일을 다운 받습니다.")
    @GetMapping("/{fileId}/download")
    public ResponseEntity<?> downloadFile(@PathVariable Long fileId) {
        MeetingFile file = fileService.getFileById(fileId);
        try {
            Resource resource = new UrlResource(file.getFilePath());

            return ResponseEntity.ok()
                    .contentType(MediaType.APPLICATION_OCTET_STREAM) // 바이너리 데이터 알림
                    .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + file.getFileName() + "\"")
                    .body(resource);
        } catch (MalformedURLException e) {
            return ResponseEntity.badRequest().build();
        }
    }


}

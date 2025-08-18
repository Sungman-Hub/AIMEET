package com.ssafy.aimeet.file.controller;

import com.ssafy.aimeet.file.domain.MeetingFile;
import com.ssafy.aimeet.file.dto.FileResponse;
import com.ssafy.aimeet.file.service.FileService;
import com.ssafy.aimeet.user.domain.User;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.net.MalformedURLException;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.List;

@RestController
@RequestMapping("/meeting-files")
@RequiredArgsConstructor
@Tag(name = "File", description = "파일 관련 API")
public class FileController {

    private final FileService fileService;

    @Value("${file.upload-dir}")
    private String uploadDir;

    @Operation(summary = "다중 파일 업로드", description = "미팅 기준으로 여러 파일을 업로드합니다.")
    @PostMapping
    public ResponseEntity<?> uploadFiles(@RequestParam Long meetingId,
                                         @AuthenticationPrincipal User user,
                                         @RequestPart List<MultipartFile> files) {
        List<MeetingFile> savedFiles = fileService.uploadFiles(meetingId, user, files);

        if (savedFiles.isEmpty()) {
            return ResponseEntity.badRequest().build();
        }

        List<FileResponse> responseList = savedFiles.stream()
                .map(FileResponse::from)
                .toList();

        return ResponseEntity.ok(responseList);
    }


    @Operation(summary = "파일 목록 조회", description = "미팅별로 파일 목록을 조회합니다.")
    @GetMapping("/{meetingId}")
    public ResponseEntity<?> getFilesByMeetingId(@PathVariable Long meetingId, @AuthenticationPrincipal User user) {
        List<FileResponse> files = fileService.getFilesByMeetingId(meetingId, user);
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
    public ResponseEntity<?> downloadFile(@PathVariable Long fileId, @AuthenticationPrincipal User user) {
        MeetingFile file = fileService.getFileById(fileId);
        try {
            String relativePath = file.getFilePath();
            if (relativePath.startsWith("/uploads/")) {
                relativePath = relativePath.substring("/uploads/".length());
            }
            else if (relativePath.startsWith("uploads/")) {
                relativePath = relativePath.substring("uploads/".length());
            }
            else if (relativePath.startsWith("http")) {
                relativePath = relativePath.replaceFirst("^https://[^/]+/uploads/", "");
            }

            Path fullPath = Paths.get(uploadDir).resolve(relativePath).normalize();
            Resource resource = new UrlResource(fullPath.toUri());

            String encodedFileName = URLEncoder.encode(file.getFileName(), StandardCharsets.UTF_8).replaceAll("\\+", "%20");

            return ResponseEntity.ok()
                    .contentType(MediaType.APPLICATION_OCTET_STREAM)
                    .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename*=UTF-8''" + encodedFileName)
                    .body(resource);
        } catch (MalformedURLException e) {
            return ResponseEntity.badRequest().build();
        }
    }


}

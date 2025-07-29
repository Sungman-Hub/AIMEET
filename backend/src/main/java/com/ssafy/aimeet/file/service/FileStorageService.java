package com.ssafy.aimeet.file.service;

import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;
import org.springframework.web.multipart.MultipartFile;

import javax.imageio.IIOImage;
import javax.imageio.ImageIO;
import javax.imageio.ImageWriteParam;
import javax.imageio.ImageWriter;
import javax.imageio.stream.ImageOutputStream;
import java.awt.*;
import java.awt.image.BufferedImage;
import java.io.*;
import java.nio.file.*;
import java.util.Iterator;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Slf4j
@Service
public class FileStorageService {

    private Path fileStorageLocation;

    // 파일 저장 경로 초기화 및 디렉토리 생성
    public FileStorageService(@Value("${file.upload-dir}") String uploadDir) {
        try {
            this.fileStorageLocation = Paths.get(uploadDir).toAbsolutePath().normalize();
            Files.createDirectories(this.fileStorageLocation);
        } catch (IOException ex) {
            log.error("업로드 디렉토리 생성 실패: {}", uploadDir, ex);
            this.fileStorageLocation = null;
        }
    }

    /**
     * 파일 저장
     * 경로 : uploads/meeting-files/{meetingId}/UUID.확장자
     * 이미지 파일만 손실 압축, 나머지는 비손실 원본 저장
     */
    /**
     * 파일 저장
     * 경로 : uploads/meeting-files/{meetingId}/UUID.확장자
     * 이미지 파일만 손실 압축, 나머지는 비손실 원본 저장
     */
    public Optional<String> save(MultipartFile file, Long meetingId, Long userId) {
        if (fileStorageLocation == null) return Optional.empty();

        String origName = StringUtils.cleanPath(file.getOriginalFilename());
        String ext = getExtension(origName).toLowerCase();

        try {
            BufferedImage image = ImageIO.read(file.getInputStream());
            Path dir = fileStorageLocation.resolve("meeting-files/" + meetingId);
            Files.createDirectories(dir);

            String resultFileName = UUID.randomUUID() + "." + ext;
            Path target = dir.resolve(resultFileName);
            Files.copy(file.getInputStream(), target, StandardCopyOption.REPLACE_EXISTING);

            long size = Files.size(target);
            log.info("Saved {} ({} bytes)", target, size);
            return Optional.of(target.toString());
        } catch (IOException ex) {
            log.error("Failed to save file", ex);
            return Optional.empty();
        }
    }

    /**
     * 파일 삭제
     */
    public boolean delete(String filePath) {
        if (filePath == null) {
            log.warn("삭제 요청된 파일 경로가 null입니다.");
            return false;
        }

        try {
            Path target = Paths.get(filePath).toAbsolutePath().normalize();
            return Files.deleteIfExists(target);
        } catch (IOException ex) {
            log.error("파일 삭제 실패: {}", filePath, ex);
            return false;
        }
    }

    private String getExtension(String fileName) {
        int index = fileName.lastIndexOf('.');
        return index > 0 ? fileName.substring(index + 1) : "";
    }
}

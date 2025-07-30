package com.ssafy.aimeet.file.service;

import com.amazonaws.services.s3.AmazonS3;
import com.amazonaws.services.s3.model.ObjectMetadata;
import com.amazonaws.services.s3.model.DeleteObjectRequest;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.beans.factory.annotation.Value;

import java.io.IOException;
import java.util.Optional;

@Slf4j
// @Service
@RequiredArgsConstructor
public class FileStorageService {

    private final AmazonS3 amazonS3;

    @Value("${cloud.aws.s3.bucket}")
    private String bucketName;

    /**
     * 파일 저장
     */
    public Optional<String> save(MultipartFile file, Long meetingId, Long userId) {
        try {
            String key = "meeting-files/" + meetingId + "/" + userId + "_" + System.currentTimeMillis() + "_" + file.getOriginalFilename();
            ObjectMetadata metadata = new ObjectMetadata();
            metadata.setContentLength(file.getSize());
            amazonS3.putObject(bucketName, key, file.getInputStream(), metadata);
            return Optional.of(amazonS3.getUrl(bucketName, key).toString());
        } catch (IOException e) {
            log.error("파일 업로드 실패", e);
            return Optional.empty();
        }
    }

    /**
     * 파일 삭제
     */
    public boolean delete(String filePath) {
        try {
            int index = filePath.indexOf("meeting-files/");
            if (index == -1) {
                log.warn("잘못된 filePath: {}", filePath);
                return false;
            }
            String key = filePath.substring(index);
            amazonS3.deleteObject(new DeleteObjectRequest(bucketName, key));
            return true;
        } catch (Exception e) {
            log.error("파일 삭제 실패", e);
            return false;
        }
    }
}

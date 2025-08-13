package com.ssafy.aimeet.file.service;

import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;
import org.springframework.web.multipart.MultipartFile;

import com.sksamuel.scrimage.ImmutableImage;
import com.sksamuel.scrimage.webp.WebpWriter;

import java.io.*;
import java.nio.file.*;
import java.util.Optional;
import java.util.UUID;

@Slf4j
@Service
public class FileStorageService {

    private Path fileStorageLocation;

	// 프로필/팀 이미지 최대 허용 용량: 5MB
	private static final long MAX_PROFILE_OR_TEAM_IMAGE_SIZE = 5L * 1024 * 1024;

    // 파일 저장 경로 초기화 및 디렉토리 생성
    public FileStorageService(@Value("${file.upload-dir}") String uploadDir) {
        try {
            this.fileStorageLocation = Paths.get(uploadDir).toAbsolutePath().normalize();
            Files.createDirectories(this.fileStorageLocation);
        } catch (IOException ex) {
            log.error("업로드 디렉토리 생성 실패: {}", uploadDir, ex);
            throw new RuntimeException("파일 저장소 초기화 실패", ex);
        }
    }

    /**
     * 범용 파일 저장 메서드
     */
    public Optional<String> save(MultipartFile file, String subDir, String prefix) {
        if (file.isEmpty()) return Optional.empty();

        String originalName = StringUtils.cleanPath(file.getOriginalFilename());
        String ext = getExtension(originalName).toLowerCase();
        String uuidName = prefix + "_" + UUID.randomUUID() + "." + ext;

        try {
            Path dir = fileStorageLocation.resolve(subDir);
            Files.createDirectories(dir);

            Path target = dir.resolve(uuidName);
            Files.copy(file.getInputStream(), target, StandardCopyOption.REPLACE_EXISTING);

            log.info("Saved file: {} ({} bytes)", target, Files.size(target));
            return Optional.of("https://i13a503.p.ssafy.io:3001/uploads/" + subDir + "/" + uuidName); // 전체 URL 반환
        } catch (IOException e) {
            log.error("파일 저장 실패", e);
            return Optional.empty();
        }
    }


    /**
     * 프로필 이미지 저장 (예: https://i13a503.p.ssafy.io:3001/uploads/profile/profile_UUID.jpg)
     */
    public Optional<String> saveProfileImage(MultipartFile file) {
		if (file == null || file.isEmpty()) {
			return Optional.empty();
		}
		if (file.getSize() > MAX_PROFILE_OR_TEAM_IMAGE_SIZE) {
			log.warn("프로필 이미지 용량 초과: {} bytes (최대 5MB)", file.getSize());
			return Optional.empty();
		}
		// saveAsWebpCompressed 로 변환 후 리턴턴
        return saveAsWebpCompressed(file, "profile", "profile", 500 * 1024);
    }

    /**
     * 회의 파일 저장 (예: https://i13a503.p.ssafy.io:3001/uploads/meeting-files/42/file_UUID.jpg)
     */
    public Optional<String> saveMeetingFile(MultipartFile file, Long meetingId) {
        return save(file, "meeting-files/" + meetingId, "file");
    }

    /**
     * 팀 이미지 저장 (예: https://i13a503.p.ssafy.io:3001/uploads/team-profile/42/teamImage_UUID.jpg)
     */
    public Optional<String> saveTeamImage(MultipartFile file, Long teamId) {
		if (file == null || file.isEmpty()) {
			return Optional.empty();
		}
		if (file.getSize() > MAX_PROFILE_OR_TEAM_IMAGE_SIZE) {
			log.warn("팀 이미지 용량 초과: {} bytes (최대 5MB), teamId={}", file.getSize(), teamId);
			return Optional.empty();
		}
		// saveAsWebpCompressed 로 변환 후 리턴
        return saveAsWebpCompressed(file, "team-profile/" + teamId, "teamImage", 500 * 1024);
    }

	/**
	 * 이미지를 WEBP로 변환하며 targetMaxBytes(약 500KB)를 넘지 않도록 품질을 조정하여 저장한다.
	 * 반환 값은 퍼블릭 URL.
	 */
	private Optional<String> saveAsWebpCompressed(MultipartFile file, String subDir, String prefix, int targetMaxBytes) {
		try {
			ImmutableImage image = ImmutableImage.loader().fromStream(file.getInputStream());

			int[] qualityCandidates = new int[] { 90, 80, 70, 60, 50, 40, 30, 20, 10 };
			byte[] bestBytes = null;
			for (int q : qualityCandidates) {
				WebpWriter writer = new WebpWriter(q, 4, 4, false);
				Path tmp = Files.createTempFile("img_", ".webp");
				try {
					image.output(writer, tmp);
					byte[] bytes = Files.readAllBytes(tmp);
					bestBytes = bytes;
					if (bytes.length <= targetMaxBytes) {
						break;
					}
				} finally {
					Files.deleteIfExists(tmp);
				}
			}

			if (bestBytes == null) {
				return Optional.empty();
			}

			String uuidName = prefix + "_" + UUID.randomUUID() + ".webp";
			Path dir = fileStorageLocation.resolve(subDir);
			Files.createDirectories(dir);
			Path target = dir.resolve(uuidName);
			Files.write(target, bestBytes, StandardOpenOption.CREATE, StandardOpenOption.TRUNCATE_EXISTING);

			log.info("Saved WEBP image: {} ({} bytes)", target, Files.size(target));
			return Optional.of("https://i13a503.p.ssafy.io:3001/uploads/" + subDir + "/" + uuidName);
		} catch (IOException e) {
			log.error("WEBP 변환/저장 실패", e);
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
            // 전체 URL에서 상대 경로 추출
            String relativePath = filePath.replaceFirst("^https://[^/]+/uploads/", "");
            
            // 실제 파일 경로를 만들기
            Path target = this.fileStorageLocation.resolve(relativePath).normalize();
            
            // 삭제 시도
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

package com.ssafy.aimeet.file.service;

import com.ssafy.aimeet.file.domain.MeetingFile;
import com.ssafy.aimeet.file.dto.FileResponse;
import com.ssafy.aimeet.file.repository.FileRepository;
import com.ssafy.aimeet.meeting.domain.Meeting;
import com.ssafy.aimeet.meeting.repository.MeetingRepository;
import com.ssafy.aimeet.user.domain.User;
import com.ssafy.aimeet.user.repository.UserRepository;
import org.springframework.transaction.annotation.Transactional;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.util.*;

@Slf4j
// @Service
@RequiredArgsConstructor
public class FileService {

    private final FileRepository fileRepository;
    private final UserRepository userRepository;
    private final MeetingRepository meetingRepository;

    private final FileStorageService fileStorageService;

    // 파일 업로드 확장자 제한
    private final Set<String> ALLOWED_EXTENSIONS = Set.of("jpg", "jpeg", "png", "pdf", "docx", "pptx", "xlsx", "zip", "txt", "csv", "mp4", "mp3");
    // 파일 크기 5MB 제한
    private final long MAX_FILE_SIZE = 5 * 1024 * 1024;

    @Transactional
    public Optional<MeetingFile> uploadFile(Long meetingId, Long uploaderId, MultipartFile file) {
        if (!isAllowedExtension(file)) {
            log.warn("허용되지 않은 확장자: {}", file.getOriginalFilename());
            return Optional.empty();
        }

        if (!isAllowedSize(file)) {
            log.warn("파일 크기 초과: {}", file.getOriginalFilename());
            return Optional.empty();
        }

        Optional<String> filePathOpt = fileStorageService.save(file, meetingId, uploaderId);
        if (filePathOpt.isEmpty()) {
            return Optional.empty();
        }
        String filePath = filePathOpt.get();

        Optional<User> uploaderOpt = userRepository.findById(uploaderId);
        Optional<Meeting> meetingOpt = meetingRepository.findById(meetingId);
        if (uploaderOpt.isEmpty() || meetingOpt.isEmpty())
            return Optional.empty();

        MeetingFile meetingFile = MeetingFile.builder()
                .user(uploaderOpt.get())
                .meeting(meetingOpt.get())
                .fileName(file.getOriginalFilename())
                .filePath(filePath)
                .build();

        fileRepository.save(meetingFile);
        return Optional.of(meetingFile);
    }

    @Transactional
    public List<MeetingFile> uploadFiles(Long meetingId, Long uploaderId, List<MultipartFile> files) {
        List<MeetingFile> result = new ArrayList<>();

        for (MultipartFile file : files) {
            uploadFile(meetingId, uploaderId, file)
                    .ifPresent(result::add);
        }

        return result;
    }

    @Transactional(readOnly = true)
    public List<FileResponse> getFilesByMeetingId(Long meetingId) {
        Meeting meeting = meetingRepository.findById(meetingId).orElseThrow();
        List<MeetingFile> meetingFiles = fileRepository.findByMeeting(meeting);
        List<FileResponse> responses = new ArrayList<>();

        for (MeetingFile file : meetingFiles) {
            responses.add(FileResponse.from(file));
        }

        return responses;
    }

    @Transactional
    public boolean deleteFile(Long fileId, Long requesterId) {
        Optional<MeetingFile> file = fileRepository.findById(fileId);
        if (file.isEmpty()) // 파일이 존재하지 않을 시 false 반환
            return false;
        MeetingFile meetingfile = file.get();

        // 권한 확인
        // 1. 업로드한 자
        boolean isUploader = meetingfile.getUser().getUserId().equals(requesterId);

        // 2. 미팅 생성자
        Meeting meeting = meetingfile.getMeeting();
        boolean isMeetingCreator = meeting.getCreator().getUserId().equals(requesterId);

        // 3. 팀 관리자
        boolean isTeamLeader = meeting.getTeam().getLeader().getUserId().equals(requesterId);

        if (!isUploader && !isMeetingCreator && !isTeamLeader)
            return false;

        boolean deleted = fileStorageService.delete(meetingfile.getFilePath());
        if (!deleted)
            return false;
        fileRepository.delete(meetingfile);
        return true;
    }

    // 파일 확장자 검토 함수
    public boolean isAllowedExtension(MultipartFile file) {
        String fileName = file.getOriginalFilename();
        if (fileName == null || !fileName.contains(".")) return false;

        String ext = fileName.substring(fileName.lastIndexOf('.') + 1).toLowerCase();
        return ALLOWED_EXTENSIONS.contains(ext);
    }

    // 파일 크기 검토 함수
    public boolean isAllowedSize(MultipartFile file) {
        return file.getSize() <= MAX_FILE_SIZE;
    }

    // 파일 아이디 확인
    public MeetingFile getFileById(Long fileId) {
        return fileRepository.findById(fileId).orElse(null);
    }
}

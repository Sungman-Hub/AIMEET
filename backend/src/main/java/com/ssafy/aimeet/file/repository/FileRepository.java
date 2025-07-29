package com.ssafy.aimeet.file.repository;

import com.ssafy.aimeet.file.domain.MeetingFile;
import com.ssafy.aimeet.meeting.domain.Meeting;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.Optional;

import java.util.List;

@Repository
public interface FileRepository extends JpaRepository<MeetingFile, Long> {
    Optional<MeetingFile> findById(Long fileId);
    List<MeetingFile> findByMeeting(Meeting meeting);
}

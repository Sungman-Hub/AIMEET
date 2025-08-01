package com.ssafy.aimeet.attendance.repository;

import com.ssafy.aimeet.attendance.domain.AttendanceLog;
import com.ssafy.aimeet.meeting.domain.Meeting;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.*;

@Repository
public interface AttendanceLogRepository extends JpaRepository<AttendanceLog, Long> {
    // 출석 로그 조회
    List<AttendanceLog> findByMeeting(Meeting meeting);
}
package com.ssafy.aimeet.attendance.repository;

import com.ssafy.aimeet.attendance.domain.AttendanceLog;
import com.ssafy.aimeet.meeting.domain.Meeting;
import com.ssafy.aimeet.user.domain.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface AttendanceLogRepository extends JpaRepository<AttendanceLog, Long> {

    // 회의와 유저로 출석 로그 찾기
    Optional<AttendanceLog> findByMeetingAndUser(Meeting meeting, User user);

}

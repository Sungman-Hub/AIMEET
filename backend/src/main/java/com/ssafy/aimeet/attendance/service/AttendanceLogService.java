package com.ssafy.aimeet.attendance.service;

import com.ssafy.aimeet.attendance.domain.AttendanceLog;
import com.ssafy.aimeet.attendance.dto.AttendanceLogRequest;
import com.ssafy.aimeet.attendance.repository.AttendanceLogRepository;
import com.ssafy.aimeet.meeting.domain.Meeting;
import com.ssafy.aimeet.meeting.repository.MeetingRepository;
import com.ssafy.aimeet.user.domain.User;
import com.ssafy.aimeet.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.Optional;

@Service
@RequiredArgsConstructor
public class AttendanceLogService {

    private final AttendanceLogRepository attendanceLogRepository;
    private final UserRepository userRepository;
    private final MeetingRepository meetingRepository;

    @Transactional
    public boolean saveAttendanceLog(AttendanceLogRequest request) {
        Optional<User> userOpt = userRepository.findById(request.userId());
        Optional<Meeting> meetingOpt = meetingRepository.findById(request.meetingId());

        if (userOpt.isEmpty() || meetingOpt.isEmpty()) {
            return false;  // 존재하지 않는 사용자 or 회의
        }

        Meeting meeting = meetingOpt.get();

        if (Instant.now().isBefore(meeting.getStartTime())) {
            System.out.println("startTime" + meeting.getStartTime());
            System.out.println("now" + Instant.now());
            return false; // 회의 시작 전
        }

        AttendanceLog log = AttendanceLog.builder()
                .user(userOpt.get())
                .meeting(meetingOpt.get())
                .joinedAt(request.joinedAt())
                .leftAt(Instant.now())
                .build();

        attendanceLogRepository.save(log);
        return true;
    }
}

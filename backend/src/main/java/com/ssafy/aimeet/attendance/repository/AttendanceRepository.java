package com.ssafy.aimeet.attendance.repository;

import com.ssafy.aimeet.attendance.domain.Attendance;
import com.ssafy.aimeet.meeting.domain.Meeting;
import com.ssafy.aimeet.meeting.dto.MeetingAttendeeRow;
import com.ssafy.aimeet.user.domain.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.*;

@Repository
public interface AttendanceRepository extends JpaRepository<Attendance, Long> {
    // 출석 정보 조회
    Optional<Attendance> findByUserAndMeeting(User user, Meeting meeting);

    // 출석 정보 모두 조회
    List<Attendance> findByMeeting(Meeting meeting);

    // 해당 유저의 모든 출석 수
    int countByUser_UserId(Long userId);

    // 회의들에 대한 출석자를 한 번에 뽑아오기 (N+1 회피)
    @Query("""
        select new com.ssafy.aimeet.meeting.dto.MeetingAttendeeRow(
            a.meeting.meetingId,
            u.userId,
            u.nickname,
            u.profileImage,
            cast(a.attendanceStatus as string)
        )
        from Attendance a
        join a.user u
        where a.meeting in :meetings
        """)
    List<MeetingAttendeeRow> findAttendeesByMeetings(@Param("meetings") List<Meeting> meetings);
}

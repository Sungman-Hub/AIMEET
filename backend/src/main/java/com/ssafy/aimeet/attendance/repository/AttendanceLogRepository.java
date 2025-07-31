package com.ssafy.aimeet.attendance.repository;

import com.ssafy.aimeet.attendance.domain.AttendanceLog;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface AttendanceLogRepository extends JpaRepository<AttendanceLog, Long> {
}

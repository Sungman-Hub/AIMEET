package com.ssafy.aimeet.stt.repository;

import com.ssafy.aimeet.meeting.domain.Meeting;
import com.ssafy.aimeet.stt.domain.SttLog;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.time.Instant;
import java.util.List;

@Repository
public interface STTRepository extends JpaRepository<SttLog, Long> {
    List<SttLog> findByMeetingOrderByCreatedAtAsc(Meeting meeting);
    List<SttLog> findByCreatedAtBefore(Instant cutoff);
}

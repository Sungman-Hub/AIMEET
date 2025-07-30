package com.ssafy.aimeet.meeting.repository;

import com.ssafy.aimeet.meeting.domain.Meeting;
import com.ssafy.aimeet.team.domain.Team;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface MeetingRepository extends JpaRepository<Meeting, Long> {
    List<Meeting> findByTeamOrderByStartTimeDesc(Team team);
    List<Meeting> findByTeamOrderByStartTimeAsc(Team team);
}

package com.ssafy.aimeet.meeting.repository;

import com.ssafy.aimeet.common.enums.MeetingStatus;
import com.ssafy.aimeet.meeting.domain.Meeting;
import com.ssafy.aimeet.team.domain.Team;
import com.ssafy.aimeet.user.domain.User;
import io.lettuce.core.dynamic.annotation.Param;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.time.Instant;
import java.util.List;

@Repository
public interface MeetingRepository extends JpaRepository<Meeting, Long> {
    List<Meeting> findByTeamOrderByStartTimeDesc(Team team);
    List<Meeting> findByTeamOrderByStartTimeAsc(Team team);

    @Query("""
        SELECT COUNT(m) 
        FROM Meeting m
        WHERE m.team.teamId IN (
            SELECT tm.team.teamId 
            FROM TeamMember tm 
            WHERE tm.user.userId = :userId AND tm.status = 'ACCEPTED'
        )
    """)
    int countMeetingsByUserTeams(@Param("userId") Long userId);

    long deleteByTeamAndCreatorAndMeetingStatusAndStartTimeAfter(
            Team team,
            User creator,
            MeetingStatus meetingStatus,
            Instant now
    );

    /** 회원이 생성한 '예약(SCHEDULED)'이며 '현재 시각 이후' 회의를 일괄 삭제 */
    long deleteByCreatorAndMeetingStatusAndStartTimeAfter(
            User creator,
            MeetingStatus meetingStatus,
            Instant now
    );
}

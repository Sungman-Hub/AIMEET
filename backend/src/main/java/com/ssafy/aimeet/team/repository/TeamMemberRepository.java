package com.ssafy.aimeet.team.repository;

import com.ssafy.aimeet.common.enums.MemberStatus;
import com.ssafy.aimeet.team.domain.Team;
import com.ssafy.aimeet.team.domain.TeamMember;
import com.ssafy.aimeet.user.domain.User;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface TeamMemberRepository extends JpaRepository<TeamMember, Long> {

    /**
     * 팀과 사용자로 멤버 조회
     */
    Optional<TeamMember> findByTeamAndUser(Team team, User user);

    /**
     * 팀의 모든 멤버 조회
     */
    List<TeamMember> findByTeam(Team team);

    /**
     * 팀의 특정 상태 멤버 조회
     */
    List<TeamMember> findByTeamAndStatus(Team team, MemberStatus status);

    /**
     * 사용자가 속한 모든 팀 조회
     */
    List<TeamMember> findByUser(User user);

    /**
     * 사용자가 속한 특정 상태의 팀 조회
     */
    List<TeamMember> findByUserAndStatus(User user, MemberStatus status);

    /**
     * 팀의 수락된 멤버 수 조회
     */
    @Query("SELECT COUNT(tm) FROM TeamMember tm WHERE tm.team = :team AND tm.status = 'ACCEPTED'")
    int countAcceptedMembersByTeam(@Param("team") Team team);

    /**
     * 팀의 대기 중인 멤버 조회 (페이징)
     */
    @Query("SELECT tm FROM TeamMember tm WHERE tm.team = :team AND tm.status = 'PENDING'")
    Page<TeamMember> findPendingMembersByTeam(@Param("team") Team team, Pageable pageable);

    /**
     * 팀의 수락된 멤버 조회 (페이징)
     */
    @Query("SELECT tm FROM TeamMember tm WHERE tm.team = :team AND tm.status = 'ACCEPTED' ORDER BY tm.joinedAt ASC")
    Page<TeamMember> findAcceptedMembersByTeam(@Param("team") Team team, Pageable pageable);

    /**
     * 사용자가 해당 팀의 멤버인지 확인
     */
    boolean existsByTeamAndUser(Team team, User user);

    /**
     * 사용자가 해당 팀의 수락된 멤버인지 확인
     */
    @Query("SELECT COUNT(tm) > 0 FROM TeamMember tm WHERE tm.team = :team AND tm.user = :user AND tm.status = 'ACCEPTED'")
    boolean existsByTeamAndUserAndAccepted(@Param("team") Team team, @Param("user") User user);

    /**
     * 팀에서 사용자 삭제
     */
    void deleteByTeamAndUser(Team team, User user);

    /**
     * 사용자별 가입한 팀 수 조회 (수락된 상태만)
     */
    @Query("SELECT COUNT(tm) FROM TeamMember tm WHERE tm.user = :user AND tm.status = 'ACCEPTED'")
    long countAcceptedTeamsByUser(@Param("user") User user);

    /**
     * 팀별 멤버 목록 조회 (사용자 정보 포함 - fetch join)
     */
    @Query("SELECT tm FROM TeamMember tm JOIN FETCH tm.user WHERE tm.team = :team AND tm.status = :status")
    List<TeamMember> findByTeamAndStatusWithUser(@Param("team") Team team, @Param("status") MemberStatus status);

    /**
     * 사용자별 팀 목록 조회 (팀 정보 포함 - fetch join)
     */
    @Query("SELECT tm FROM TeamMember tm JOIN FETCH tm.team WHERE tm.user = :user AND tm.status = :status")
    List<TeamMember> findByUserAndStatusWithTeam(@Param("user") User user, @Param("status") MemberStatus status);

    /**
     * 팀의 모든 멤버 삭제 (PENDING, ACCEPTED 모든 상태)
     */
    @Query("DELETE FROM TeamMember tm WHERE tm.team = :team")
    int deleteByTeam(@Param("team") Team team);

    /**
     * 팀의 총 멤버 수 조회 (수락된 멤버 + 대기 중인 요청)
     */
    @Query("SELECT COUNT(tm) FROM TeamMember tm WHERE tm.team = :team")
    long countTotalMembersByTeam(@Param("team") Team team);

    /**
     * 유저의 가입된 팀의 갯수
     */
    int countByUser_UserIdAndStatus(Long userId, MemberStatus status); // status = 'ACCEPTED'

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("delete from TeamMember tm where tm.user = :user")
    void deleteAllByUser(@Param("user") User user);
}
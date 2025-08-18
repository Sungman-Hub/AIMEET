package com.ssafy.aimeet.team.service;

import com.ssafy.aimeet.common.enums.MeetingStatus;
import com.ssafy.aimeet.common.enums.MemberStatus;
import com.ssafy.aimeet.common.security.JwtProvider;
import com.ssafy.aimeet.meeting.repository.MeetingRepository;
import com.ssafy.aimeet.team.domain.Team;
import com.ssafy.aimeet.team.domain.TeamMember;
import com.ssafy.aimeet.team.dto.*;
import com.ssafy.aimeet.team.dto.TeamJoinRequestResult;
import com.ssafy.aimeet.team.repository.TeamMemberRepository;
import com.ssafy.aimeet.team.repository.TeamRepository;
import com.ssafy.aimeet.user.domain.User;
import com.ssafy.aimeet.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.security.access.AccessDeniedException;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

@Slf4j
@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class TeamMemberService {

    private final TeamMemberRepository teamMemberRepository;
    private final MeetingRepository meetingRepository;
    private final TeamRepository teamRepository;
    private final UserRepository userRepository;
    private final JwtProvider jwtProvider;

    /**
     * 팀 가입 요청
     */
    @Transactional
    public TeamMemberResponseDto requestJoinTeam(Long userId, TeamMemberRequestDto requestDto) {
        // 사용자 존재 확인
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("사용자를 찾을 수 없습니다."));

        // 팀 존재 확인
        Team team = teamRepository.findById(requestDto.getTeamId())
                .orElseThrow(() -> new RuntimeException("팀을 찾을 수 없습니다."));
        


        // 1. 팀장이 요청을 받지 않는 상태 확인 (adminLocked 우선 확인)
        if (team.getAdminLocked()) {
            log.error("팀장이 요청을 받지 않는 상태입니다 - teamId: {}, adminLocked: {}", team.getTeamId(), team.getAdminLocked());
            throw new RuntimeException("팀장이 현재 요청을 받지 않는 상태입니다.");
        }
        
        // 2. 팀 잠금 상태 확인 (adminLocked가 false일 때만 확인)
        if (team.getLocked()) {
            log.error("팀이 잠겨있어 가입할 수 없습니다 - teamId: {}, locked: {}", team.getTeamId(), team.getLocked());
            throw new RuntimeException("팀이 잠겨있어 가입할 수 없습니다.");
        }

        // 이미 멤버인지 확인
        Optional<TeamMember> existingMember = teamMemberRepository.findByTeamAndUser(team, user);
        if (existingMember.isPresent()) {
            if (existingMember.get().getStatus() == MemberStatus.ACCEPTED) {
                throw new RuntimeException("이미 팀의 멤버입니다. 중복 가입 요청이 불가능합니다.");
            } else {
                throw new RuntimeException("이미 가입 요청이 존재합니다. 대기 중인 요청을 확인해주세요.");
            }
        }

        // 3. 팀 정원 확인 (currentMember < maxMember)
        long currentAcceptedCount = teamMemberRepository.countAcceptedMembersByTeam(team);
        
        log.info("팀 정원 확인 - teamId: {}, maxMembers: {}, currentAccepted: {}", 
                team.getTeamId(), team.getMaxMembers(), currentAcceptedCount);
        
        if (currentAcceptedCount >= team.getMaxMembers()) {
            String message = String.format("팀 정원이 가득 찼습니다. (최대: %d명, 현재: %d명)", team.getMaxMembers(), currentAcceptedCount);
            throw new RuntimeException(message);
        }

        // 팀 멤버 요청 생성
        TeamMember teamMember = TeamMember.builder()
                .team(team)
                .user(user)
                .status(MemberStatus.PENDING)
                .build();
        TeamMember savedTeamMember = teamMemberRepository.save(teamMember);

        log.info("팀 가입 요청 완료. 팀 ID: {}, 사용자 ID: {}, 현재 수락된 멤버 수: {}", 
                requestDto.getTeamId(), userId, currentAcceptedCount);

        return TeamMemberResponseDto.from(savedTeamMember);
    }

    /**
     * 팀 가입 요청 정보 조회 (알림 생성용)
     */
    public TeamJoinRequestResult getJoinRequestInfo(Long requesterId, Long teamId) {
        log.info("팀 가입 요청 정보 조회. requesterId: {}, teamId: {}", requesterId, teamId);
        
        User requester = userRepository.findById(requesterId)
                .orElseThrow(() -> new RuntimeException("요청자를 찾을 수 없습니다."));
        
        Team team = teamRepository.findById(teamId)
                .orElseThrow(() -> new RuntimeException("팀을 찾을 수 없습니다."));
        
        return new TeamJoinRequestResult(
            team.getLeader().getUserId(),
            requester.getNickname(),
            team.getName()
        );
    }

    /**
     * 팀 가입 요청 처리 (승인/거절)
     */
    @Transactional
    public TeamMemberResponseDto processJoinRequest(Long teamId, Long requestUserId, Long leaderId, Boolean accept) {
        Team team = teamRepository.findById(teamId)
                .orElseThrow(() -> new RuntimeException("팀을 찾을 수 없습니다."));

        // 팀장 권한 확인
        if (!team.getLeader().getUserId().equals(leaderId)) {
            throw new RuntimeException("팀장만 요청을 처리할 수 있습니다.");
        }

        User requestUser = userRepository.findById(requestUserId)
                .orElseThrow(() -> new RuntimeException("사용자를 찾을 수 없습니다."));

        TeamMember teamMember = teamMemberRepository.findByTeamAndUser(team, requestUser)
                .orElseThrow(() -> new RuntimeException("팀 멤버를 찾을 수 없습니다."));

        // PENDING 상태가 아니면 처리할 수 없음
        if (teamMember.getStatus() != MemberStatus.PENDING) {
            throw new RuntimeException("처리할 수 있는 요청이 아닙니다.");
        }

        if (accept) {
            // 승인 전 팀 정원 재확인
            long currentMemberCount = teamMemberRepository.countAcceptedMembersByTeam(team);
            if (currentMemberCount >= team.getMaxMembers()) {
                throw new RuntimeException("팀 정원이 가득 찼습니다.");
            }

            teamMember.updateStatus(MemberStatus.ACCEPTED);
            log.info("팀 가입 승인 완료. 팀 ID: {}, 사용자 ID: {}", teamId, requestUserId);
            return TeamMemberResponseDto.from(teamMember);
        } else {
            // 거절 시 요청 삭제
            teamMemberRepository.delete(teamMember);
            log.info("팀 가입 거절 완료. 팀 ID: {}, 사용자 ID: {}", teamId, requestUserId);
            return null;
        }
    }

    /**
     * 팀 멤버 강퇴
     */
    @Transactional
    public void kickMember(Long teamId, Long targetUserId, Long leaderId) {
        Team team = teamRepository.findById(teamId)
                .orElseThrow(() -> new RuntimeException("팀을 찾을 수 없습니다."));

        // 팀장 권한 확인
        if (!team.getLeader().getUserId().equals(leaderId)) {
            throw new RuntimeException("팀장만 멤버를 강퇴할 수 있습니다.");
        }

        // 팀장 자신을 강퇴할 수 없음
        if (targetUserId.equals(leaderId)) {
            throw new RuntimeException("팀장은 자신을 강퇴할 수 없습니다.");
        }

        User targetUser = userRepository.findById(targetUserId)
                .orElseThrow(() -> new RuntimeException("사용자를 찾을 수 없습니다."));

        TeamMember teamMember = teamMemberRepository.findByTeamAndUser(team, targetUser)
                .orElseThrow(() -> new RuntimeException("팀 멤버를 찾을 수 없습니다."));

        teamMemberRepository.delete(teamMember);

        log.info("팀 멤버 강퇴 완료. 팀 ID: {}, 강퇴된 사용자 ID: {}, 팀장 ID: {}", teamId, targetUserId, leaderId);
    }

    /**
     * 팀 탈퇴 (사용자 본인이 탈퇴)
     */
    @Transactional
    public void leaveTeam(Long teamId, Long userId) {
        log.info("팀 탈퇴 요청. teamId: {}, userId: {}", teamId, userId);
        
        Team team = teamRepository.findById(teamId)
                .orElseThrow(() -> new RuntimeException("팀을 찾을 수 없습니다."));

        User user = userRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("사용자를 찾을 수 없습니다."));

        // 팀장은 탈퇴할 수 없음
        if (team.getLeader().getUserId().equals(userId)) {
            log.error("팀장은 탈퇴할 수 없습니다 - teamId: {}, userId: {}", teamId, userId);
            throw new RuntimeException("팀장은 탈퇴할 수 없습니다. 팀장을 위임하거나 팀을 삭제해주세요.");
        }

        // 탈퇴자가 생성한 '미시작 회의' 모두 삭제 (SCHEDULED + start_time > now)
        long deletedMeetings = meetingRepository
                .deleteByTeamAndCreatorAndMeetingStatusAndStartTimeAfter(
                        team, user, MeetingStatus.SCHEDULED, Instant.now()
                );
        log.info("미시작 회의 {}건 삭제 - teamId: {}, userId: {}", deletedMeetings, teamId, userId);

        // 팀 멤버 조회 및 ACCEPTED 상태 확인
        TeamMember teamMember = teamMemberRepository.findByTeamAndUser(team, user)
                .orElseThrow(() -> {
                    log.error("팀 멤버를 찾을 수 없습니다 - teamId: {}, userId: {}", teamId, userId);
                    return new RuntimeException("해당 팀의 멤버가 아닙니다.");
                });

        // ACCEPTED 상태가 아니면 탈퇴 불가
        if (teamMember.getStatus() != MemberStatus.ACCEPTED) {
            log.error("ACCEPTED 상태가 아닌 멤버는 탈퇴할 수 없습니다 - teamId: {}, userId: {}, status: {}", 
                    teamId, userId, teamMember.getStatus());
            throw new RuntimeException("팀에 정식으로 가입된 멤버만 탈퇴할 수 있습니다.");
        }

        // 팀 멤버 삭제
        teamMemberRepository.delete(teamMember);
        
        // 탈퇴 후 현재 멤버 수 확인
        long newCurrentAcceptedCount = teamMemberRepository.countAcceptedMembersByTeam(team);
        
        // 인원이 가득 찼다가 나간 경우 잠금 상태 처리
        if (team.getLocked() && newCurrentAcceptedCount < team.getMaxMembers()) {
            // adminLocked=true인 경우 잠금 상태 유지
            if (team.getAdminLocked()) {
                log.info("관리자 잠금 상태로 인해 팀 잠금 상태 유지 - teamId: {}, currentMembers: {}, maxMembers: {}, locked: {}, adminLocked: {}", 
                        team.getTeamId(), newCurrentAcceptedCount, team.getMaxMembers(), team.getLocked(), team.getAdminLocked());
            } 
            // adminLocked=false인 경우 잠금 해제
            else {
                log.info("팀 멤버가 줄어들어 잠금을 해제합니다 - teamId: {}, currentMembers: {}, maxMembers: {}", 
                        team.getTeamId(), newCurrentAcceptedCount, team.getMaxMembers());
                team.unlockTeam();
            }
        }

        log.info("팀 탈퇴 완료. teamId: {}, userId: {}, 현재 멤버 수: {}, 팀 잠금 상태: {}", 
                teamId, userId, newCurrentAcceptedCount, team.getLocked());
    }

    /**
     * 팀의 대기 중인 멤버 목록 조회
     */
    public Page<TeamMemberResponseDto> getPendingMembers(Long teamId, Long leaderId, int page, int size) {
        Team team = teamRepository.findById(teamId)
                .orElseThrow(() -> new RuntimeException("팀을 찾을 수 없습니다."));

        // 팀장 권한 확인
        if (!team.getLeader().getUserId().equals(leaderId)) {
            throw new RuntimeException("팀장만 대기 중인 멤버 목록을 조회할 수 있습니다.");
        }

        Pageable pageable = PageRequest.of(page, size, Sort.by(Sort.Direction.ASC, "teamMemberId"));
        Page<TeamMember> pendingMembers = teamMemberRepository.findPendingMembersByTeam(team, pageable);

        return pendingMembers.map(TeamMemberResponseDto::from);
    }

    /**
     * 팀의 수락된 멤버 목록 조회
     */
    public Page<TeamMemberResponseDto> getAcceptedMembers(Long teamId, int page, int size) {
        Team team = teamRepository.findById(teamId)
                .orElseThrow(() -> new RuntimeException("팀을 찾을 수 없습니다."));

        Pageable pageable = PageRequest.of(page, size, Sort.by(Sort.Direction.ASC, "joinedAt"));
        Page<TeamMember> acceptedMembers = teamMemberRepository.findAcceptedMembersByTeam(team, pageable);

        return acceptedMembers.map(TeamMemberResponseDto::from);
    }

    /**
     * 팀의 대기 중인 멤버 요청 목록 조회
     */
    public List<TeamMemberRequestListResponseDto> getPendingRequests(Long teamId) {
        Team team = teamRepository.findById(teamId)
                .orElseThrow(() -> new RuntimeException("팀을 찾을 수 없습니다."));

        List<TeamMember> pendingMembers = teamMemberRepository.findByTeamAndStatusWithUser(
                team, MemberStatus.PENDING);

        return pendingMembers.stream()
                .map(TeamMemberRequestListResponseDto::from)
                .toList();
    }

    /**
     * 사용자가 속한 팀 목록 조회 (수락된 상태만)
     */
    public List<TeamMemberResponseDto> getUserTeams(Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("사용자를 찾을 수 없습니다."));

        List<TeamMember> userTeams = teamMemberRepository.findByUserAndStatusWithTeam(user, MemberStatus.ACCEPTED);

        return userTeams.stream()
                .map(TeamMemberResponseDto::from)
                .toList();
    }

    /**
     * 팀 멤버 여부 확인
     */
    public boolean isTeamMember(Long teamId, Long userId) {
        Team team = teamRepository.findById(teamId)
                .orElseThrow(() -> new RuntimeException("팀을 찾을 수 없습니다."));

        User user = userRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("사용자를 찾을 수 없습니다."));

        return teamMemberRepository.existsByTeamAndUserAndAccepted(team, user);
    }

    /**
     * 팀의 ACCEPTED 멤버 여부 확인
     */
    public boolean isAcceptedTeamMember(Long teamId, Long userId) {
        log.info("팀 ACCEPTED 멤버 확인. teamId: {}, userId: {}", teamId, userId);
        
        Team team = teamRepository.findById(teamId)
                .orElseThrow(() -> new RuntimeException("팀을 찾을 수 없습니다."));

        User user = userRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("사용자를 찾을 수 없습니다."));

        boolean isAccepted = teamMemberRepository.existsByTeamAndUserAndAccepted(team, user);
        
        log.info("팀 ACCEPTED 멤버 확인 결과. teamId: {}, userId: {}, isAccepted: {}", 
                teamId, userId, isAccepted);
        
        return isAccepted;
    }

    /**
     * 팀 멤버 요청 수락
     */
    @Transactional
    public void acceptTeamMember(Long teamMemberId) {
        TeamMember teamMember = teamMemberRepository.findById(teamMemberId)
                .orElseThrow(() -> new RuntimeException("팀 멤버 요청을 찾을 수 없습니다."));

        // PENDING 상태가 아니면 처리할 수 없음
        if (teamMember.getStatus() != MemberStatus.PENDING) {
            throw new RuntimeException("처리할 수 있는 요청이 아닙니다.");
        }

        // 승인 전 팀 정원 재확인
        long currentMemberCount = teamMemberRepository.countAcceptedMembersByTeam(teamMember.getTeam());
        if (currentMemberCount >= teamMember.getTeam().getMaxMembers()) {
            throw new RuntimeException("팀 정원이 가득 찼습니다.");
        }

        teamMember.accept();
        log.info("팀 가입 승인 완료. 팀 멤버 ID: {}", teamMemberId);
    }

    /**
     * 대기 중인 팀 멤버 요청 삭제
     */
    @Transactional
    public void deletePendingRequest(Long teamMemberId) {
        TeamMember teamMember = teamMemberRepository.findById(teamMemberId)
                .orElseThrow(() -> new RuntimeException("팀 멤버 요청을 찾을 수 없습니다."));

        // PENDING 상태인지 확인
        if (teamMember.getStatus() != MemberStatus.PENDING) {
            throw new RuntimeException("대기 중인 요청만 삭제할 수 있습니다.");
        }

        // TODO: 추후 요청자가 해당 팀의 관리자인지 확인하는 로직 추가 필요
        // 현재는 임시로 모든 요청 허용
        // if (!isTeamAdmin(requesterId, teamMember.getTeam().getTeamId())) {
        //     throw new RuntimeException("팀 관리자만 요청을 삭제할 수 있습니다.");
        // }

        teamMemberRepository.delete(teamMember);

        log.info("팀 가입 요청 삭제 완료. 팀 멤버 ID: {}, 팀 ID: {}, 사용자 ID: {}",
                teamMemberId, teamMember.getTeam().getTeamId(), teamMember.getUser().getUserId());
    }

    /**
     * 팀장 권한으로 대기 중인 멤버 요청 목록 조회
     */
    public List<TeamMemberPendingResponseDto> getPendingRequestsByLeader(Long teamId, Long leaderId) {
        log.info("팀장 권한으로 대기 중인 멤버 요청 목록 조회. teamId: {}, leaderId: {}", teamId, leaderId);
        
        Team team = teamRepository.findById(teamId)
                .orElseThrow(() -> {
                    log.error("팀을 찾을 수 없습니다 - teamId: {}", teamId);
                    return new RuntimeException("팀을 찾을 수 없습니다.");
                });

        // 팀장 권한 확인
        if (!team.getLeader().getUserId().equals(leaderId)) {
            log.error("권한 없음 - 팀장 ID: {}, 요청자 ID: {}", team.getLeader().getUserId(), leaderId);
            throw new RuntimeException("팀장만 대기 중인 멤버 요청을 조회할 수 있습니다.");
        }

        List<TeamMember> pendingMembers = teamMemberRepository.findByTeamAndStatusWithUser(
            team, MemberStatus.PENDING);

        log.info("대기 중인 멤버 요청 목록 조회 완료. teamId: {}, count: {}", teamId, pendingMembers.size());

        return pendingMembers.stream()
                .map(TeamMemberPendingResponseDto::from)
                .toList();
    }

    /**
     * 팀장 권한으로 팀 멤버 삭제
     */
    @Transactional
    public TeamMemberDeletionResult deleteTeamMemberByLeader(Long teamMemberId, Long leaderId) {
        log.info("팀장 권한으로 팀 멤버 삭제. teamMemberId: {}, leaderId: {}", teamMemberId, leaderId);
        
        TeamMember teamMember = teamMemberRepository.findById(teamMemberId)
                .orElseThrow(() -> {
                    log.error("팀 멤버를 찾을 수 없습니다 - teamMemberId: {}", teamMemberId);
                    return new RuntimeException("팀 멤버를 찾을 수 없습니다.");
                });

        Team team = teamMember.getTeam();
        
        // 팀장 권한 확인
        if (!team.getLeader().getUserId().equals(leaderId)) {
            log.error("권한 없음 - 팀장 ID: {}, 요청자 ID: {}", team.getLeader().getUserId(), leaderId);
            throw new RuntimeException("팀장만 멤버를 삭제할 수 있습니다.");
        }

        // 팀장 자신을 삭제할 수 없음
        if (teamMember.getUser().getUserId().equals(leaderId)) {
            log.error("팀장은 자신을 삭제할 수 없습니다 - teamMemberId: {}, leaderId: {}", teamMemberId, leaderId);
            throw new RuntimeException("팀장은 자신을 삭제할 수 없습니다.");
        }

        // 삭제 전 정보 저장
        String status = teamMember.getStatus().toString();
        Long deletedUserId = teamMember.getUser().getUserId();
        String teamName = team.getName();

        // 강퇴 대상이 'ACCEPTED' 멤버였다면
        if ("ACCEPTED".equals(status)) {
            // 강퇴 대상 유저 엔티티 필요
            User deletedUser = teamMember.getUser();

            // 그 멤버가 해당 팀에서 만든 '미시작 예약 회의' 전체 삭제 (OPEN은 제외)
            long deletedMeetings = meetingRepository.deleteByTeamAndCreatorAndMeetingStatusAndStartTimeAfter(
                    team,
                    deletedUser,
                    MeetingStatus.SCHEDULED,
                    Instant.now()
            );
            log.info("강퇴로 인한 예약 회의 {}건 삭제 - teamId: {}, deletedUserId: {}", deletedMeetings, team.getTeamId(), deletedUserId);
        }

        // 팀 멤버 삭제
        teamMemberRepository.delete(teamMember);
        
        // 삭제 후 현재 멤버 수 확인
        long newCurrentAcceptedCount = teamMemberRepository.countAcceptedMembersByTeam(team);
        
        // 인원이 가득 찼다가 나간 경우 잠금 상태 처리
        if (team.getLocked() && newCurrentAcceptedCount < team.getMaxMembers()) {
            // adminLocked=true인 경우 잠금 상태 유지
            if (team.getAdminLocked()) {
                log.info("관리자 잠금 상태로 인해 팀 잠금 상태 유지 - teamId: {}, currentMembers: {}, maxMembers: {}, locked: {}, adminLocked: {}", 
                        team.getTeamId(), newCurrentAcceptedCount, team.getMaxMembers(), team.getLocked(), team.getAdminLocked());
            } 
            // adminLocked=false인 경우 잠금 해제
            else {
                log.info("팀 멤버가 줄어들어 잠금을 해제합니다 - teamId: {}, currentMembers: {}, maxMembers: {}", 
                        team.getTeamId(), newCurrentAcceptedCount, team.getMaxMembers());
                team.unlockTeam();
            }
        }
        
        log.info("팀 멤버 삭제 완료. teamMemberId: {}, 팀 ID: {}, 삭제된 사용자 ID: {}, 팀장 ID: {}, 상태: {}, 현재 멤버 수: {}, 팀 잠금 상태: {}", 
                teamMemberId, team.getTeamId(), deletedUserId, leaderId, status, newCurrentAcceptedCount, team.getLocked());
        
        return new TeamMemberDeletionResult(status, deletedUserId, teamName);
    }

    /**
     * 팀장 권한으로 팀 가입 요청 수락
     */
    @Transactional
    public TeamAcceptanceResult acceptTeamMemberByLeader(Long teamMemberId, Long leaderId) {
        log.info("팀장 권한으로 팀 가입 요청 수락. teamMemberId: {}, leaderId: {}", teamMemberId, leaderId);
        
        TeamMember teamMember = teamMemberRepository.findById(teamMemberId)
                .orElseThrow(() -> {
                    log.error("팀 멤버 요청을 찾을 수 없습니다 - teamMemberId: {}", teamMemberId);
                    return new RuntimeException("팀 멤버 요청을 찾을 수 없습니다.");
                });

        Team team = teamMember.getTeam();
        
        // 팀장 권한 확인
        if (!team.getLeader().getUserId().equals(leaderId)) {
            log.error("권한 없음 - 팀장 ID: {}, 요청자 ID: {}", team.getLeader().getUserId(), leaderId);
            throw new RuntimeException("팀장만 가입 요청을 수락할 수 있습니다.");
        }

        // PENDING 상태가 아니면 처리할 수 없음
        if (teamMember.getStatus() != MemberStatus.PENDING) {
            log.error("처리할 수 있는 요청이 아닙니다 - teamMemberId: {}, status: {}", 
                    teamMemberId, teamMember.getStatus());
            throw new RuntimeException("처리할 수 있는 요청이 아닙니다.");
        }

        // 승인 전 팀 정원 재확인 (수락된 멤버만 확인)
        long currentAcceptedCount = teamMemberRepository.countAcceptedMembersByTeam(team);
        if (currentAcceptedCount >= team.getMaxMembers()) {
            log.error("팀 정원이 가득 찼습니다 - teamId: {}, currentAccepted: {}, maxMembers: {}", 
                    team.getTeamId(), currentAcceptedCount, team.getMaxMembers());
            String message = String.format("팀 정원이 가득 찼습니다. (최대: %d명, 현재: %d명)", team.getMaxMembers(), currentAcceptedCount);
            throw new RuntimeException(message);
        }

        // 상태를 ACCEPTED로 변경
        teamMember.accept();
        
        // 수락 후 현재 멤버 수 확인
        long newCurrentAcceptedCount = teamMemberRepository.countAcceptedMembersByTeam(team);
        
        // 팀 정원이 가득 찼는지 확인하고 자동으로 잠금
        if (newCurrentAcceptedCount >= team.getMaxMembers()) {
            log.info("팀 정원이 가득 찼습니다. 팀을 자동으로 잠급니다 - teamId: {}, currentMembers: {}, maxMembers: {}", 
                    team.getTeamId(), newCurrentAcceptedCount, team.getMaxMembers());
            team.lockTeam();
        }
        
        // 알림 생성을 위한 결과 객체 생성
        TeamAcceptanceResult result = TeamAcceptanceResult.builder()
                .teamMemberId(teamMember.getTeamMemberId())
                .userId(teamMember.getUser().getUserId())
                .nickname(teamMember.getUser().getNickname())
                .birth(teamMember.getUser().getBirth())
                .gender(teamMember.getUser().getGender())
                .profileImage(teamMember.getUser().getProfileImage())
                .teamId(team.getTeamId())
                .joinedAt(teamMember.getJoinedAt())
                .build();
        
        log.info("팀 가입 승인 완료. teamMemberId: {}, 팀 ID: {}, 사용자 ID: {}, 팀장 ID: {}, 현재 수락된 멤버 수: {}, 팀 잠금 상태: {}", 
                teamMemberId, team.getTeamId(), teamMember.getUser().getUserId(), leaderId, newCurrentAcceptedCount, team.getLocked());
        
        return result;
    }

    /**
     * 팀 멤버 목록 조회 (ACCEPTED 상태만)
     */
    public List<TeamMemberListResponseDto> getTeamMembers(Long teamId) {
        log.info("팀 멤버 목록 조회. teamId: {}", teamId);
        
        Team team = teamRepository.findById(teamId)
                .orElseThrow(() -> {
                    log.error("팀을 찾을 수 없습니다 - teamId: {}", teamId);
                    return new RuntimeException("해당하는 팀이 없습니다.");
                });

        List<TeamMember> acceptedMembers = teamMemberRepository.findByTeamAndStatusWithUser(team, MemberStatus.ACCEPTED);
        
        log.info("팀 멤버 목록 조회 완료. teamId: {}, count: {}", teamId, acceptedMembers.size());
        
        return acceptedMembers.stream()
                .map(TeamMemberListResponseDto::from)
                .toList();
    }

    public InviteLinkResponseDto generateInviteLink(Long teamId, Long userId) {
        Team team = teamRepository.findById(teamId)
                .orElseThrow(() -> new IllegalArgumentException("존재하지 않는 팀입니다."));

        if (!team.getLeader().getUserId().equals(userId)) {
            throw new AccessDeniedException("팀장만 초대 링크를 생성할 수 있습니다.");
        }

        // 팀 잠금 여부 확인
        if (Boolean.TRUE.equals(team.getLocked())) {
            throw new IllegalStateException("팀이 잠겨 있어 초대 링크를 생성할 수 없습니다.");
        }

        // 현재 가입 인원 수 체크
        int currentMembers = (int) teamMemberRepository.countAcceptedMembersByTeam(team);
        if (currentMembers >= team.getMaxMembers()) {
            throw new IllegalStateException("팀이 이미 최대 인원에 도달하여 초대 링크를 생성할 수 없습니다.");
        }

        String token = jwtProvider.generateInviteToken(teamId);
        String baseUrl = "https://i13a503.p.ssafy.io/invite";
        String inviteLink = baseUrl + "?token=" + token;

        return new InviteLinkResponseDto(inviteLink);
    }

    /**
     * 사용자의 팀 멤버십 정보 조회 (모든 상태 포함)
     */
    public List<UserTeamMembershipDto> getUserTeamMemberships(Long userId) {
        log.info("사용자 팀 멤버십 정보 조회. userId: {}", userId);
        
        User user = userRepository.findById(userId)
                .orElseThrow(() -> {
                    log.error("사용자를 찾을 수 없습니다 - userId: {}", userId);
                    return new RuntimeException("사용자를 찾을 수 없습니다.");
                });

        List<TeamMember> userTeamMemberships = teamMemberRepository.findByUser(user);
        
        List<UserTeamMembershipDto> result = userTeamMemberships.stream()
                .map(UserTeamMembershipDto::from)
                .toList();
        
        log.info("사용자 팀 멤버십 정보 조회 완료. userId: {}, count: {}", userId, result.size());
        
        return result;
    }

    /**
     * 사용자의 특정 상태 팀 멤버십 정보 조회
     */
    public List<UserTeamMembershipDto> getUserTeamMembershipsByStatus(Long userId, MemberStatus status) {
        log.info("사용자 팀 멤버십 정보 조회 (상태별). userId: {}, status: {}", userId, status);
        
        User user = userRepository.findById(userId)
                .orElseThrow(() -> {
                    log.error("사용자를 찾을 수 없습니다 - userId: {}", userId);
                    return new RuntimeException("사용자를 찾을 수 없습니다.");
                });

        List<TeamMember> userTeamMemberships = teamMemberRepository.findByUserAndStatus(user, status);
        
        List<UserTeamMembershipDto> result = userTeamMemberships.stream()
                .map(UserTeamMembershipDto::from)
                .toList();
        
        log.info("사용자 팀 멤버십 정보 조회 완료 (상태별). userId: {}, status: {}, count: {}", 
                userId, status, result.size());
        
        return result;
    }
} 
package com.ssafy.aimeet.team.service;

import com.ssafy.aimeet.common.enums.AttendanceStatus;
<<<<<<< HEAD
import com.ssafy.aimeet.common.enums.MemberStatus;
import com.ssafy.aimeet.common.security.JwtProvider;
import com.ssafy.aimeet.team.domain.Team;
import com.ssafy.aimeet.team.domain.TeamMember;
import com.ssafy.aimeet.team.dto.*;
=======
import com.ssafy.aimeet.team.domain.Team;
import com.ssafy.aimeet.team.domain.TeamMember;
import com.ssafy.aimeet.team.dto.TeamMemberRequestDto;
import com.ssafy.aimeet.team.dto.TeamMemberResponseDto;
import com.ssafy.aimeet.team.dto.TeamMemberRequestListResponseDto;
>>>>>>> feature/file-fixed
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
<<<<<<< HEAD
import org.springframework.security.access.AccessDeniedException;
=======
>>>>>>> feature/file-fixed

import java.util.List;
import java.util.Optional;

@Slf4j
@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class TeamMemberService {

    private final TeamMemberRepository teamMemberRepository;
    private final TeamRepository teamRepository;
    private final UserRepository userRepository;
<<<<<<< HEAD
    private final JwtProvider jwtProvider;
=======
>>>>>>> feature/file-fixed

    /**
     * 팀 가입 요청
     */
    @Transactional
    public TeamMemberResponseDto requestJoinTeam(Long userId, TeamMemberRequestDto requestDto) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("사용자를 찾을 수 없습니다."));

        Team team = teamRepository.findById(requestDto.getTeamId())
                .orElseThrow(() -> new RuntimeException("팀을 찾을 수 없습니다."));

        // 팀 잠금 상태 확인
        if (team.getLocked() || team.getAdminLocked()) {
            throw new RuntimeException("팀이 잠겨있어 가입할 수 없습니다.");
        }

        // 이미 멤버인지 확인
        Optional<TeamMember> existingMember = teamMemberRepository.findByTeamAndUser(team, user);
        if (existingMember.isPresent()) {
<<<<<<< HEAD
            if (existingMember.get().getStatus() == MemberStatus.ACCEPTED) {
=======
            if (existingMember.get().getStatus() == AttendanceStatus.ACCEPTED) {
>>>>>>> feature/file-fixed
                throw new RuntimeException("이미 팀의 멤버입니다.");
            } else {
                throw new RuntimeException("이미 가입 요청이 존재합니다.");
            }
        }

        // 팀 정원 확인
        long currentMemberCount = teamMemberRepository.countAcceptedMembersByTeam(team);
        if (currentMemberCount >= team.getMaxMembers()) {
            throw new RuntimeException("팀 정원이 가득 찼습니다.");
        }

        // 팀 멤버 요청 생성
        TeamMember teamMember = TeamMember.builder()
                .team(team)
                .user(user)
<<<<<<< HEAD
                .status(MemberStatus.PENDING)
                .build();

=======
                .status(AttendanceStatus.PENDING)
                .build();
                
>>>>>>> feature/file-fixed
        TeamMember savedTeamMember = teamMemberRepository.save(teamMember);

        log.info("팀 가입 요청 완료. 팀 ID: {}, 사용자 ID: {}", requestDto.getTeamId(), userId);

        return TeamMemberResponseDto.from(savedTeamMember);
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
<<<<<<< HEAD
        if (teamMember.getStatus() != MemberStatus.PENDING) {
=======
        if (teamMember.getStatus() != AttendanceStatus.PENDING) {
>>>>>>> feature/file-fixed
            throw new RuntimeException("처리할 수 있는 요청이 아닙니다.");
        }

        if (accept) {
            // 승인 전 팀 정원 재확인
            long currentMemberCount = teamMemberRepository.countAcceptedMembersByTeam(team);
            if (currentMemberCount >= team.getMaxMembers()) {
                throw new RuntimeException("팀 정원이 가득 찼습니다.");
            }

<<<<<<< HEAD
            teamMember.updateStatus(MemberStatus.ACCEPTED);
=======
            teamMember.updateStatus(AttendanceStatus.ACCEPTED);
>>>>>>> feature/file-fixed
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
     * 팀 탈퇴
     */
    @Transactional
    public void leaveTeam(Long teamId, Long userId) {
        Team team = teamRepository.findById(teamId)
                .orElseThrow(() -> new RuntimeException("팀을 찾을 수 없습니다."));

        User user = userRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("사용자를 찾을 수 없습니다."));

        // 팀장은 탈퇴할 수 없음
        if (team.getLeader().getUserId().equals(userId)) {
            throw new RuntimeException("팀장은 탈퇴할 수 없습니다. 팀장을 위임하거나 팀을 삭제해주세요.");
        }

        TeamMember teamMember = teamMemberRepository.findByTeamAndUser(team, user)
                .orElseThrow(() -> new RuntimeException("팀 멤버를 찾을 수 없습니다."));

        teamMemberRepository.delete(teamMember);

        log.info("팀 탈퇴 완료. 팀 ID: {}, 사용자 ID: {}", teamId, userId);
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
<<<<<<< HEAD
                team, MemberStatus.PENDING);
=======
            team, AttendanceStatus.PENDING);
>>>>>>> feature/file-fixed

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

<<<<<<< HEAD
        List<TeamMember> userTeams = teamMemberRepository.findByUserAndStatusWithTeam(user, MemberStatus.ACCEPTED);
=======
        List<TeamMember> userTeams = teamMemberRepository.findByUserAndStatusWithTeam(user, AttendanceStatus.ACCEPTED);
>>>>>>> feature/file-fixed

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
     * 팀 멤버 요청 수락
     */
    @Transactional
    public void acceptTeamMember(Long teamMemberId) {
        TeamMember teamMember = teamMemberRepository.findById(teamMemberId)
                .orElseThrow(() -> new RuntimeException("팀 멤버 요청을 찾을 수 없습니다."));

        // PENDING 상태가 아니면 처리할 수 없음
<<<<<<< HEAD
        if (teamMember.getStatus() != MemberStatus.PENDING) {
=======
        if (teamMember.getStatus() != AttendanceStatus.PENDING) {
>>>>>>> feature/file-fixed
            throw new RuntimeException("처리할 수 있는 요청이 아닙니다.");
        }

        // 승인 전 팀 정원 재확인
        long currentMemberCount = teamMemberRepository.countAcceptedMembersByTeam(teamMember.getTeam());
        if (currentMemberCount >= teamMember.getTeam().getMaxMembers()) {
            throw new RuntimeException("팀 정원이 가득 찼습니다.");
        }

        teamMember.accept();
<<<<<<< HEAD

=======
        
>>>>>>> feature/file-fixed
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
<<<<<<< HEAD
        if (teamMember.getStatus() != MemberStatus.PENDING) {
=======
        if (teamMember.getStatus() != AttendanceStatus.PENDING) {
>>>>>>> feature/file-fixed
            throw new RuntimeException("대기 중인 요청만 삭제할 수 있습니다.");
        }

        // TODO: 추후 요청자가 해당 팀의 관리자인지 확인하는 로직 추가 필요
        // 현재는 임시로 모든 요청 허용
        // if (!isTeamAdmin(requesterId, teamMember.getTeam().getTeamId())) {
        //     throw new RuntimeException("팀 관리자만 요청을 삭제할 수 있습니다.");
        // }

        teamMemberRepository.delete(teamMember);
<<<<<<< HEAD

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
    public void deleteTeamMemberByLeader(Long teamMemberId, Long leaderId) {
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

        // 팀 멤버 삭제
        teamMemberRepository.delete(teamMember);
        
        log.info("팀 멤버 삭제 완료. teamMemberId: {}, 팀 ID: {}, 삭제된 사용자 ID: {}, 팀장 ID: {}", 
                teamMemberId, team.getTeamId(), teamMember.getUser().getUserId(), leaderId);
    }

    /**
     * 팀장 권한으로 팀 가입 요청 수락
     */
    @Transactional
    public void acceptTeamMemberByLeader(Long teamMemberId, Long leaderId) {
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

        // 승인 전 팀 정원 재확인
        long currentMemberCount = teamMemberRepository.countAcceptedMembersByTeam(team);
        if (currentMemberCount >= team.getMaxMembers()) {
            log.error("팀 정원이 가득 찼습니다 - teamId: {}, currentMembers: {}, maxMembers: {}", 
                    team.getTeamId(), currentMemberCount, team.getMaxMembers());
            throw new RuntimeException("팀 정원이 가득 찼습니다.");
        }

        // 상태를 ACCEPTED로 변경
        teamMember.accept();
        
        log.info("팀 가입 승인 완료. teamMemberId: {}, 팀 ID: {}, 사용자 ID: {}, 팀장 ID: {}", 
                teamMemberId, team.getTeamId(), teamMember.getUser().getUserId(), leaderId);
    }

    public InviteLinkResponseDto generateInviteLink(Long teamId, Long userId) {
        Team team = teamRepository.findById(teamId)
                .orElseThrow(() -> new IllegalArgumentException("존재하지 않는 팀입니다."));

        if (!team.getLeader().getUserId().equals(userId)) {
            throw new AccessDeniedException("팀장만 초대 링크를 생성할 수 있습니다.");
        }

        String token = jwtProvider.generateInviteToken(teamId);
        String baseUrl = "https://aimeet.com/invite";
        String inviteLink = baseUrl + "?token=" + token;

        return new InviteLinkResponseDto(inviteLink);
    }



=======
        
        log.info("팀 가입 요청 삭제 완료. 팀 멤버 ID: {}, 팀 ID: {}, 사용자 ID: {}", 
                teamMemberId, teamMember.getTeam().getTeamId(), teamMember.getUser().getUserId());
    }
>>>>>>> feature/file-fixed
} 
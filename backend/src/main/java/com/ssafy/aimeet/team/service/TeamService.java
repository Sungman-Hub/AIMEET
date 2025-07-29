<<<<<<< HEAD
package com.ssafy.aimeet.team.service;

import com.ssafy.aimeet.common.enums.AttendanceStatus;
import com.ssafy.aimeet.common.enums.MemberStatus;
import com.ssafy.aimeet.team.domain.Team;
import com.ssafy.aimeet.team.domain.TeamMember;
import com.ssafy.aimeet.team.dto.*;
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

@Slf4j
@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class TeamService {

    private final TeamRepository teamRepository;
    private final TeamMemberRepository teamMemberRepository;
    private final UserRepository userRepository;

    /**
     * 팀 생성
     */
    @Transactional
    public TeamResponseDto createTeam(Long leaderId, TeamCreateRequestDto requestDto) {
        // 팀장 조회
        User leader = userRepository.findById(leaderId)
                .orElseThrow(() -> new RuntimeException("사용자를 찾을 수 없습니다."));

        // 팀 생성 (팀 이름 중복 허용)
        Team team = Team.builder()
                .name(requestDto.getName())
                .leader(leader)
                .category(requestDto.getCategory())
                .description(requestDto.getDescription())
                .maxMembers(requestDto.getMaxMembers())
                .locked(false)
                .build();

        Team savedTeam = teamRepository.save(team);
        
        // 팀장을 team_members 테이블에 추가 (ACCEPTED 상태)
        TeamMember teamMember = TeamMember.builder()
                .team(savedTeam)
                .user(leader)
                .status(MemberStatus.ACCEPTED)
                .build();
        
        teamMemberRepository.save(teamMember);
        
        log.info("팀 생성 완료. 팀 ID: {}, 팀장 ID: {}, 팀명: {}, 팀 멤버 추가 완료", 
                savedTeam.getTeamId(), leaderId, requestDto.getName());
        
        return TeamResponseDto.from(savedTeam, 1); // 팀장 1명 포함
    }

    /**
     * 팀 상세 조회
     */
    public TeamResponseDto getTeam(Long teamId) {
        log.info("팀 조회 시작 - teamId: {}", teamId);
        
        try {
            // fetch join을 사용하여 N+1 문제 해결
            Team team = teamRepository.findByIdWithLeader(teamId)
                    .orElseThrow(() -> {
                        log.error("팀을 찾을 수 없습니다 - teamId: {}", teamId);
                        return new RuntimeException("팀을 찾을 수 없습니다.");
                    });

            log.info("팀 조회 성공 - teamId: {}, 팀명: {}, 팀장: {}", 
                    teamId, team.getName(), team.getLeader().getNickname());

            // 팀장의 상태 확인
            User leader = team.getLeader();
            log.info("팀장 정보 - userId: {}, nickname: {}, isDel: {}", 
                    leader.getUserId(), leader.getNickname(), leader.isDel());

            int currentMembers = (int) teamMemberRepository.countAcceptedMembersByTeam(team);
            log.info("팀 멤버 수 계산 완료 - teamId: {}, currentMembers: {}", teamId, currentMembers);

            TeamResponseDto response = TeamResponseDto.from(team, currentMembers);
            log.info("TeamResponseDto 생성 성공 - teamId: {}", teamId);
            return response;
            
        } catch (Exception e) {
            log.error("팀 조회 중 예외 발생 - teamId: {}, error: {}", teamId, e.getMessage(), e);
            throw new RuntimeException("팀 조회 중 오류가 발생했습니다: " + e.getMessage(), e);
        }
    }

    /**
     * 팀 상세 조회
     */
    public TeamResponseDto getTeamById(Long teamId) {
        return getTeam(teamId);
    }

    /**
     * 모든 팀 목록 조회
     */
    public Page<TeamResponseDto> getAllTeams(Pageable pageable) {
        Page<Team> teams = teamRepository.findAll(pageable);
        return teams.map(team -> {
            int currentMemberCount = (int) teamMemberRepository.countAcceptedMembersByTeam(team);
            return TeamResponseDto.from(team, currentMemberCount);
        });
    }

    /**
     * 카테고리별 팀 목록 조회
     */
    public Page<TeamResponseDto> getTeamsByCategory(com.ssafy.aimeet.common.enums.TeamCategory category, Pageable pageable) {
        Page<Team> teams = teamRepository.findByCategory(category, pageable);
        return teams.map(team -> {
            int currentMemberCount = (int) teamMemberRepository.countAcceptedMembersByTeam(team);
            return TeamResponseDto.from(team, currentMemberCount);
        });
    }

    /**
     * 팀 목록 조회 (검색 조건 포함)
     */
    public Page<TeamResponseDto> getTeams(TeamSearchRequestDto requestDto) {
        Pageable pageable = PageRequest.of(
                requestDto.getPage(),
                requestDto.getSize(),
                Sort.by(Sort.Direction.DESC, "createdAt")
        );

        Page<Team> teams = searchTeams(requestDto, pageable);

        return teams.map(team -> {
            int currentMemberCount = (int) teamMemberRepository.countAcceptedMembersByTeam(team);
            return TeamResponseDto.from(team, currentMemberCount);
        });
    }

    /**
     * 팀 검색 (public 메서드로 변경)
     */
    public Page<TeamResponseDto> searchTeamsPublic(TeamSearchRequestDto requestDto, Pageable pageable) {
        Page<Team> teams = searchTeams(requestDto, pageable);
        return teams.map(team -> {
            int currentMemberCount = (int) teamMemberRepository.countAcceptedMembersByTeam(team);
            return TeamResponseDto.from(team, currentMemberCount);
        });
    }

    /**
     * 팀 정보 수정
     */
    @Transactional
    public TeamResponseDto updateTeam(Long teamId, Long userId, TeamUpdateRequestDto requestDto) {
        log.info("팀 수정 시작 - teamId: {}, userId: {}", teamId, userId);
        
        Team team = teamRepository.findById(teamId)
                .orElseThrow(() -> {
                    log.error("팀을 찾을 수 없습니다 - teamId: {}", teamId);
                    return new RuntimeException("팀을 찾을 수 없습니다.");
                });

        log.info("팀 조회 성공 - teamId: {}, 팀명: {}, 팀장 ID: {}", 
                teamId, team.getName(), team.getLeader().getUserId());

        // 팀장 권한 확인
        if (!team.getLeader().getUserId().equals(userId)) {
            log.error("권한 없음 - 팀장 ID: {}, 요청자 ID: {}", team.getLeader().getUserId(), userId);
            throw new RuntimeException("팀장만 수정할 수 있습니다.");
        }

        // 팀장 변경 처리
        if (requestDto.getLeaderId() != null && !requestDto.getLeaderId().equals(team.getLeader().getUserId())) {
            log.info("팀장 변경 요청 - 팀 ID: {}, 현재 팀장: {}, 새 팀장: {}", 
                    teamId, team.getLeader().getUserId(), requestDto.getLeaderId());
            
            // 새 팀장 조회
            User newLeader = userRepository.findById(requestDto.getLeaderId())
                    .orElseThrow(() -> {
                        log.error("새 팀장을 찾을 수 없습니다 - userId: {}", requestDto.getLeaderId());
                        return new RuntimeException("새 팀장을 찾을 수 없습니다. (userId: " + requestDto.getLeaderId() + ")");
                    });

            // 새 팀장이 팀 멤버인지 확인
            if (!teamMemberRepository.existsByTeamAndUserAndAccepted(team, newLeader)) {
                log.error("팀 멤버가 아닌 사용자를 팀장으로 지정할 수 없습니다 - 팀 ID: {}, 사용자 ID: {}", 
                        teamId, requestDto.getLeaderId());
                throw new RuntimeException("팀 멤버만 팀장이 될 수 있습니다. (userId: " + requestDto.getLeaderId() + "는 팀 멤버가 아닙니다)");
            }

            // 팀장 변경
            Long oldLeaderId = team.getLeader().getUserId();
            team.changeLeader(newLeader);
            log.info("팀장 변경 완료. 팀 ID: {}, 이전 팀장: {}, 새 팀장: {}", 
                    teamId, oldLeaderId, requestDto.getLeaderId());
        }

        // 팀 정보 업데이트
        updateTeamFields(team, requestDto);

        log.info("팀 정보 수정 완료. 팀 ID: {}, 수정자 ID: {}", teamId, userId);

        int currentMemberCount = (int) teamMemberRepository.countAcceptedMembersByTeam(team);
        return TeamResponseDto.from(team, currentMemberCount);
    }

    /**
     * 팀 삭제
     */
    @Transactional
    public void deleteTeam(Long teamId, Long userId) {
        Team team = teamRepository.findById(teamId)
                .orElseThrow(() -> new RuntimeException("팀을 찾을 수 없습니다."));

        // 팀장 권한 확인
        if (!team.getLeader().getUserId().equals(userId)) {
            throw new RuntimeException("팀장만 삭제할 수 있습니다.");
        }

        teamRepository.delete(team);
        
        log.info("팀 삭제 완료. 팀 ID: {}, 삭제자 ID: {}", teamId, userId);
    }

    /**
     * 팀장 위임
     */
    @Transactional
    public TeamResponseDto changeLeader(Long teamId, Long currentLeaderId, Long newLeaderId) {
        Team team = teamRepository.findById(teamId)
                .orElseThrow(() -> new RuntimeException("팀을 찾을 수 없습니다."));

        // 현재 팀장 권한 확인
        if (!team.getLeader().getUserId().equals(currentLeaderId)) {
            throw new RuntimeException("팀장만 권한을 위임할 수 있습니다.");
        }

        // 새 팀장 조회
        User newLeader = userRepository.findById(newLeaderId)
                .orElseThrow(() -> new RuntimeException("사용자를 찾을 수 없습니다."));

        // 새 팀장이 팀 멤버인지 확인
        if (!teamMemberRepository.existsByTeamAndUserAndAccepted(team, newLeader)) {
            throw new RuntimeException("팀 멤버만 팀장이 될 수 있습니다.");
        }

        team.changeLeader(newLeader);
        
        log.info("팀장 위임 완료. 팀 ID: {}, 이전 팀장 ID: {}, 새 팀장 ID: {}", teamId, currentLeaderId, newLeaderId);

        int currentMemberCount = (int) teamMemberRepository.countAcceptedMembersByTeam(team);
        return TeamResponseDto.from(team, currentMemberCount);
    }

    // ========== Private Methods ==========

    private Page<Team> searchTeams(TeamSearchRequestDto requestDto, Pageable pageable) {
        String keyword = requestDto.getKeyword();
        var category = requestDto.getCategory();
        var searchTarget = requestDto.getSearchTarget();

        // 카테고리 필터링만
        if (keyword == null || keyword.trim().isEmpty()) {
            return category != null 
                ? teamRepository.findByCategory(category, pageable)
                : teamRepository.findAll(pageable);
        }

        // 키워드 + 카테고리 검색
        if (category != null) {
            if (searchTarget == TeamSearchRequestDto.SearchTarget.TITLE) {
                return teamRepository.findByCategoryAndNameContaining(category, keyword, pageable);
            } else if (searchTarget == TeamSearchRequestDto.SearchTarget.DESCRIPTION) {
                return teamRepository.findByCategoryAndDescriptionContaining(category, keyword, pageable);
            } else { // ALL 또는 null
                return teamRepository.findByCategoryAndNameOrDescriptionContaining(category, keyword, pageable);
            }
        }

        // 키워드만 검색
        if (searchTarget == TeamSearchRequestDto.SearchTarget.TITLE) {
            return teamRepository.findByNameContaining(keyword, pageable);
        } else if (searchTarget == TeamSearchRequestDto.SearchTarget.DESCRIPTION) {
            return teamRepository.findByDescriptionContaining(keyword, pageable);
        } else { // ALL 또는 null
            return teamRepository.findByNameOrDescriptionContaining(keyword, pageable);
        }
    }

    private void updateTeamFields(Team team, TeamUpdateRequestDto requestDto) {
        if (requestDto.getName() != null || requestDto.getCategory() != null ||
            requestDto.getDescription() != null) {
            team.updateTeamInfo(
                requestDto.getName() != null ? requestDto.getName() : team.getName(),
                requestDto.getCategory() != null ? requestDto.getCategory() : team.getCategory(),
                requestDto.getDescription() != null ? requestDto.getDescription() : team.getDescription()
            );
        }

        if (requestDto.getMaxMembers() != null) {
            team.updateMaxMembers(requestDto.getMaxMembers());
        }

        if (requestDto.getLocked() != null) {
            if (requestDto.getLocked()) {
                team.lockTeam();
            } else {
                team.unlockTeam();
            }
        }

        if (requestDto.getAdminLocked() != null) {
            if (requestDto.getAdminLocked()) {
                team.adminLockTeam();
            } else {
                team.adminUnlockTeam();
            }
        }
    }
=======
package com.ssafy.aimeet.team.service;

import com.ssafy.aimeet.team.domain.Team;
import com.ssafy.aimeet.team.dto.*;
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

import java.time.LocalDateTime;

@Slf4j
@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class TeamService {

    private final TeamRepository teamRepository;
    private final TeamMemberRepository teamMemberRepository;
    private final UserRepository userRepository;

    /**
     * 팀 생성
     */
    @Transactional
    public TeamResponseDto createTeam(Long leaderId, TeamCreateRequestDto requestDto) {
        // 팀장 조회
        User leader = userRepository.findById(leaderId)
                .orElseThrow(() -> new RuntimeException("사용자를 찾을 수 없습니다."));

        // 팀 이름 중복 체크
        if (teamRepository.existsByName(requestDto.getName())) {
            throw new RuntimeException("이미 존재하는 팀 이름입니다.");
        }

        // 팀 생성
        Team team = Team.builder()
                .name(requestDto.getName())
                .leader(leader)
                .category(requestDto.getCategory())
                .description(requestDto.getDescription())
                .maxMembers(requestDto.getMaxMembers())
                .locked(false)
                .build();

        Team savedTeam = teamRepository.save(team);
        
        log.info("팀 생성 완료. 팀 ID: {}, 팀장 ID: {}", savedTeam.getTeamId(), leaderId);
        
        return TeamResponseDto.from(savedTeam, 0);
    }

    /**
     * 팀 상세 조회
     */
    public TeamResponseDto getTeam(Long teamId) {
        // fetch join을 사용하여 N+1 문제 해결
        Team team = teamRepository.findByIdWithLeader(teamId)
                .orElseThrow(() -> new RuntimeException("팀을 찾을 수 없습니다."));

        int currentMembers = (int) teamMemberRepository.countAcceptedMembersByTeam(team);

        return TeamResponseDto.from(team, currentMembers);
    }

    /**
     * 팀 목록 조회 (검색 조건 포함)
     */
    public Page<TeamResponseDto> getTeams(TeamSearchRequestDto requestDto) {
        Pageable pageable = PageRequest.of(
                requestDto.getPage(),
                requestDto.getSize(),
                Sort.by(Sort.Direction.DESC, "createdAt")
        );

        Page<Team> teams = searchTeams(requestDto, pageable);

        return teams.map(team -> {
            int currentMemberCount = (int) teamMemberRepository.countAcceptedMembersByTeam(team);
            return TeamResponseDto.from(team, currentMemberCount);
        });
    }

    /**
     * 팀 정보 수정
     */
    @Transactional
    public TeamResponseDto updateTeam(Long teamId, Long userId, TeamUpdateRequestDto requestDto) {
        Team team = teamRepository.findById(teamId)
                .orElseThrow(() -> new RuntimeException("팀을 찾을 수 없습니다."));

        // 팀장 권한 확인
        if (!team.getLeader().getUserId().equals(userId)) {
            throw new RuntimeException("팀장만 수정할 수 있습니다.");
        }

        // 팀 이름 변경 시 중복 체크
        if (requestDto.getName() != null && !requestDto.getName().equals(team.getName())) {
            if (teamRepository.existsByNameAndTeamIdNot(requestDto.getName(), teamId)) {
                throw new RuntimeException("이미 존재하는 팀 이름입니다.");
            }
        }

        // 팀 정보 업데이트
        updateTeamFields(team, requestDto);

        log.info("팀 정보 수정 완료. 팀 ID: {}, 수정자 ID: {}", teamId, userId);

        int currentMemberCount = (int) teamMemberRepository.countAcceptedMembersByTeam(team);
        return TeamResponseDto.from(team, currentMemberCount);
    }

    /**
     * 팀 삭제
     */
    @Transactional
    public void deleteTeam(Long teamId, Long userId) {
        Team team = teamRepository.findById(teamId)
                .orElseThrow(() -> new RuntimeException("팀을 찾을 수 없습니다."));

        // 팀장 권한 확인
        if (!team.getLeader().getUserId().equals(userId)) {
            throw new RuntimeException("팀장만 삭제할 수 있습니다.");
        }

        teamRepository.delete(team);
        
        log.info("팀 삭제 완료. 팀 ID: {}, 삭제자 ID: {}", teamId, userId);
    }

    /**
     * 팀장 위임
     */
    @Transactional
    public TeamResponseDto changeLeader(Long teamId, Long currentLeaderId, Long newLeaderId) {
        Team team = teamRepository.findById(teamId)
                .orElseThrow(() -> new RuntimeException("팀을 찾을 수 없습니다."));

        // 현재 팀장 권한 확인
        if (!team.getLeader().getUserId().equals(currentLeaderId)) {
            throw new RuntimeException("팀장만 권한을 위임할 수 있습니다.");
        }

        // 새 팀장 조회
        User newLeader = userRepository.findById(newLeaderId)
                .orElseThrow(() -> new RuntimeException("사용자를 찾을 수 없습니다."));

        // 새 팀장이 팀 멤버인지 확인
        if (!teamMemberRepository.existsByTeamAndUserAndAccepted(team, newLeader)) {
            throw new RuntimeException("팀 멤버만 팀장이 될 수 있습니다.");
        }

        team.changeLeader(newLeader);
        
        log.info("팀장 위임 완료. 팀 ID: {}, 이전 팀장 ID: {}, 새 팀장 ID: {}", teamId, currentLeaderId, newLeaderId);

        int currentMemberCount = (int) teamMemberRepository.countAcceptedMembersByTeam(team);
        return TeamResponseDto.from(team, currentMemberCount);
    }

    // ========== Private Methods ==========

    private Page<Team> searchTeams(TeamSearchRequestDto requestDto, Pageable pageable) {
        String keyword = requestDto.getKeyword();
        var category = requestDto.getCategory();
        var searchTarget = requestDto.getSearchTarget();

        // 카테고리 필터링만
        if (keyword == null || keyword.trim().isEmpty()) {
            return category != null 
                ? teamRepository.findByCategory(category, pageable)
                : teamRepository.findAll(pageable);
        }

        // 키워드 + 카테고리 검색
        if (category != null) {
            if (searchTarget == TeamSearchRequestDto.SearchTarget.TITLE) {
                return teamRepository.findByCategoryAndNameContaining(category, keyword, pageable);
            } else if (searchTarget == TeamSearchRequestDto.SearchTarget.DESCRIPTION) {
                return teamRepository.findByCategoryAndDescriptionContaining(category, keyword, pageable);
            } else { // ALL 또는 null
                return teamRepository.findByCategoryAndNameOrDescriptionContaining(category, keyword, pageable);
            }
        }

        // 키워드만 검색
        if (searchTarget == TeamSearchRequestDto.SearchTarget.TITLE) {
            return teamRepository.findByNameContaining(keyword, pageable);
        } else if (searchTarget == TeamSearchRequestDto.SearchTarget.DESCRIPTION) {
            return teamRepository.findByDescriptionContaining(keyword, pageable);
        } else { // ALL 또는 null
            return teamRepository.findByNameOrDescriptionContaining(keyword, pageable);
        }
    }

    private void updateTeamFields(Team team, TeamUpdateRequestDto requestDto) {
        if (requestDto.getName() != null || requestDto.getCategory() != null ||
            requestDto.getDescription() != null) {
            team.updateTeamInfo(
                requestDto.getName() != null ? requestDto.getName() : team.getName(),
                requestDto.getCategory() != null ? requestDto.getCategory() : team.getCategory(),
                requestDto.getDescription() != null ? requestDto.getDescription() : team.getDescription()
            );
        }

        if (requestDto.getMaxMembers() != null) {
            team.updateMaxMembers(requestDto.getMaxMembers());
        }

        if (requestDto.getLocked() != null) {
            if (requestDto.getLocked()) {
                team.lockTeam();
            } else {
                team.unlockTeam();
            }
        }

        if (requestDto.getAdminLocked() != null) {
            if (requestDto.getAdminLocked()) {
                team.adminLockTeam();
            } else {
                team.adminUnlockTeam();
            }
        }
    }
>>>>>>> feature/file-fixed
} 
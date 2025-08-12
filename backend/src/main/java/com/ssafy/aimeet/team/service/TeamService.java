package com.ssafy.aimeet.team.service;

import com.ssafy.aimeet.common.enums.AttendanceStatus;
import com.ssafy.aimeet.common.enums.MemberStatus;
import com.ssafy.aimeet.common.enums.NotificationType;
import com.ssafy.aimeet.common.enums.TeamCategory;
import com.ssafy.aimeet.file.service.FileStorageService;
import com.ssafy.aimeet.notification.dto.NotificationCreateRequest;
import com.ssafy.aimeet.notification.service.NotificationService;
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
import org.springframework.web.multipart.MultipartFile;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.Set;

@Slf4j
@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class TeamService {

    private final TeamRepository teamRepository;
    private final TeamMemberRepository teamMemberRepository;
    private final UserRepository userRepository;
    private final FileStorageService fileStorageService;
    private final NotificationService notificationService;

    // 파일 업로드 확장자 제한
    private final Set<String> ALLOWED_EXTENSIONS = Set.of("jpg", "jpeg", "png");
    // 팀 프로필 이미지 크기 제한 (50MB)
    private final long MAX_TEAM_IMAGE_SIZE = 50 * 1024 * 1024;

    /**
     * 팀 생성
     */
    @Transactional
    public TeamResponseDto createTeam(Long leaderId, TeamCreateRequestDto requestDto, MultipartFile teamImage) {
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

        // 팀 이미지 저장
        if (teamImage != null && !teamImage.isEmpty()) {
            if (!isAllowedExtension(teamImage)) {
                log.warn("허용되지 않은 확장자: {}", teamImage.getOriginalFilename());
                throw new RuntimeException("허용되지 않은 파일 형식입니다. (jpg, jpeg, png만 가능)");
            }

            if (!isAllowedSize(teamImage)) {
                log.warn("파일 크기 초과: {} ({} bytes)", teamImage.getOriginalFilename(), teamImage.getSize());
                throw new RuntimeException("파일 크기가 너무 큽니다. (최대 5MB)");
            }

            Optional<String> savedImageUrl = fileStorageService.saveTeamImage(teamImage, savedTeam.getTeamId());
            if (savedImageUrl.isPresent()) {
                savedTeam.setProfileImage(savedImageUrl.get());
                teamRepository.save(savedTeam);
                log.info("팀 이미지 저장 완료: {}", savedImageUrl.get());
            } else {
                log.error("팀 이미지 저장 실패");
                throw new RuntimeException("팀 이미지 저장에 실패했습니다.");
            }
        } else {
            // 이미지가 없으면 카테고리에 맞는 기본 이미지로 설정
            String defaultImageUrl = "https://i13a503.p.ssafy.io:3001/uploads/team-profile/" + switch (savedTeam.getCategory()) {
                case SELF_DEV -> "selfDev_default.jpeg";
                case HOBBY -> "hobby_default.png";
                case BUSINESS -> "business_default.jpg";
                case SOCIAL -> "social_default.png";
                // default -> "team_default.jpg";
            };
            savedTeam.setProfileImage(defaultImageUrl);
            teamRepository.save(savedTeam);
            log.info("팀 기본 이미지 설정: {}", savedTeam.getProfileImage());
        }

        // 팀장을 team_members 테이블에 추가 (ACCEPTED 상태, 현재 시간으로 joined_at 설정)
        TeamMember teamMember = TeamMember.builder()
                .team(savedTeam)
                .user(leader)
                .status(MemberStatus.ACCEPTED)
                .joinedAt(Instant.now())
                .build();

        teamMemberRepository.save(teamMember);

        log.info("팀 생성 완료. 팀 ID: {}, 팀장 ID: {}, 팀명: {}, 팀 멤버 추가 완료",
                savedTeam.getTeamId(), leaderId, requestDto.getName());

        return TeamResponseDto.from(savedTeam, 1); // 팀장 1명 포함
    }

    /**
     * 팀 생성 (이미지 없이)
     */
    @Transactional
    public TeamResponseDto createTeam(Long leaderId, TeamCreateRequestDto requestDto) {
        return createTeam(leaderId, requestDto, null);
    }

    /**
     * 팀 상세 조회
     */
    public TeamResponseDto getTeam(Long teamId) {
        log.info("팀 조회 시작 - teamId: {}", teamId);

        // fetch join을 사용하여 N+1 문제 해결
        Team team = teamRepository.findByIdWithLeader(teamId)
                .orElse(null);

        if (team == null) {
            log.error("팀을 찾을 수 없습니다 - teamId: {}", teamId);
            throw new RuntimeException("해당하는 team_id가 없습니다.");
        }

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
        return updateTeam(teamId, userId, requestDto, null);
    }

    /**
     * 팀 정보 수정 (이미지 포함)
     */
    @Transactional
    public TeamResponseDto updateTeam(Long teamId, Long userId, TeamUpdateRequestDto requestDto, MultipartFile teamImage, String deleteImage) {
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

        // 이미지 삭제 요청 처리
        if (deleteImage != null && "true".equals(deleteImage.trim())) {
            if (team.getProfileImage() != null) {
                fileStorageService.delete(team.getProfileImage());
                String defaultImageUrl = "https://i13a503.p.ssafy.io:3001/uploads/team-profile/" + switch (team.getCategory()) {
                    case SELF_DEV -> "selfDev_default.jpeg";
                    case HOBBY -> "hobby_default.png";
                    case BUSINESS -> "business_default.jpg";
                    case SOCIAL -> "social_default.png";
                    default -> "team_default.jpg";
                };
                team.setProfileImage(defaultImageUrl);
                log.info("팀 이미지 삭제 완료, 기본 이미지로 설정: {}", team.getProfileImage());
            }
        }
        // 새 이미지 업로드 처리
        else if (teamImage != null && !teamImage.isEmpty()) {
            if (!isAllowedExtension(teamImage)) {
                log.warn("허용되지 않은 확장자: {}", teamImage.getOriginalFilename());
                throw new RuntimeException("허용되지 않은 파일 형식입니다. (jpg, jpeg, png만 가능)");
            }

            if (!isAllowedSize(teamImage)) {
                log.warn("파일 크기 초과: {} ({} bytes)", teamImage.getOriginalFilename(), teamImage.getSize());
                throw new RuntimeException("파일 크기가 너무 큽니다. (최대 5MB)");
            }

            // 기존 이미지가 기본 이미지가 아니면 삭제
            if (team.getProfileImage() != null && !isDefaultImage(team.getProfileImage())) {
                fileStorageService.delete(team.getProfileImage());
                log.info("기존 팀 이미지 삭제: {}", team.getProfileImage());
            }

            // 새 이미지 저장
            Optional<String> savedImageUrl = fileStorageService.saveTeamImage(teamImage, teamId);
            if (savedImageUrl.isPresent()) {
                team.setProfileImage(savedImageUrl.get());
                log.info("팀 이미지 업데이트 완료: {}", savedImageUrl.get());
            } else {
                log.error("팀 이미지 저장 실패");
                throw new RuntimeException("팀 이미지 저장에 실패했습니다.");
            }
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
            
            // 팀장 변경 알림 전송
            sendLeaderChangedNotifications(team, oldLeaderId, requestDto.getLeaderId());
        }

        // 팀 정보 업데이트 전, 카테고리 변경 시 기본 이미지 업데이트 로직 추가
        TeamCategory newCategory = requestDto.getCategory();
        if (newCategory != null && team.getCategory() != newCategory && isDefaultImage(team.getProfileImage())) {
            String defaultImageUrl = "https://i13a503.p.ssafy.io:3001/uploads/team-profile/" + switch (newCategory) {
                case SELF_DEV -> "selfDev_default.jpeg";
                case HOBBY -> "hobby_default.png";
                case BUSINESS -> "business_default.jpg";
                case SOCIAL -> "social_default.png";
            };
            team.setProfileImage(defaultImageUrl);
            log.info("카테고리 변경으로 팀 기본 이미지 업데이트: {}", team.getProfileImage());
        }

        // 팀 정보 업데이트
        updateTeamFields(team, requestDto);

        log.info("팀 정보 수정 완료. 팀 ID: {}, 수정자 ID: {}", teamId, userId);

        int currentMemberCount = (int) teamMemberRepository.countAcceptedMembersByTeam(team);
        return TeamResponseDto.from(team, currentMemberCount);
    }

    /**
     * 팀 정보 수정 (이미지 포함)
     */
    @Transactional
    public TeamResponseDto updateTeam(Long teamId, Long userId, TeamUpdateRequestDto requestDto, MultipartFile teamImage) {
        return updateTeam(teamId, userId, requestDto, teamImage, null);
    }

    /**
     * 팀 삭제
     */
    @Transactional
    public void deleteTeam(Long teamId, Long userId) {
        // 1. 팀 존재 여부 확인
        Team team = teamRepository.findById(teamId)
                .orElse(null);

        if (team == null) {
            log.error("존재하지 않는 팀 삭제 시도 - teamId: {}", teamId);
            throw new RuntimeException("해당하는 team_id가 없습니다.");
        }

        // 2. 팀장 권한 확인
        if (!team.getLeader().getUserId().equals(userId)) {
            log.error("팀장이 아닌 사용자의 팀 삭제 시도 - teamId: {}, userId: {}", teamId, userId);
            throw new RuntimeException("삭제 요청한 팀의 리더가 아닙니다.");
        }

        // 3. 팀 삭제 (CASCADE로 관련 데이터 자동 삭제)
        log.info("팀 삭제 시작 - teamId: {}, CASCADE로 관련 데이터 자동 삭제 예정", teamId);
        
        // 삭제될 관련 데이터 로그
        log.info("삭제될 데이터: team_members, meeting, attendance, attendance_log, meeting_files, stt_logs");
        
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

    /**
     * 팀장 변경 알림 전송
     */
    private void sendLeaderChangedNotifications(Team team, Long oldLeaderId, Long newLeaderId) {
        log.info("팀장 변경 알림 전송 시작 - 팀 ID: {}, 이전 팀장: {}, 새 팀장: {}", 
                team.getTeamId(), oldLeaderId, newLeaderId);
        
        try {
            // 팀의 모든 ACCEPTED 멤버 조회
            List<TeamMember> acceptedMembers = teamMemberRepository.findByTeamAndStatus(team, MemberStatus.ACCEPTED);
            
            // 새 팀장 정보 조회
            User newLeader = userRepository.findById(newLeaderId)
                    .orElseThrow(() -> new RuntimeException("새 팀장 정보를 찾을 수 없습니다."));
            
            // 모든 팀원에게 알림 전송
            for (TeamMember member : acceptedMembers) {
                // 새 팀장에게는 알림을 보내지 않음 (자신에게는 알림 불필요)
                if (!member.getUser().getUserId().equals(newLeaderId)) {
                    NotificationCreateRequest notificationRequest = NotificationCreateRequest.builder()
                            .userId(member.getUser().getUserId())
                            .type(NotificationType.LEADER_CHANGED)
                            .message(team.getName() + " 팀의 팀장이 " + newLeader.getNickname() + "님으로 변경되었습니다.")
                            .teamId(team.getTeamId())
                            .meetingId(null)
                            .senderId(oldLeaderId)  // 이전 팀장이 변경한 것으로 표시
                            .build();
                    
                    notificationService.createNotification(notificationRequest);
                    log.info("팀장 변경 알림 전송 완료 - 수신자: {}, 팀: {}", 
                            member.getUser().getNickname(), team.getName());
                }
            }
            
            log.info("팀장 변경 알림 전송 완료 - 팀 ID: {}, 알림 수신자 수: {}", 
                    team.getTeamId(), acceptedMembers.size() - 1);  // 새 팀장 제외
            
        } catch (Exception e) {
            log.error("팀장 변경 알림 전송 실패 - 팀 ID: {}, error: {}", team.getTeamId(), e.getMessage());
            // 알림 전송 실패는 팀장 변경 자체를 실패시키지 않도록 함
        }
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
            if (searchTarget == TeamSearchRequestDto.SearchTarget.TEAM_NAME) {
                return teamRepository.findByCategoryAndNameContaining(category, keyword, pageable);
            } else if (searchTarget == TeamSearchRequestDto.SearchTarget.DESCRIPTION) {
                return teamRepository.findByCategoryAndDescriptionContaining(category, keyword, pageable);
            } else if (searchTarget == TeamSearchRequestDto.SearchTarget.ALL) {
                return teamRepository.findByCategoryAndNameOrDescriptionContaining(category, keyword, pageable);
            } else {
                // searchTarget이 null인 경우 기본값으로 TEAM_NAME 사용
                return teamRepository.findByCategoryAndNameContaining(category, keyword, pageable);
            }
        }

        // 키워드만 검색
        if (searchTarget == TeamSearchRequestDto.SearchTarget.TEAM_NAME) {
            return teamRepository.findByNameContaining(keyword, pageable);
        } else if (searchTarget == TeamSearchRequestDto.SearchTarget.DESCRIPTION) {
            return teamRepository.findByDescriptionContaining(keyword, pageable);
        } else if (searchTarget == TeamSearchRequestDto.SearchTarget.ALL) {
            return teamRepository.findByNameOrDescriptionContaining(keyword, pageable);
        } else {
            // searchTarget이 null인 경우 기본값으로 TEAM_NAME 사용
            return teamRepository.findByNameContaining(keyword, pageable);
        }
    }

    private void updateTeamFields(Team team, TeamUpdateRequestDto requestDto) {
        // category 유효성 검증
        if (requestDto.getCategory() != null) {
            try {
                // TeamCategory.fromValue()를 사용하여 유효성 검증
                TeamCategory.fromValue(requestDto.getCategory().getValue());
                log.info("category 유효성 검증 통과 - teamId: {}, category: {}", 
                        team.getTeamId(), requestDto.getCategory().getValue());
            } catch (IllegalArgumentException e) {
                log.error("유효하지 않은 category 값 - teamId: {}, category: {}, error: {}", 
                        team.getTeamId(), requestDto.getCategory().getValue(), e.getMessage());
                throw new RuntimeException("유효하지 않은 팀 카테고리입니다. (SELF-DEV, HOBBY, BUSINESS, SOCIAL 중 선택해주세요)");
            }
        }

        if (requestDto.getName() != null || requestDto.getCategory() != null ||
                requestDto.getDescription() != null) {
            team.updateTeamInfo(
                    requestDto.getName() != null ? requestDto.getName() : team.getName(),
                    requestDto.getCategory() != null ? requestDto.getCategory() : team.getCategory(),
                    requestDto.getDescription() != null ? requestDto.getDescription() : team.getDescription()
            );
        }

        if (requestDto.getMaxMembers() != null) {
            int newMaxMembers = requestDto.getMaxMembers();
            int currentMaxMembers = team.getMaxMembers();
            int currentMembers = (int) teamMemberRepository.countAcceptedMembersByTeam(team);
            
            log.info("maxMembers 수정 요청 - teamId: {}, 현재 maxMembers: {}, 새 maxMembers: {}, 현재 멤버 수: {}", 
                    team.getTeamId(), currentMaxMembers, newMaxMembers, currentMembers);
            
            // 1. maxMembers가 2 이상 10 이하인지 검증
            if (newMaxMembers < 2) {
                log.error("maxMembers는 2 이상이어야 합니다 - teamId: {}, 요청된 값: {}", team.getTeamId(), newMaxMembers);
                throw new RuntimeException("최대 인원수는 2명 이상이어야 합니다.");
            }
            
            if (newMaxMembers > 10) {
                log.error("maxMembers는 10을 초과할 수 없습니다 - teamId: {}, 요청된 값: {}", team.getTeamId(), newMaxMembers);
                throw new RuntimeException("최대 인원수는 10명을 초과할 수 없습니다.");
            }
            
            // 2. maxMembers가 현재 멤버 수보다 작지 않도록 검증
            if (newMaxMembers < currentMembers) {
                log.error("maxMembers는 현재 멤버 수보다 작을 수 없습니다 - teamId: {}, 요청된 값: {}, 현재 멤버 수: {}", 
                        team.getTeamId(), newMaxMembers, currentMembers);
                throw new RuntimeException(String.format("최대 인원수는 현재 멤버 수(%d명)보다 작을 수 없습니다.", currentMembers));
            }
            
            // 3. maxMembers 업데이트
            team.updateMaxMembers(newMaxMembers);
            log.info("maxMembers 수정 완료 - teamId: {}, 새 maxMembers: {}", team.getTeamId(), newMaxMembers);
            
            // 4. 인원을 딱 맞게 수정하는 경우 자동으로 잠금
            if (newMaxMembers == currentMembers) {
                if (!team.getLocked()) {
                    team.lockTeam();
                    log.info("인원을 딱 맞게 수정하여 팀을 자동으로 잠급니다 - teamId: {}, 현재 멤버: {}, 새 maxMembers: {}", 
                            team.getTeamId(), currentMembers, newMaxMembers);
                }
            }
            // 5. 팀이 잠겨있고, 새로운 maxMembers가 현재 멤버 수보다 크면 잠금 해제
            else if (team.getLocked() && newMaxMembers > currentMembers) {
                if (team.getAdminLocked()) {
                    // adminLocked=true인 경우, 관리자가 의도적으로 인원을 늘리면 locked와 adminLocked 모두 해제
                    team.unlockTeam();
                    team.adminUnlockTeam();
                    log.info("관리자가 인원을 늘려서 모든 잠금을 해제합니다 - teamId: {}, 현재 멤버: {}, 새 maxMembers: {}, locked: {}, adminLocked: {}", 
                            team.getTeamId(), currentMembers, newMaxMembers, team.getLocked(), team.getAdminLocked());
                } else {
                    // 일반적인 자동 잠금 해제
                    team.unlockTeam();
                    log.info("팀 인원이 늘어나서 잠금을 해제합니다 - teamId: {}, 현재 멤버: {}, 새 maxMembers: {}", 
                            team.getTeamId(), currentMembers, newMaxMembers);
                }
            }
        }

        if (requestDto.getAdminLocked() != null) {
            boolean newAdminLocked = requestDto.getAdminLocked();
            boolean currentAdminLocked = team.getAdminLocked();
            
            if (newAdminLocked != currentAdminLocked) {
                if (newAdminLocked) {
                    team.adminLockTeam();
                    // adminLocked가 false에서 true로 변환될 때 locked도 true로 설정
                    if (!team.getLocked()) {
                        team.lockTeam();
                        log.info("adminLocked가 true로 설정되어 locked도 true로 설정 - teamId: {}", team.getTeamId());
                    }
                    log.info("팀장이 요청을 받지 않도록 설정 - teamId: {}", team.getTeamId());
                } else {
                    team.adminUnlockTeam();
                    log.info("팀장이 요청을 받도록 설정 - teamId: {}", team.getTeamId());
                }
            }
        }
    }

    // 파일 확장자 검토 함수
    public boolean isAllowedExtension(MultipartFile file) {
        String fileName = file.getOriginalFilename();
        if (fileName == null || !fileName.contains(".")) return false;

        String ext = fileName.substring(fileName.lastIndexOf('.') + 1).toLowerCase();
        return ALLOWED_EXTENSIONS.contains(ext);
    }

    // 파일 크기 검증 함수
    public boolean isAllowedSize(MultipartFile file) {
        return file.getSize() <= MAX_TEAM_IMAGE_SIZE;
    }

    private String getDefaultImageForCategory(TeamCategory category) {
        String baseUrl = "https://i13a503.p.ssafy.io:3001/uploads/team-profile/";
        switch (category) {
            case BUSINESS:
                return baseUrl + "business_default.jpg";
            case HOBBY:
                return baseUrl + "hobby_default.png";
            case SELF_DEV:
                return baseUrl + "selfDev_default.jpeg";
            case SOCIAL:
                return baseUrl + "social_default.png";
            default:
                return baseUrl + "team_defalut.jpg";
        }
    }

    private boolean isDefaultImage(String imageUrl) {
        if (imageUrl == null) {
            return false;
        }
        return imageUrl.equals(getDefaultImageForCategory(TeamCategory.BUSINESS)) ||
                imageUrl.equals(getDefaultImageForCategory(TeamCategory.HOBBY)) ||
                imageUrl.equals(getDefaultImageForCategory(TeamCategory.SELF_DEV)) ||
                imageUrl.equals(getDefaultImageForCategory(TeamCategory.SOCIAL)) ||
                imageUrl.equals("https://i13a503.p.ssafy.io:3001/uploads/team-profile/team_defalut.jpg");
    }
}
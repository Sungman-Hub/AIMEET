package com.ssafy.aimeet.team.controller;

import com.fasterxml.jackson.databind.DeserializationFeature;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.SerializationFeature;
import com.fasterxml.jackson.datatype.jsr310.JavaTimeModule;
import com.ssafy.aimeet.common.enums.TeamCategory;
import com.ssafy.aimeet.team.dto.*;
import com.ssafy.aimeet.team.service.TeamService;
import com.ssafy.aimeet.team.service.TeamMemberService;
import com.ssafy.aimeet.user.domain.User;
import com.ssafy.aimeet.meeting.dto.MeetingListResponse;
import com.ssafy.aimeet.meeting.service.MeetingService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.util.List;
import java.util.Map;
import java.util.Optional;

@Slf4j
@RestController
@RequiredArgsConstructor
@RequestMapping("/teams")
@Tag(name = "Team", description = "팀 관련 API")
public class TeamController {

    private final TeamService teamService;
    private final TeamMemberService teamMemberService;
    private final MeetingService meetingService;

    @Operation(summary = "팀 생성", description = "새로운 팀을 생성합니다.")
    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<?> createTeam(
            @RequestPart("team") String teamJson,
            @RequestPart(value = "teamImage", required = false) MultipartFile teamImage,
            @AuthenticationPrincipal User authenticatedUser) {
        
        if (authenticatedUser == null) {
            log.error("Authentication failed - no authenticated user");
            return ResponseEntity.status(401)
                    .body(Map.of("status", 401, "error", "로그인 정보가 없습니다."));
        }
        
        log.info("Creating team with authenticated user: {} (userId: {})", 
                authenticatedUser.getNickname(), authenticatedUser.getUserId());
        
        try {
            // JSON 파싱
            ObjectMapper mapper = new ObjectMapper();
            mapper.registerModule(new JavaTimeModule());
            mapper.disable(SerializationFeature.WRITE_DATES_AS_TIMESTAMPS);
            mapper.configure(DeserializationFeature.FAIL_ON_UNKNOWN_PROPERTIES, false);

            TeamCreateRequestDto requestDto;
            try {
                requestDto = mapper.readValue(teamJson, TeamCreateRequestDto.class);
            } catch (IOException e) {
                throw new IllegalArgumentException("요청 형식이 잘못되었습니다.");
            }
            
            TeamResponseDto response = teamService.createTeam(authenticatedUser.getUserId(), requestDto, teamImage);
            return ResponseEntity.ok(response);
        } catch (RuntimeException e) {
            log.error("Error creating team: {}", e.getMessage());
            return ResponseEntity.badRequest()
                    .body(Map.of("status", 400, "error", e.getMessage()));
        }
    }

    @Operation(summary = "팀 수정", description = "기존 팀 정보를 수정합니다. 팀장만 수정 가능하며, 팀장 변경도 가능합니다.")
    @PatchMapping(value = "/{teamId}", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<?> updateTeam(
            @PathVariable Long teamId,
            @RequestPart("team") String teamJson,
            @RequestPart(value = "teamImage", required = false) MultipartFile teamImage,
            @RequestPart(value = "deleteImage", required = false) String deleteImage,
            @AuthenticationPrincipal User authenticatedUser) {
        
        log.info("updateTeam called - teamId: {}, authenticatedUser: {}", teamId, authenticatedUser);
        
        if (authenticatedUser == null) {
            log.error("Authentication failed - no authenticated user for teamId: {}", teamId);
            return ResponseEntity.status(401)
                    .body(Map.of("status", 401, "error", "로그인이 필요합니다"));
        }
        
        log.info("Updating team {} with authenticated user: {} (userId: {})", 
                teamId, authenticatedUser.getNickname(), authenticatedUser.getUserId());
        
        try {
            // JSON 파싱
            ObjectMapper mapper = new ObjectMapper();
            mapper.registerModule(new JavaTimeModule());
            mapper.disable(SerializationFeature.WRITE_DATES_AS_TIMESTAMPS);
            mapper.configure(DeserializationFeature.FAIL_ON_UNKNOWN_PROPERTIES, false);

            TeamUpdateRequestDto requestDto;
            try {
                requestDto = mapper.readValue(teamJson, TeamUpdateRequestDto.class);
            } catch (IOException e) {
                throw new IllegalArgumentException("요청 형식이 잘못되었습니다.");
            }
            boolean deleteImageFlag = Boolean.parseBoolean(
                    Optional.ofNullable(deleteImage).orElse("false")
            );
            TeamResponseDto response = teamService.updateTeam(teamId, authenticatedUser.getUserId(), requestDto, teamImage, deleteImageFlag);
            return ResponseEntity.ok(response);
        } catch (RuntimeException e) {
            log.error("Error updating team {}: {}", teamId, e.getMessage());
            return ResponseEntity.badRequest()
                    .body(Map.of("status", 400, "error", e.getMessage()));
        }
    }

    @Operation(summary = "팀 삭제", description = "팀을 삭제합니다.")
    @DeleteMapping("/{teamId}")
    public ResponseEntity<?> deleteTeam(
            @PathVariable Long teamId,
            @AuthenticationPrincipal User authenticatedUser) {
        
        log.info("Deleting team {} with authenticated user: {} (userId: {})", 
                teamId, authenticatedUser.getNickname(), authenticatedUser.getUserId());
        
        try {
            teamService.deleteTeam(teamId, authenticatedUser.getUserId());
            return ResponseEntity.ok()
                    .body(Map.of("status", 200, "message", "팀이 성공적으로 삭제되었습니다."));
        } catch (RuntimeException e) {
            log.error("팀 삭제 실패 - teamId: {}, userId: {}, error: {}", 
                    teamId, authenticatedUser.getUserId(), e.getMessage());
            return ResponseEntity.badRequest()
                    .body(Map.of("status", 400, "error", e.getMessage()));
        }
    }

    @Operation(summary = "팀 목록 조회", description = "팀 목록을 페이지네이션으로 조회합니다. 키워드, 검색 대상, 카테고리로 필터링 가능합니다.")
    @GetMapping
    public ResponseEntity<Page<TeamResponseDto>> getTeams(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size,
            @RequestParam(required = false) String keyword,
            @RequestParam(required = false) TeamSearchRequestDto.SearchTarget searchTarget,
            @RequestParam(required = false) TeamCategory category) {
        
        // 페이지네이션 파라미터 검증
        if (page < 0) {
            log.error("잘못된 페이지 번호 - page: {}", page);
            return ResponseEntity.badRequest()
                    .body(Page.empty(PageRequest.of(0, size)));
        }
        
        if (size <= 0 || size > 100) {
            log.error("잘못된 페이지 크기 - size: {}", size);
            return ResponseEntity.badRequest()
                    .body(Page.empty(PageRequest.of(page, 10)));
        }
        
        log.info("팀 목록 조회 요청 - page: {}, size: {}, keyword: {}, searchTarget: {}, category: {}", 
                page, size, keyword, searchTarget, category);
        
        Pageable pageable = PageRequest.of(page, size, Sort.by(Sort.Direction.DESC, "teamId"));
        Page<TeamResponseDto> teams;
        
        // 검색 조건이 있는 경우
        if (keyword != null && !keyword.trim().isEmpty()) {
            // 키워드 길이 검증
            if (keyword.trim().length() > 100) {
                log.error("키워드가 너무 깁니다 - keyword length: {}", keyword.trim().length());
                return ResponseEntity.badRequest()
                        .body(Page.empty(PageRequest.of(page, size)));
            }
            TeamSearchRequestDto searchRequest = new TeamSearchRequestDto();
            searchRequest.setKeyword(keyword.trim());
            searchRequest.setSearchTarget(searchTarget != null ? searchTarget : TeamSearchRequestDto.SearchTarget.ALL);
            searchRequest.setCategory(category);
            searchRequest.setPage(page);
            searchRequest.setSize(size);
            
            teams = teamService.searchTeamsPublic(searchRequest, pageable);
        } else if (category != null) {
            // 카테고리만 있는 경우
            teams = teamService.getTeamsByCategory(category, pageable);
        } else {
            // 기본 조회
            teams = teamService.getAllTeams(pageable);
        }
        
        try {
            log.info("팀 목록 조회 완료 - 총 팀 수: {}", teams.getTotalElements());
            return ResponseEntity.ok(teams);
        } catch (Exception e) {
            log.error("팀 목록 조회 중 오류 발생 - error: {}", e.getMessage());
            return ResponseEntity.status(500)
                    .body(Page.empty(PageRequest.of(page, size)));
        }
    }

    @Operation(summary = "팀 상세 조회", description = "특정 팀의 상세 정보를 조회합니다.")
    @GetMapping("/{teamId}")
    public ResponseEntity<?> getTeam(@PathVariable Long teamId) {
        try {
            TeamResponseDto team = teamService.getTeamById(teamId);
            return ResponseEntity.ok(team);
        } catch (RuntimeException e) {
            log.error("팀 조회 실패 - teamId: {}, error: {}", teamId, e.getMessage());
            return ResponseEntity.badRequest()
                    .body(Map.of("status", 400, "error", e.getMessage()));
        }
    }

    @Operation(summary = "팀 미팅 목록 조회", description = "특정 팀의 모든 미팅 목록을 조회합니다. 팀의 ACCEPTED 멤버만 조회 가능합니다.")
    @GetMapping("/{teamId}/meetings")
    public ResponseEntity<?> getTeamMeetings(
            @PathVariable Long teamId,
            @AuthenticationPrincipal User authenticatedUser) {
        
        if (authenticatedUser == null) {
            log.error("Authentication failed - no authenticated user");
            return ResponseEntity.status(401)
                    .body(Map.of("status", 401, "error", "로그인이 필요합니다"));
        }

        log.info("팀 미팅 목록 조회 요청. teamId: {}, userId: {}", teamId, authenticatedUser.getUserId());

        try {
            // 팀 존재 확인
            teamService.getTeamById(teamId);
            
            // 팀 멤버 권한 확인
            boolean isAcceptedMember = teamMemberService.isAcceptedTeamMember(teamId, authenticatedUser.getUserId());
            
            if (!isAcceptedMember) {
                log.error("팀 멤버 권한이 없습니다 - teamId: {}, userId: {}", teamId, authenticatedUser.getUserId());
                return ResponseEntity.status(403)
                        .body(Map.of("status", 403, "error", "팀 멤버만 미팅 목록을 조회할 수 있습니다."));
            }
            
            List<MeetingListResponse> meetings = meetingService.getMeetingsByTeam(teamId, authenticatedUser);
            
            log.info("팀 미팅 목록 조회 완료 - teamId: {}, userId: {}, 미팅 수: {}", 
                    teamId, authenticatedUser.getUserId(), meetings.size());
            return ResponseEntity.ok(meetings);
        } catch (RuntimeException e) {
            log.error("팀 미팅 목록 조회 실패 - teamId: {}, userId: {}, error: {}", 
                    teamId, authenticatedUser.getUserId(), e.getMessage());
            return ResponseEntity.badRequest()
                    .body(Map.of("status", 400, "error", e.getMessage()));
        }
    }

    @Operation(summary = "팀 탈퇴", description = "JWT 토큰을 통해 인증된 사용자가 해당 팀에서 탈퇴합니다.")
    @DeleteMapping("/{teamId}/team-members")
    public ResponseEntity<?> leaveTeam(
            @PathVariable Long teamId,
            @AuthenticationPrincipal User authenticatedUser) {

        if (authenticatedUser == null) {
            log.error("Authentication failed - no authenticated user");
            return ResponseEntity.status(401)
                    .body(Map.of("status", 401, "error", "로그인이 필요합니다"));
        }

        log.info("팀 탈퇴 요청. teamId: {}, userId: {}", teamId, authenticatedUser.getUserId());

        try {
            teamMemberService.leaveTeam(teamId, authenticatedUser.getUserId());

            log.info("팀 탈퇴 완료. teamId: {}, userId: {}", teamId, authenticatedUser.getUserId());
            return ResponseEntity.ok()
                    .body(Map.of("status", 200, "message", "팀에서 성공적으로 탈퇴했습니다."));
        } catch (RuntimeException e) {
            log.error("팀 탈퇴 실패. teamId: {}, userId: {}, error: {}",
                    teamId, authenticatedUser.getUserId(), e.getMessage());
            return ResponseEntity.badRequest()
                    .body(Map.of("status", 400, "error", e.getMessage()));
        }
    }
} 
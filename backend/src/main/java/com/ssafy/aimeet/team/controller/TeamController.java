package com.ssafy.aimeet.team.controller;

import com.ssafy.aimeet.common.enums.TeamCategory;
import com.ssafy.aimeet.team.dto.*;
import com.ssafy.aimeet.team.service.TeamService;
import com.ssafy.aimeet.user.domain.User;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@Slf4j
@RestController
@RequiredArgsConstructor
@RequestMapping("/teams")
@Tag(name = "Team", description = "팀 관련 API")
public class TeamController {

    private final TeamService teamService;

    @Operation(summary = "팀 생성", description = "새로운 팀을 생성합니다.")
    @PostMapping
    public ResponseEntity<TeamResponseDto> createTeam(
            @RequestBody @Valid TeamCreateRequestDto requestDto,
            @AuthenticationPrincipal User authenticatedUser) {
        
        log.info("Creating team with authenticated user: {} (userId: {})", 
                authenticatedUser.getNickname(), authenticatedUser.getUserId());
        
        TeamResponseDto response = teamService.createTeam(authenticatedUser.getUserId(), requestDto);
        return ResponseEntity.ok(response);
    }

    @Operation(summary = "팀 수정", description = "기존 팀 정보를 수정합니다. 팀장만 수정 가능하며, 팀장 변경도 가능합니다.")
    @PatchMapping("/{teamId}")
    public ResponseEntity<?> updateTeam(
            @PathVariable Long teamId,
            @RequestBody @Valid TeamUpdateRequestDto requestDto,
            @AuthenticationPrincipal User authenticatedUser) {
        
        if (authenticatedUser == null) {
            log.error("Authentication failed - no authenticated user");
            return ResponseEntity.status(401)
                    .body(Map.of("error", "Authentication required", "message", "로그인이 필요합니다"));
        }
        
        log.info("Updating team {} with authenticated user: {} (userId: {})", 
                teamId, authenticatedUser.getNickname(), authenticatedUser.getUserId());
        
        try {
            TeamResponseDto response = teamService.updateTeam(teamId, authenticatedUser.getUserId(), requestDto);
            return ResponseEntity.ok(response);
        } catch (RuntimeException e) {
            log.error("Error updating team {}: {}", teamId, e.getMessage());
            return ResponseEntity.badRequest()
                    .body(Map.of("error", "Update failed", "message", e.getMessage()));
        }
    }

    @Operation(summary = "팀 삭제", description = "팀을 삭제합니다.")
    @DeleteMapping("/{teamId}")
    public ResponseEntity<Void> deleteTeam(
            @PathVariable Long teamId,
            @AuthenticationPrincipal User authenticatedUser) {
        
        log.info("Deleting team {} with authenticated user: {} (userId: {})", 
                teamId, authenticatedUser.getNickname(), authenticatedUser.getUserId());
        
        teamService.deleteTeam(teamId, authenticatedUser.getUserId());
        return ResponseEntity.ok().build();
    }

    @Operation(summary = "팀 목록 조회", description = "팀 목록을 페이지네이션으로 조회합니다.")
    @GetMapping
    public ResponseEntity<Page<TeamResponseDto>> getTeams(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size,
            @RequestParam(required = false) TeamCategory category) {
        
        Pageable pageable = PageRequest.of(page, size);
        Page<TeamResponseDto> teams;
        
        if (category != null) {
            teams = teamService.getTeamsByCategory(category, pageable);
        } else {
            teams = teamService.getAllTeams(pageable);
        }
        
        return ResponseEntity.ok(teams);
    }

    @Operation(summary = "팀 상세 조회", description = "특정 팀의 상세 정보를 조회합니다.")
    @GetMapping("/{teamId}")
    public ResponseEntity<TeamResponseDto> getTeam(@PathVariable Long teamId) {
        TeamResponseDto team = teamService.getTeamById(teamId);
        return ResponseEntity.ok(team);
    }

    @Operation(summary = "팀 검색", description = "키워드와 카테고리로 팀을 검색합니다.")
    @GetMapping("/search")
    public ResponseEntity<Page<TeamResponseDto>> searchTeams(@ModelAttribute TeamSearchRequestDto searchRequest) {
        Pageable pageable = PageRequest.of(searchRequest.getPage(), searchRequest.getSize());
        Page<TeamResponseDto> teams = teamService.searchTeamsPublic(searchRequest, pageable);
        return ResponseEntity.ok(teams);
    }
} 
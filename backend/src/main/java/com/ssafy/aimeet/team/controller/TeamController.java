package com.ssafy.aimeet.team.controller;

import com.ssafy.aimeet.team.dto.TeamCreateRequestDto;
import com.ssafy.aimeet.team.dto.TeamResponseDto;
import com.ssafy.aimeet.team.dto.TeamUpdateRequestDto;
import com.ssafy.aimeet.team.service.TeamService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import jakarta.validation.Valid;

@Tag(name = "Team", description = "팀 관리 API")
@RestController
@RequestMapping("/teams")
@RequiredArgsConstructor
public class TeamController {
    
    private final TeamService teamService;

    @Operation(summary = "팀 생성", description = "새로운 팀을 생성합니다.")
    @PostMapping
    public ResponseEntity<TeamResponseDto> createTeam(
            @RequestBody @Valid TeamCreateRequestDto requestDto) {
        TeamResponseDto response = teamService.createTeam(1L, requestDto); // TODO: 실제 사용자 ID로 변경
        return ResponseEntity.ok(response);
    }

    @Operation(summary = "팀 상세 조회", description = "팀 ID로 팀 상세 정보를 조회합니다.")
    @GetMapping("/{teamId}")
    public ResponseEntity<TeamResponseDto> getTeam(@PathVariable Long teamId) {
        TeamResponseDto response = teamService.getTeam(teamId);
        return ResponseEntity.ok(response);
    }

    @Operation(summary = "팀 목록 조회", description = "팀 목록을 페이징하여 조회합니다.")
    @GetMapping
    public ResponseEntity<Page<TeamResponseDto>> getTeams(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        // TODO: 검색 조건 추가
        Page<TeamResponseDto> response = teamService.getTeams(null);
        return ResponseEntity.ok(response);
    }

    @Operation(summary = "팀 정보 수정", description = "팀 정보를 수정합니다.")
    @PatchMapping("/{teamId}")
    public ResponseEntity<TeamResponseDto> updateTeam(
            @PathVariable Long teamId,
            @RequestBody TeamUpdateRequestDto requestDto) {
        TeamResponseDto response = teamService.updateTeam(teamId, 1L, requestDto); // TODO: 실제 사용자 ID로 변경
        return ResponseEntity.ok(response);
    }

    @Operation(summary = "팀 삭제", description = "팀을 삭제합니다.")
    @DeleteMapping("/{teamId}")
    public ResponseEntity<Void> deleteTeam(@PathVariable Long teamId) {
        teamService.deleteTeam(teamId, 1L); // TODO: 실제 사용자 ID로 변경
        return ResponseEntity.noContent().build();
    }
} 
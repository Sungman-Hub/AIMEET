package com.ssafy.aimeet.team.controller;

import com.ssafy.aimeet.team.dto.TeamMemberRequestDto;
import com.ssafy.aimeet.team.dto.TeamMemberResponseDto;
import com.ssafy.aimeet.team.dto.TeamMemberRequestListResponseDto;
import com.ssafy.aimeet.team.service.TeamMemberService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import jakarta.validation.Valid;
import java.util.List;

@Slf4j
@Tag(name = "Team Member", description = "팀 멤버 관리 API")
@RestController
@RequestMapping("/team-members")
@RequiredArgsConstructor
public class TeamMemberController {
    
    private final TeamMemberService teamMemberService;

    @Operation(summary = "팀 가입 요청", description = "새로운 팀 가입 요청을 생성합니다.")
    @PostMapping
    public ResponseEntity<TeamMemberResponseDto> requestJoinTeam(
            @RequestBody @Valid TeamMemberRequestDto requestDto) {
        log.info("팀 가입 요청. teamId: {}, userId: {}", requestDto.getTeamId(), requestDto.getUserId());
        
        TeamMemberResponseDto response = teamMemberService.requestJoinTeam(
            requestDto.getUserId(), requestDto);
            
        log.info("팀 가입 요청 완료. teamMemberId: {}", response.getTeamMemberId());
        return ResponseEntity.ok(response);
    }

    @Operation(summary = "팀 가입 요청 수락", description = "팀 가입 요청을 수락합니다.")
    @PatchMapping("/{teamMemberId}")
    public ResponseEntity<Void> acceptTeamMember(
            @PathVariable Long teamMemberId) {
        log.info("팀 가입 요청 수락. teamMemberId: {}", teamMemberId);
        
        teamMemberService.acceptTeamMember(teamMemberId);
        
        log.info("팀 가입 요청 수락 완료. teamMemberId: {}", teamMemberId);
        return ResponseEntity.noContent().build();
    }

    @Operation(summary = "팀 가입 요청 목록 조회", description = "특정 팀의 대기 중인 가입 요청 목록을 조회합니다.")
    @GetMapping("/{teamId}/member-requests")
    public ResponseEntity<List<TeamMemberRequestListResponseDto>> getPendingRequests(
            @PathVariable Long teamId) {
        log.info("팀 가입 요청 목록 조회. teamId: {}", teamId);
        
        List<TeamMemberRequestListResponseDto> pendingRequests = 
            teamMemberService.getPendingRequests(teamId);
            
        log.info("팀 가입 요청 목록 조회 완료. teamId: {}, count: {}", teamId, pendingRequests.size());
        return ResponseEntity.ok(pendingRequests);
    }

    @Operation(summary = "팀 가입 요청 삭제", description = "대기 중인 팀 가입 요청을 삭제합니다.")
    @RequestMapping(value = "/{teamMemberId}", method = RequestMethod.DELETE)
    public ResponseEntity<Void> deletePendingRequest(
            @PathVariable Long teamMemberId) {
        log.info("팀 가입 요청 삭제. teamMemberId: {}", teamMemberId);
        
        // TODO: 추후 요청자가 해당 팀의 관리자인지 확인하는 로직 추가 필요
        // 현재는 임시로 모든 요청 허용
        teamMemberService.deletePendingRequest(teamMemberId);
        
        log.info("팀 가입 요청 삭제 완료. teamMemberId: {}", teamMemberId);
        return ResponseEntity.noContent().build();
    }
} 
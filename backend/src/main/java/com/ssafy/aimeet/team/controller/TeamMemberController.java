package com.ssafy.aimeet.team.controller;

<<<<<<< HEAD
import com.ssafy.aimeet.common.security.JwtProvider;
import com.ssafy.aimeet.team.dto.TeamMemberRequestDto;
import com.ssafy.aimeet.team.dto.TeamMemberResponseDto;
import com.ssafy.aimeet.team.dto.InviteLinkResponseDto;
import com.ssafy.aimeet.team.dto.TeamMemberRequestListResponseDto;
import com.ssafy.aimeet.team.dto.TeamMemberPendingResponseDto;
import com.ssafy.aimeet.team.service.TeamMemberService;
import com.ssafy.aimeet.user.domain.User;
=======
import com.ssafy.aimeet.team.dto.TeamMemberRequestDto;
import com.ssafy.aimeet.team.dto.TeamMemberResponseDto;
import com.ssafy.aimeet.team.dto.TeamMemberRequestListResponseDto;
import com.ssafy.aimeet.team.service.TeamMemberService;
>>>>>>> feature/file-fixed
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
<<<<<<< HEAD
import org.springframework.security.core.annotation.AuthenticationPrincipal;
=======
>>>>>>> feature/file-fixed
import org.springframework.web.bind.annotation.*;

import jakarta.validation.Valid;
import java.util.List;
<<<<<<< HEAD
import java.util.Map;
=======
>>>>>>> feature/file-fixed

@Slf4j
@Tag(name = "Team Member", description = "팀 멤버 관리 API")
@RestController
@RequestMapping("/team-members")
@RequiredArgsConstructor
public class TeamMemberController {
    
    private final TeamMemberService teamMemberService;
<<<<<<< HEAD
    private final JwtProvider jwtProvider;

    @Operation(summary = "팀 가입 요청", description = "JWT 토큰을 통해 인증된 사용자가 팀 가입 요청을 생성합니다.")
    @PostMapping
    public ResponseEntity<?> requestJoinTeam(
            @RequestBody @Valid TeamMemberRequestDto requestDto,
            @AuthenticationPrincipal User authenticatedUser) {
        
        if (authenticatedUser == null) {
            log.error("Authentication failed - no authenticated user");
            return ResponseEntity.status(401)
                    .body(Map.of("error", "Authentication required", "message", "로그인이 필요합니다"));
        }
        
        log.info("팀 가입 요청. teamId: {}, userId: {}", requestDto.getTeamId(), authenticatedUser.getUserId());
        
        try {
            TeamMemberResponseDto response = teamMemberService.requestJoinTeam(
                authenticatedUser.getUserId(), requestDto);
                
            log.info("팀 가입 요청 완료. teamMemberId: {}, userId: {}", 
                    response.getTeamMemberId(), authenticatedUser.getUserId());
            return ResponseEntity.ok(response);
        } catch (RuntimeException e) {
            log.error("팀 가입 요청 실패. teamId: {}, userId: {}, error: {}", 
                    requestDto.getTeamId(), authenticatedUser.getUserId(), e.getMessage());
            return ResponseEntity.badRequest()
                    .body(Map.of("error", "Request failed", "message", e.getMessage()));
        }
    }

    @Operation(summary = "팀 가입 요청 수락", description = "JWT 토큰을 통해 인증된 팀장이 팀 가입 요청을 수락합니다.")
    @PatchMapping("/{teamMemberId}")
    public ResponseEntity<?> acceptTeamMember(
            @PathVariable Long teamMemberId,
            @AuthenticationPrincipal User authenticatedUser) {
        
        if (authenticatedUser == null) {
            log.error("Authentication failed - no authenticated user");
            return ResponseEntity.status(401)
                    .body(Map.of("error", "Authentication required", "message", "로그인이 필요합니다"));
        }
        
        log.info("팀 가입 요청 수락. teamMemberId: {}, userId: {}", teamMemberId, authenticatedUser.getUserId());
        
        try {
            teamMemberService.acceptTeamMemberByLeader(teamMemberId, authenticatedUser.getUserId());
            
            log.info("팀 가입 요청 수락 완료. teamMemberId: {}, userId: {}", teamMemberId, authenticatedUser.getUserId());
            return ResponseEntity.noContent().build();
        } catch (RuntimeException e) {
            log.error("팀 가입 요청 수락 실패. teamMemberId: {}, userId: {}, error: {}", 
                    teamMemberId, authenticatedUser.getUserId(), e.getMessage());
            return ResponseEntity.badRequest()
                    .body(Map.of("error", "Accept failed", "message", e.getMessage()));
        }
    }

    @Operation(summary = "팀 가입 요청 목록 조회", description = "JWT 토큰을 통해 인증된 팀장이 해당 팀의 대기 중인 가입 요청 목록을 조회합니다.")
    @GetMapping("/{teamId}/member-requests")
    public ResponseEntity<?> getPendingRequests(
            @PathVariable Long teamId,
            @AuthenticationPrincipal User authenticatedUser) {
        
        if (authenticatedUser == null) {
            log.error("Authentication failed - no authenticated user");
            return ResponseEntity.status(401)
                    .body(Map.of("error", "Authentication required", "message", "로그인이 필요합니다"));
        }
        
        log.info("팀 가입 요청 목록 조회. teamId: {}, userId: {}", teamId, authenticatedUser.getUserId());
        
        try {
            List<TeamMemberPendingResponseDto> pendingRequests = 
                teamMemberService.getPendingRequestsByLeader(teamId, authenticatedUser.getUserId());
                
            log.info("팀 가입 요청 목록 조회 완료. teamId: {}, count: {}", teamId, pendingRequests.size());
            return ResponseEntity.ok(pendingRequests);
        } catch (RuntimeException e) {
            log.error("팀 가입 요청 목록 조회 실패. teamId: {}, userId: {}, error: {}", 
                    teamId, authenticatedUser.getUserId(), e.getMessage());
            return ResponseEntity.badRequest()
                    .body(Map.of("error", "Request failed", "message", e.getMessage()));
        }
    }

    @Operation(summary = "팀 멤버 삭제", description = "JWT 토큰을 통해 인증된 팀장이 해당 팀의 멤버를 삭제합니다.")
    @DeleteMapping("/{teamMemberId}")
    public ResponseEntity<?> deleteTeamMember(
            @PathVariable Long teamMemberId,
            @AuthenticationPrincipal User authenticatedUser) {
        
        if (authenticatedUser == null) {
            log.error("Authentication failed - no authenticated user");
            return ResponseEntity.status(401)
                    .body(Map.of("error", "Authentication required", "message", "로그인이 필요합니다"));
        }
        
        log.info("팀 멤버 삭제 요청. teamMemberId: {}, userId: {}", teamMemberId, authenticatedUser.getUserId());
        
        try {
            teamMemberService.deleteTeamMemberByLeader(teamMemberId, authenticatedUser.getUserId());
            
            log.info("팀 멤버 삭제 완료. teamMemberId: {}, userId: {}", teamMemberId, authenticatedUser.getUserId());
            return ResponseEntity.noContent().build();
        } catch (RuntimeException e) {
            log.error("팀 멤버 삭제 실패. teamMemberId: {}, userId: {}, error: {}", 
                    teamMemberId, authenticatedUser.getUserId(), e.getMessage());
            return ResponseEntity.badRequest()
                    .body(Map.of("error", "Delete failed", "message", e.getMessage()));
        }
    }

    @Operation(summary = "팀 멤버 초대 링크 생성", description = "팀원을 멤버로 초대할 수 있는 링크를 생성합니다. (팀장만 가능)")
    @PostMapping("/{teamId}/invite-link")
    public ResponseEntity<InviteLinkResponseDto> generateInviteLink(
            @PathVariable Long teamId,
            @AuthenticationPrincipal User authenticatedUser
    ) {
        InviteLinkResponseDto response = teamMemberService.generateInviteLink(teamId, authenticatedUser.getUserId());
        return ResponseEntity.ok(response);
    }

=======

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
>>>>>>> feature/file-fixed
} 
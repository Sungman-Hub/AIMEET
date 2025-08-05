package com.ssafy.aimeet.team.controller;

import com.ssafy.aimeet.common.security.JwtProvider;
import com.ssafy.aimeet.notification.dto.NotificationCreateRequest;
import com.ssafy.aimeet.notification.service.NotificationService;
import com.ssafy.aimeet.common.enums.NotificationType;
import com.ssafy.aimeet.team.dto.TeamMemberRequestDto;
import com.ssafy.aimeet.team.dto.TeamMemberResponseDto;
import com.ssafy.aimeet.team.dto.InviteLinkResponseDto;
import com.ssafy.aimeet.team.dto.TeamMemberRequestListResponseDto;
import com.ssafy.aimeet.team.dto.TeamMemberPendingResponseDto;
import com.ssafy.aimeet.team.dto.TeamMemberListResponseDto;
import com.ssafy.aimeet.team.dto.TeamMemberDeletionResult;
import com.ssafy.aimeet.team.dto.TeamJoinRequestResult;
import com.ssafy.aimeet.team.dto.TeamAcceptanceResult;
import com.ssafy.aimeet.team.service.TeamMemberService;
import com.ssafy.aimeet.user.domain.User;
import com.ssafy.aimeet.team.dto.UserTeamMembershipDto;
import com.ssafy.aimeet.common.enums.MemberStatus;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import jakarta.validation.Valid;
import java.util.List;
import java.util.Map;

@Slf4j
@Tag(name = "Team Member", description = "팀 멤버 관리 API")
@RestController
@RequestMapping("/team-members")
@RequiredArgsConstructor
public class TeamMemberController {

    private final TeamMemberService teamMemberService;
    private final JwtProvider jwtProvider;
    private final NotificationService notificationService;

    @Operation(summary = "팀 가입 요청", description = "JWT 토큰을 통해 인증된 사용자가 팀 가입 요청을 생성합니다.")
    @PostMapping
    public ResponseEntity<?> requestJoinTeam(
            @RequestBody @Valid TeamMemberRequestDto requestDto,
            @AuthenticationPrincipal User authenticatedUser) {

        if (authenticatedUser == null) {
            log.error("Authentication failed - no authenticated user");
            return ResponseEntity.status(401)
                    .body(Map.of("status", 401, "error", "로그인이 필요합니다"));
        }

        log.info("팀 가입 요청. teamId: {}, userId: {}", requestDto.getTeamId(), authenticatedUser.getUserId());

        try {
            TeamMemberResponseDto response = teamMemberService.requestJoinTeam(
                authenticatedUser.getUserId(), requestDto);

            log.info("팀 가입 요청 완료. teamMemberId: {}, userId: {}",
                    response.getTeamMemberId(), authenticatedUser.getUserId());
            
            // 팀장에게 가입 요청 알림 생성
            TeamJoinRequestResult joinRequestResult = teamMemberService.getJoinRequestInfo(
                authenticatedUser.getUserId(), requestDto.getTeamId());
            
            NotificationCreateRequest notificationRequest = NotificationCreateRequest.builder()
                .userId(joinRequestResult.getLeaderId())
                .type(NotificationType.INVITE_RECEIVED)
                .message(joinRequestResult.getRequesterNickname() + "님이 " + joinRequestResult.getTeamName() + " 가입 요청을 보냈습니다.")
                .teamId(requestDto.getTeamId())
                .meetingId(null)
                .senderId(authenticatedUser.getUserId())
                .build();
            
            notificationService.createNotification(notificationRequest);
            log.info("팀 가입 요청 알림 생성 완료. leaderId: {}, requesterNickname: {}, teamName: {}", 
                joinRequestResult.getLeaderId(), joinRequestResult.getRequesterNickname(), joinRequestResult.getTeamName());
            
            return ResponseEntity.ok(response);
        } catch (RuntimeException e) {
            log.error("팀 가입 요청 실패. teamId: {}, userId: {}, error: {}",
                    requestDto.getTeamId(), authenticatedUser.getUserId(), e.getMessage());
            
            // 정원 초과 메시지인지 확인
            String errorMessage = e.getMessage();
            if (errorMessage.contains("팀 정원이 가득 찼습니다")) {
                return ResponseEntity.badRequest()
                        .body(Map.of("status", 400, "error", errorMessage));
            } else {
                return ResponseEntity.badRequest()
                        .body(Map.of("status", 400, "error", errorMessage));
            }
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
                    .body(Map.of("status", 401, "error", "로그인이 필요합니다"));
        }

        log.info("팀 가입 요청 수락. teamMemberId: {}, userId: {}", teamMemberId, authenticatedUser.getUserId());

        try {
            TeamAcceptanceResult result = teamMemberService.acceptTeamMemberByLeader(teamMemberId, authenticatedUser.getUserId());

            log.info("팀 가입 요청 수락 완료. teamMemberId: {}, userId: {}", teamMemberId, authenticatedUser.getUserId());
            
            // 팀 가입 승인 알림 생성
            NotificationCreateRequest notificationRequest = NotificationCreateRequest.builder()
                .userId(result.getAcceptedUserId())
                .type(NotificationType.TEAM_REQUEST_ACCEPTED)
                .message(result.getTeamName() + " 팀 가입 요청이 승인되었습니다.")
                .teamId(result.getTeamId())
                .meetingId(null)
                .senderId(authenticatedUser.getUserId())
                .build();
            
            notificationService.createNotification(notificationRequest);
            log.info("팀 가입 승인 알림 생성 완료. acceptedUserId: {}, teamName: {}", result.getAcceptedUserId(), result.getTeamName());
            
            return ResponseEntity.ok()
                    .body(Map.of("status", 200, "message", "팀 가입 요청이 성공적으로 수락되었습니다."));
        } catch (RuntimeException e) {
            log.error("팀 가입 요청 수락 실패. teamMemberId: {}, userId: {}, error: {}",
                    teamMemberId, authenticatedUser.getUserId(), e.getMessage());
            
            // 정원 초과 메시지인지 확인
            String errorMessage = e.getMessage();
            if (errorMessage.contains("팀 정원이 가득 찼습니다")) { 
                return ResponseEntity.badRequest()
                        .body(Map.of("status", 400, "error", errorMessage));
            } else {
                return ResponseEntity.badRequest()
                        .body(Map.of("status", 400, "error", errorMessage));
            }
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
                    .body(Map.of("status", 401, "error", "로그인이 필요합니다"));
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
                    .body(Map.of("status", 400, "error", e.getMessage()));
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
                    .body(Map.of("status", 401, "error", "로그인이 필요합니다"));
        }

        log.info("팀 멤버 삭제 요청. teamMemberId: {}, userId: {}", teamMemberId, authenticatedUser.getUserId());

        try {
            TeamMemberDeletionResult result = teamMemberService.deleteTeamMemberByLeader(teamMemberId, authenticatedUser.getUserId());

            log.info("팀 멤버 삭제 완료. teamMemberId: {}, userId: {}, status: {}", teamMemberId, authenticatedUser.getUserId(), result.getStatus());
            
            // 상태에 따라 알림 생성
            if ("PENDING".equals(result.getStatus())) {
                // 팀 요청 거절 알림 생성
                NotificationCreateRequest notificationRequest = NotificationCreateRequest.builder()
                    .userId(result.getDeletedUserId())
                    .type(NotificationType.TEAM_REQUEST_REJECTED)
                    .message(result.getTeamName() + " 팀 가입 요청이 거절되었습니다.")
                    .teamId(null) // 팀에 가입하지 않았으므로 teamId는 null
                    .meetingId(null)
                    .senderId(authenticatedUser.getUserId())
                    .build();
                
                notificationService.createNotification(notificationRequest);
                log.info("팀 요청 거절 알림 생성 완료. deletedUserId: {}, teamName: {}", result.getDeletedUserId(), result.getTeamName());
            } else if ("ACCEPTED".equals(result.getStatus())) {
                // 팀 강퇴 알림 생성
                NotificationCreateRequest notificationRequest = NotificationCreateRequest.builder()
                    .userId(result.getDeletedUserId())
                    .type(NotificationType.KICKED_FROM_TEAM)
                    .message(result.getTeamName() + "에서 강제 퇴장 되었습니다.")
                    .teamId(null) // 팀에서 나갔으므로 teamId는 null
                    .meetingId(null)
                    .senderId(authenticatedUser.getUserId())
                    .build();
                
                notificationService.createNotification(notificationRequest);
                log.info("팀 강퇴 알림 생성 완료. deletedUserId: {}, teamName: {}", result.getDeletedUserId(), result.getTeamName());
            }
            
            // 상태에 따라 다른 메시지 반환
            String message;
            if ("PENDING".equals(result.getStatus())) {
                message = "팀 요청 거절";
            } else if ("ACCEPTED".equals(result.getStatus())) {
                message = "팀 강퇴 완료";
            } else {
                message = "팀 멤버 삭제 완료";
            }
            
            return ResponseEntity.ok()
                    .body(Map.of("status", 200, "message", message));
        } catch (RuntimeException e) {
            log.error("팀 멤버 삭제 실패. teamMemberId: {}, userId: {}, error: {}",
                    teamMemberId, authenticatedUser.getUserId(), e.getMessage());
            return ResponseEntity.badRequest()
                    .body(Map.of("status", 400, "error", e.getMessage()));
        }
    }



    @Operation(summary = "팀 멤버 목록 조회", description = "특정 팀의 멤버 목록을 조회합니다. (인증 불필요)")
    @GetMapping("/{teamId}")
    public ResponseEntity<?> getTeamMembers(@PathVariable Long teamId) {
        log.info("팀 멤버 목록 조회 요청. teamId: {}", teamId);

        try {
            List<TeamMemberListResponseDto> members = teamMemberService.getTeamMembers(teamId);
            
            log.info("팀 멤버 목록 조회 완료. teamId: {}, count: {}", teamId, members.size());
            return ResponseEntity.ok(members);
        } catch (RuntimeException e) {
            log.error("팀 멤버 목록 조회 실패. teamId: {}, error: {}", teamId, e.getMessage());
            return ResponseEntity.badRequest()
                    .body(Map.of("status", 400, "error", e.getMessage()));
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

    @Operation(summary = "사용자 팀 멤버십 정보 조회", description = "로그인한 사용자가 속한 모든 팀의 멤버십 정보를 조회합니다.")
    @GetMapping("/my-teams")
    public ResponseEntity<?> getMyTeamMemberships(@AuthenticationPrincipal User authenticatedUser) {

        if (authenticatedUser == null) {
            log.error("Authentication failed - no authenticated user");
            return ResponseEntity.status(401)
                    .body(Map.of("status", 401, "error", "로그인이 필요합니다"));
        }

        log.info("사용자 팀 멤버십 정보 조회 요청. userId: {}", authenticatedUser.getUserId());

        try {
            List<UserTeamMembershipDto> memberships = teamMemberService.getUserTeamMemberships(authenticatedUser.getUserId());

            log.info("사용자 팀 멤버십 정보 조회 완료. userId: {}, count: {}", 
                    authenticatedUser.getUserId(), memberships.size());
            
            return ResponseEntity.ok(memberships);
        } catch (RuntimeException e) {
            log.error("사용자 팀 멤버십 정보 조회 실패. userId: {}, error: {}", 
                    authenticatedUser.getUserId(), e.getMessage());
            return ResponseEntity.badRequest()
                    .body(Map.of("status", 400, "error", e.getMessage()));
        }
    }


} 
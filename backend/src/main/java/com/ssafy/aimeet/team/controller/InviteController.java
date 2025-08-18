package com.ssafy.aimeet.team.controller;

import com.ssafy.aimeet.team.dto.InviteAcceptRequestDto;
//import com.ssafy.aimeet.team.dto.InviteAcceptResponseDto;
import com.ssafy.aimeet.team.dto.InviteAcceptResponseDto;
import com.ssafy.aimeet.team.dto.TeamResponseDto;
import com.ssafy.aimeet.team.service.InviteService;
import com.ssafy.aimeet.user.domain.User;
import io.swagger.v3.oas.annotations.Operation;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/invites")
@RequiredArgsConstructor
public class InviteController {

    private final InviteService inviteService;

    @Operation(summary = "자동 초대 수락", description = "초대 토큰을 검증하고, 해당 팀에 멤버로 가입시킨 후 팀 정보를 반환합니다.")
    @PostMapping("/accept")
    public ResponseEntity<InviteAcceptResponseDto> acceptInvite(
            @RequestBody InviteAcceptRequestDto requestDto,
            @AuthenticationPrincipal User authenticatedUser
    ) {
        Long userId = (authenticatedUser != null) ? authenticatedUser.getUserId() : null;
        InviteAcceptResponseDto res = inviteService.acceptInvite(requestDto.getInviteToken(), userId);
        return ResponseEntity.ok(res); // 항상 200 + outcome
    }
}

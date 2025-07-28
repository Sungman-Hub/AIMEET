package com.ssafy.aimeet.team.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import lombok.Getter;

@Getter
public class InviteAcceptRequestDto {

    @Schema(description = "초대 토큰", example = "eyJhbGciOiJIUzI1NiIsInR5cCI6...")
    private String inviteToken;
}
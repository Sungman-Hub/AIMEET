package com.ssafy.aimeet.team.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import lombok.AllArgsConstructor;
import lombok.Getter;

@Getter
@AllArgsConstructor
public class InviteLinkResponseDto {

    @Schema(description = "초대 링크", example = "https://aimeet.com/invite?token=xxx.yyy.zzz")
    private String inviteLink;
}
package com.ssafy.aimeet.user.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import lombok.Getter;
import lombok.Setter;

@Getter @Setter
public class UserUpdateRequest {

    @Schema(description = "변경할 닉네임", example = "양쓰")
    private String nickname;

    @Schema(description = "회원 탈퇴 여부 (true 시 탈퇴)", example = "true")
    private boolean isDel;

}

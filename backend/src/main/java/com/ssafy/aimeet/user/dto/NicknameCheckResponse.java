package com.ssafy.aimeet.user.dto;

import io.swagger.v3.oas.annotations.media.Schema;

public class NicknameCheckResponse {

    @Schema(description = "닉네임 사용 가능 여부", example = "true")
    private boolean available;

    public NicknameCheckResponse(boolean available) {
        this.available = available;
    }

    public boolean isAvailable() {
        return available;
    }

}

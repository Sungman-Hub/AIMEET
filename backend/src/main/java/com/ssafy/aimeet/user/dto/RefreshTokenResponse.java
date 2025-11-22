package com.ssafy.aimeet.user.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import lombok.*;

@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class RefreshTokenResponse {

    @Schema(description = "새로운 Access Token", example = "eyJhbGciOiJIUzI1NiIsInR5cCI6...")
    private String accessToken;

    @Schema(description = "새로운 Refresh Token Handle (쿠키에 자동 저장됨, 클라이언트에서 볼 수 없음)")
    private String handle;

    @Schema(description = "Refresh Token 만료 시간 (밀리초)")
    private long expirationMillis;

}
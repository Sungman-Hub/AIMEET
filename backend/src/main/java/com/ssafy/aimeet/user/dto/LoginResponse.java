package com.ssafy.aimeet.user.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import lombok.*;


@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class LoginResponse {

    @Schema(description = "Access Token", example = "eyJhbGciOiJIUzI1NiIsInR5cCI6...")
    private String accessToken;

    @Schema(description = "Refresh Token", example = "eyJhbGciOiJIUzI1NiIsInR5cCI6...")
    private String refreshToken;

    @Schema(description = "로그인한 사용자 정보")
    private UserDto user;

    @Schema(description = "회원가입이 필요한 경우 true")
    private boolean needRegister;

    @Schema(description = "회원가입이 필요한 경우 providerId 전달")
    private String providerId;

    @Schema(description = "회원가입 필요 시 함께 넘겨줄 이메일")
    private String email;

}

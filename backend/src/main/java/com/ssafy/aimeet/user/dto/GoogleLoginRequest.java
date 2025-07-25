package com.ssafy.aimeet.user.dto;

import io.swagger.v3.oas.annotations.media.Schema;

public class GoogleLoginRequest {

    @Schema(description = "프론트에서 받은 Google ID Token", example = "eyJhbGciOiJSUzI1NiIsIn...")
    private String idToken;

}

package com.ssafy.aimeet.user.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import lombok.Getter;
import lombok.Setter;
import lombok.NoArgsConstructor;
import lombok.AllArgsConstructor;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class GoogleLoginRequest {

    @Schema(description = "프론트에서 받은 Google ID Token", example = "eyJhbGciOiJSUzI1NiIsIn...")
    private String idToken;

}

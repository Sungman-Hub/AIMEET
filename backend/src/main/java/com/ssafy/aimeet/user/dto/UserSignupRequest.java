package com.ssafy.aimeet.user.dto;

import com.ssafy.aimeet.common.enums.Gender;
import io.swagger.v3.oas.annotations.media.Schema;
import lombok.*;

import java.time.LocalDate;

@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class UserSignupRequest {

    @Schema(description = "소셜 로그인 고유 ID")
    private String providerId;

    @Schema(description = "이메일", example = "ssafy@gmail.com")
    private String email;

    @Schema(description = "닉네임", example = "양쓰")
    private String nickname;

    @Schema(description = "성별", example = "MALE")
    private Gender gender;

    @Schema(description = "생년월일", example = "1995-09-14")
    private LocalDate birth;

}

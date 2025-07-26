package com.ssafy.aimeet.user.dto;

import com.ssafy.aimeet.common.enums.Gender;
import io.swagger.v3.oas.annotations.media.Schema;

import java.time.LocalDate;

public class UserSignupRequest {

    @Schema(description = "닉네임", example = "양쓰")
    private String nickname;

    @Schema(description = "성별", example = "MALE")
    private Gender gender;

    @Schema(description = "생년월일", example = "1995-09-14")
    private LocalDate birth;

}

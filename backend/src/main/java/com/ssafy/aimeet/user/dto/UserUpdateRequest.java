package com.ssafy.aimeet.user.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import io.swagger.v3.oas.annotations.media.Schema;
import lombok.Getter;
import lombok.Setter;

@Getter @Setter
public class UserUpdateRequest {

    @Schema(description = "변경할 닉네임", example = "양쓰")
    private String nickname;

    @Schema(description = "회원 탈퇴 여부 (true 시 탈퇴)", example = "true")
    @JsonProperty("isDel")
    private Boolean isDel;

    @Schema(description = "프로필 이미지 삭제 여부 (true 시 기본 이미지로 변경)", example = "true")
    private Boolean deleteProfileImage;

}

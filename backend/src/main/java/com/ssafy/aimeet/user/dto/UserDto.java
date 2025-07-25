package com.ssafy.aimeet.user.dto;

import com.ssafy.aimeet.user.domain.User;

import io.swagger.v3.oas.annotations.media.Schema;

import java.time.LocalDate;

public class UserDto {

    @Schema(description = "유저 ID", example = "12")
    private Long userId;

    @Schema(description = "이메일", example = "ham@gmail.com")
    private String email;

    @Schema(description = "닉네임", example = "양현서")
    private String nickname;

    @Schema(description = "성별", example = "FEMALE")
    private String gender;

    @Schema(description = "생일", example = "1995-09-14")
    private LocalDate birth;

    @Schema(description = "프로필 이미지 URL")
    private String profileImage;

    @Schema(description = "탈퇴 상태 여부", example = "true")
    private boolean isDel;

    public static UserDto from(User user) {
        UserDto dto = new UserDto();
        dto.userId = user.getUserId();
        dto.email = user.getEmail();
        dto.nickname = user.getNickname();
        dto.gender = user.getGender();
        dto.birth = user.getBirth();
        dto.profileImage = user.getProfileImage();
        dto.isDel = user.isDel();
        return dto;
    }

}

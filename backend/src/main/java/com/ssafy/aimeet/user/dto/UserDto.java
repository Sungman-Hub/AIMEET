package com.ssafy.aimeet.user.dto;

import com.ssafy.aimeet.common.enums.Gender;
import com.ssafy.aimeet.user.domain.User;

import io.swagger.v3.oas.annotations.media.Schema;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.time.Instant;
import java.time.LocalDate;

@Getter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class UserDto {

    @Schema(description = "유저 ID", example = "12")
    private Long userId;

    @Schema(description = "이메일", example = "ham@gmail.com")
    private String email;

    @Schema(description = "닉네임", example = "양현서")
    private String nickname;

    @Schema(description = "성별", example = "FEMALE")
    private Gender gender;

    @Schema(description = "생일", example = "1995-09-14")
    private LocalDate birth;

    @Schema(description = "프로필 이미지 URL")
    private String profileImage;

    @Schema(description = "가입일", example = "2025-07-31")
    private Instant createdAt;

    @Schema(description = "탈퇴 상태 여부", example = "true")
    private boolean isDel;

    public static UserDto from(User user) {
        return UserDto.builder()
                .userId(user.getUserId())
                .email(user.getEmail())
                .nickname(user.getNickname())
                .gender(user.getGender())
                .birth(user.getBirth())
                .profileImage(user.getProfileImage())
                .createdAt(user.getCreatedAt())
                .isDel(user.isDel())
                .build();
    }

}

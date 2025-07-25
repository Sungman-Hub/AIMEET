package com.ssafy.aimeet.user.dto;

import com.ssafy.aimeet.user.domain.User;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Getter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class UserSummaryDto {

    private Long userId;
    private String email;
    private String nickname;
    private String profileImage;

    // Entity -> DTO 변환 메서드
    public static UserSummaryDto from(User user) {
        return UserSummaryDto.builder()
                .userId(user.getUserId())
                .email(user.getEmail())
                .nickname(user.getNickname())
                .profileImage(user.getProfileImage())
                .build();
    }
} 
package com.ssafy.aimeet.team.dto;

import lombok.*;

@Getter @Setter
@NoArgsConstructor @AllArgsConstructor @Builder
public class InviteAcceptResponseDto {
    private InviteAcceptOutcome outcome; // 위 Enum
    private String message;              // 사용자 안내문
    private Long teamId;                 // 성공/이미멤버일 때 이동용
    private Integer currentMembers;      // 선택: 정원 안내
    private Integer maxMembers;          // 선택: 정원 안내
}

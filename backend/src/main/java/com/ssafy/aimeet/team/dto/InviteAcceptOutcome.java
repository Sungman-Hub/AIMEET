package com.ssafy.aimeet.team.dto;

public enum InviteAcceptOutcome {
    JOINED,            // 정상 가입됨
    ALREADY_MEMBER,    // 이미 멤버
    TEAM_FULL,         // 정원 초과
    TEAM_LOCKED,       // 팀 잠금
    INVITE_INVALID,    // 토큰 문제
    TEAM_NOT_FOUND,    // 팀 없음
    UNAUTHORIZED       // 인증 누락
}

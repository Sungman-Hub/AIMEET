package com.ssafy.aimeet.common.enums;

public enum NotificationType {
    REQUEST_JOIN,            // 팀 가입 요청
    JOIN_APPROVE,            // 팀 가입 수락
    JOIN_REJECT,             // 팀 가입 거절
    KICKED_FROM_TEAM,        // 팀에서 강제 탈퇴됨
    LEADER_CHANGED,          // 팀장 변경
    MEETING_REMINDER         // 회의 시작 5분 전
} 
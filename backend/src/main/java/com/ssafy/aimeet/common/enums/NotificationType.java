package com.ssafy.aimeet.common.enums;

public enum NotificationType {
    INVITE_RECEIVED,         // 팀에 초대 요청
    INVITE_RESPONSE,         // 팀에 초대 요청 결과 (수락 or 거절)
    KICKED_FROM_TEAM,        // 팀에서 강제 탈퇴됨
    TEAM_REQUEST_REJECTED,   // 팀 가입 요청 거절
    TEAM_REQUEST_ACCEPTED,   // 팀 가입 요청 승인
    TEAM_LEADER_CHANGED,     // 권한 수정 (팀장 위임)
    MEETING_REMINDER         // 회의 시작 5분 전
} 
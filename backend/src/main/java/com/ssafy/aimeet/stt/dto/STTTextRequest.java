package com.ssafy.aimeet.stt.dto;

import lombok.Getter;

@Getter
public class STTTextRequest {
    private Long meetingId;
    private String sttText;
}
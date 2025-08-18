package com.ssafy.aimeet.stt.controller;

import com.ssafy.aimeet.stt.dto.STTTextRequest;
import com.ssafy.aimeet.stt.service.STTService;
import com.ssafy.aimeet.user.domain.User;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/stt-logs")
@RequiredArgsConstructor
@Tag(name = "STT", description = "STT 관련 API")
public class STTController {

    private final STTService sttService;

    @Operation(summary = "녹음 텍스트 전송", description = "개인 STT 결과를 서버에 주기적으로 전송합니다.")
    @PostMapping
    public ResponseEntity<?> sendSTTText(@RequestBody STTTextRequest request, @AuthenticationPrincipal User user) {
        boolean result = sttService.saveSTTText(request, user);
        if (result)
            return ResponseEntity.status(HttpStatus.CREATED).build();
        else
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).build();
    }

}

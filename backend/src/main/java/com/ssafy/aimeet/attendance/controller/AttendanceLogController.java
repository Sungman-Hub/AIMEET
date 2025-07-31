package com.ssafy.aimeet.attendance.controller;

import com.ssafy.aimeet.attendance.dto.AttendanceLogRequest;
import com.ssafy.aimeet.attendance.service.AttendanceLogService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@Tag(name = "Attendance Log", description = "출석 로그 기록 API")
@RestController
@RequestMapping("/attendance-log")
@RequiredArgsConstructor
public class AttendanceLogController {

    private final AttendanceLogService attendanceLogService;

    @Operation(summary = "출석 로그 기록", description = "회의 퇴장 시 출석 로그를 저장합니다.")
    @PostMapping
    public ResponseEntity<String> saveAttendanceLog(
            @RequestBody @Valid AttendanceLogRequest request
    ) {
        boolean result = attendanceLogService.saveAttendanceLog(request);

        if (!result) {
            return ResponseEntity
                    .badRequest()
                    .body("존재하지 않는 사용자 또는 회의입니다. / 또는 회의 시작 전입니다.");
        }

        return ResponseEntity
                .ok("출석 로그가 저장되었습니다.");
    }
}

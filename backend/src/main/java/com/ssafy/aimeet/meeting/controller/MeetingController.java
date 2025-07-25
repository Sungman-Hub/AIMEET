package com.ssafy.aimeet.meeting.controller;

import lombok.*;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import com.ssafy.aimeet.meeting.dto.*;
import com.ssafy.aimeet.meeting.service.MeetingService;
import io.swagger.v3.oas.annotations.*;
import java.util.List;

@RestController
@RequestMapping("/meetings")
@RequiredArgsConstructor
public class MeetingController {

    private final MeetingService meetingService;

    @Operation(summary = "회의 생성", description = "회의를 생성합니다.")
    @PostMapping
    public ResponseEntity<Long> createMeeting(@RequestBody MeetingCreateRequest request) {
        Long id = meetingService.createMeeting(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(id);
    }

    @Operation(summary = "회의 종료", description = "meetingId 해당하는 회의를 종료합니다.")
    @PostMapping("/{meetingId}")
    public ResponseEntity<Void> endMeeting(
            @Parameter(description = "조회할 팀 ID")
            @PathVariable Long meetingId, @RequestBody String summary) {
        meetingService.endMeeting(meetingId, summary);
        return ResponseEntity.ok().build();
    }

    @Operation(summary = "회의 상세 조회", description = "meetingId에 해당하는 회의 정보를 조회합니다.")
    @GetMapping("/{meetingId}")
    public ResponseEntity<MeetingResponse> getMeeting(
            @Parameter(description = "조회할 회의 ID")
            @PathVariable Long meetingId) {
        return ResponseEntity.ok(meetingService.getMeeting(meetingId));
    }

    @Operation(summary = "팀별 회의 목록 조회", description = "teamId 해당하는 회의 목록을 조회합니다.")
    @GetMapping("/{teamId}")
    public ResponseEntity<List<MeetingListResponse>> getTeamMeetings(
            @Parameter(description = "조회할 팀 ID")
            @PathVariable Long teamId) {
        return ResponseEntity.ok(meetingService.getMeetingsByTeam(teamId));
    }

    @Operation(summary = "회의 수정", description = "meetingId 해당하는 회의를 수정합니다.")
    @PatchMapping("/{meetingId}")
    public ResponseEntity<Void> updateMeeting(
            @Parameter(description = "조회할 회의 ID")
            @PathVariable Long meetingId, @RequestBody MeetingUpdateRequest request) {
        meetingService.updateMeeting(meetingId, request);
        return ResponseEntity.ok().build();
    }

    @Operation(summary = "회의 삭제", description = "meetingId 해당하는 회의를 삭제합니다.")
    @DeleteMapping("/{meetingId}")
    public ResponseEntity<Void> deleteMeeting(
            @Parameter(description = "조회할 회의 ID")
            @PathVariable Long meetingId) {
        meetingService.deleteMeeting(meetingId);
        return ResponseEntity.noContent().build();
    }
}

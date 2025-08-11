package com.ssafy.aimeet.meeting.controller;

import com.ssafy.aimeet.meeting.domain.Meeting;
import com.ssafy.aimeet.meeting.service.MeetingSummaryService;
import com.ssafy.aimeet.user.domain.User;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.*;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import com.ssafy.aimeet.meeting.dto.*;
import com.ssafy.aimeet.meeting.service.MeetingService;
import io.swagger.v3.oas.annotations.*;
import reactor.core.publisher.Mono;

import java.util.Optional;

@RestController
@RequestMapping("/meetings")
@RequiredArgsConstructor
@Tag(name = "Meeting", description = "미팅 관련 API")
public class MeetingController {

    private final MeetingService meetingService;
    private final MeetingSummaryService meetingSummaryService;

    @Operation(summary = "회의 생성", description = "회의를 생성합니다.")
    @PostMapping
    public ResponseEntity<?> createMeeting(@RequestBody MeetingCreateRequest request, @AuthenticationPrincipal User user) {
        Optional<MeetingResponse> meeting = meetingService.createMeeting(request, user);
        if (meeting.isPresent())
            return ResponseEntity.status(HttpStatus.CREATED).body(meeting.get());
        else
            return ResponseEntity.badRequest().build();
    }

//    @Operation(summary = "회의 종료", description = "meetingId 해당하는 회의를 종료합니다.")
//    @PostMapping("/{meetingId}")
//    public ResponseEntity<?> endMeeting(
//            @Parameter(description = "조회할 팀 ID")
//            @PathVariable Long meetingId, @AuthenticationPrincipal User user) {
//        Optional<MeetingResponse> result = meetingService.endMeeting(meetingId, user);
//        return  result.map(ResponseEntity::ok)
//                .orElseGet(() -> ResponseEntity.badRequest().build());
//    }

    @Operation(summary = "회의 상세 조회", description = "meetingId에 해당하는 회의 정보를 조회합니다.")
    @GetMapping("/{meetingId}")
    public ResponseEntity<?> getMeeting(
            @Parameter(description = "조회할 회의 ID")
            @PathVariable Long meetingId, @AuthenticationPrincipal User user) {
        Optional<MeetingResponse> result = meetingService.getMeeting(meetingId, user);
        return result.map(ResponseEntity::ok)
                .orElseGet(() -> ResponseEntity.status(HttpStatus.NOT_FOUND).build());
    }

    @Operation(summary = "회의 수정", description = "meetingId 해당하는 회의를 수정합니다.")
    @PatchMapping("/{meetingId}")
    public ResponseEntity<?> updateMeeting(
            @Parameter(description = "조회할 회의 ID")
            @PathVariable Long meetingId, @RequestBody MeetingUpdateRequest request,
            @AuthenticationPrincipal User user) {
        Optional<MeetingResponse> result = meetingService.updateMeeting(meetingId, user.getUserId(), request);
        return result.map(ResponseEntity::ok)
                .orElseGet(() -> ResponseEntity.status(HttpStatus.FORBIDDEN).build());
    }

    @Operation(summary = "회의 삭제", description = "meetingId 해당하는 회의를 삭제합니다.")
    @DeleteMapping("/{meetingId}")
    public ResponseEntity<Void> deleteMeeting(
            @Parameter(description = "조회할 회의 ID")
            @PathVariable Long meetingId, @AuthenticationPrincipal User user) {
        boolean result = meetingService.deleteMeeting(meetingId, user.getUserId());
        if (result)
            return ResponseEntity.noContent().build();
        else
            return ResponseEntity.badRequest().build();
    }

    @Operation(summary = "회의 요약", description = "meetingId 해당하는 회의를 요약합니다.")
    @PatchMapping("/{meetingId}/summary")
    public ResponseEntity<?> summarizeMeeting(
            @Parameter(description = "조회할 팀 ID")
            @PathVariable Long meetingId,
            @AuthenticationPrincipal User user) {

        Optional<MeetingResponse> result = meetingSummaryService.summarizeMeeting(meetingId, user);
        return result.map(ResponseEntity::ok)
                .orElseGet(() -> ResponseEntity.badRequest().build());
    }
}

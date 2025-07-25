package com.ssafy.aimeet.team.controller;

import com.ssafy.aimeet.team.dto.TeamMemberRequestDto;
import com.ssafy.aimeet.team.dto.TeamMemberResponseDto;
import com.ssafy.aimeet.team.dto.TeamMemberRequestListResponseDto;
import com.ssafy.aimeet.team.service.TeamMemberService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import jakarta.validation.Valid;
import java.util.List;

@RestController
@RequestMapping("/team-members")
@RequiredArgsConstructor
public class TeamMemberController {
    
    private final TeamMemberService teamMemberService;

    @PostMapping
    public ResponseEntity<TeamMemberResponseDto> requestJoinTeam(
            @RequestBody @Valid TeamMemberRequestDto requestDto) {
        TeamMemberResponseDto response = teamMemberService.requestJoinTeam(
            requestDto.getUserId(), requestDto);
        return ResponseEntity.ok(response);
    }

    @PatchMapping("/{teamMemberId}")
    public ResponseEntity<Void> acceptTeamMember(
            @PathVariable Long teamMemberId) {
        teamMemberService.acceptTeamMember(teamMemberId);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/{teamId}/member-requests")
    public ResponseEntity<List<TeamMemberRequestListResponseDto>> getPendingRequests(
            @PathVariable Long teamId) {
        List<TeamMemberRequestListResponseDto> pendingRequests = 
            teamMemberService.getPendingRequests(teamId);
        return ResponseEntity.ok(pendingRequests);
    }
} 
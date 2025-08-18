package com.ssafy.aimeet.user.controller;

import com.fasterxml.jackson.databind.DeserializationFeature;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.SerializationFeature;
import com.fasterxml.jackson.datatype.jsr310.JavaTimeModule;
import com.ssafy.aimeet.user.dto.NicknameCheckResponse;
import com.ssafy.aimeet.user.dto.UserDto;
import com.ssafy.aimeet.user.dto.UserProfileResponseDto;
import com.ssafy.aimeet.user.dto.UserUpdateRequest;
import com.ssafy.aimeet.user.service.UserService;
import com.ssafy.aimeet.team.dto.TeamResponseDto;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.util.List;
import java.util.Map;
import java.util.Optional;

@Tag(name = "user", description = "사용자 관련 API")
@RestController
@RequestMapping("/users")
@RequiredArgsConstructor // 생성자를 자동으로 생성해주는 어노테이션 (의존성 주입: 생성자 주입 방식)
public class UserController {

    private final UserService userService;

    @Operation(summary = "회원 정보 조회")
    @GetMapping("/{userId}")
    public ResponseEntity<UserDto> getUser(@PathVariable Long userId) {
        return ResponseEntity.of(userService.getUserById(userId));
    }

    @Operation(summary = "마이페이지용 회원 프로필 조회")
    @GetMapping("/{userId}/profile")
    public ResponseEntity<UserProfileResponseDto> getUserProfile(@PathVariable Long userId) {
        return ResponseEntity.ok(userService.getUserProfile(userId));
    }

    @Operation(summary = "회원 정보 수정 (닉네임 / 탈퇴 여부 / 프로필 이미지)")
    @PatchMapping(value = "/{userId}", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<?> updateUser(@PathVariable Long userId,
                                        @RequestPart("user") String userJson,
                                        @RequestPart(value = "profileImage", required = false) MultipartFile profileImage) {

        ObjectMapper mapper = new ObjectMapper();
        mapper.registerModule(new JavaTimeModule());
        mapper.disable(SerializationFeature.WRITE_DATES_AS_TIMESTAMPS);
        mapper.configure(DeserializationFeature.FAIL_ON_UNKNOWN_PROPERTIES, false);

        UserUpdateRequest request;

        try {
            request = mapper.readValue(userJson, UserUpdateRequest.class);
        } catch (IOException e) {
            return ResponseEntity.badRequest().body(Map.of("message", "요청 형식이 잘못되었습니다."));
        }

        Optional<UserDto> result = userService.updateUser(userId, request, profileImage);

        if (result.isPresent()) {
            return ResponseEntity.ok(result.get());
        } else {
            return ResponseEntity.badRequest().body(Map.of("message", "닉네임 중복 또는 사용자 없음"));
        }
    }

    @Operation(summary = "닉네임 중복 검사")
    @GetMapping("/check-nickname")
    public ResponseEntity<NicknameCheckResponse> checkNickname(@RequestParam String nickname) {
        boolean available = userService.isNicknameAvailable(nickname);
        return ResponseEntity.ok(new NicknameCheckResponse(available));
    }

    @Operation(summary = "내가 속한 팀 목록 조회")
    @GetMapping("/{userId}/teams")
    public ResponseEntity<List<TeamResponseDto>> getUserTeams(@PathVariable Long userId) {
        return ResponseEntity.of(userService.getUserTeams(userId));
    }

}

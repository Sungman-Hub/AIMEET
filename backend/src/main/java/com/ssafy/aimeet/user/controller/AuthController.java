package com.ssafy.aimeet.user.controller;

import com.fasterxml.jackson.databind.DeserializationFeature;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.SerializationFeature;
import com.fasterxml.jackson.datatype.jsr310.JavaTimeModule;
import com.ssafy.aimeet.common.security.CustomUserDetailsService;
import com.ssafy.aimeet.common.security.JwtProvider;
import com.ssafy.aimeet.user.domain.User;
import com.ssafy.aimeet.user.dto.GoogleLoginRequest;
import com.ssafy.aimeet.user.dto.LoginResponse;
import com.ssafy.aimeet.user.dto.UserDto;
import com.ssafy.aimeet.user.dto.UserSignupRequest;
import com.ssafy.aimeet.user.service.AuthService;
import com.ssafy.aimeet.user.service.GoogleLoginService;
import com.ssafy.aimeet.user.service.UserService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.redis.core.RedisTemplate;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.time.Duration;
import java.util.HashMap;
import java.util.Map;

@RequiredArgsConstructor
@RestController
@RequestMapping("/auth")
public class AuthController {

    private final GoogleLoginService googleLoginService;
    private final AuthService authService;
    private final UserService userService;
    private final JwtProvider jwtProvider;
    private final RedisTemplate<String, String> redisTemplate;
    private final CustomUserDetailsService userDetailsService;

    @PostMapping("/login")
    public ResponseEntity<?> socialLogin(@RequestBody GoogleLoginRequest request) {
        return googleLoginService.login(request);
    }

    @PostMapping(value = "/signup", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<?> signup(
            @RequestPart("user") String userJson,
            @RequestPart(value = "profileImage", required = false) MultipartFile profileImage
    ) {
//        System.out.println("📥 userJson = " + userJson);
        ObjectMapper mapper = new ObjectMapper();
        mapper.registerModule(new JavaTimeModule());
        mapper.disable(SerializationFeature.WRITE_DATES_AS_TIMESTAMPS);
        mapper.configure(DeserializationFeature.FAIL_ON_UNKNOWN_PROPERTIES, false);

        UserSignupRequest request;

        try {
            request = mapper.readValue(userJson, UserSignupRequest.class);
        } catch (IOException e) {
            throw new IllegalArgumentException("요청 형식이 잘못되었습니다.");
        }

        User user = userService.createSocialUser(request, profileImage);

        if (user == null) {
            return ResponseEntity.badRequest().body("회원가입 실패: 중복 또는 저장 오류");
        }

        String accessToken = jwtProvider.generateAccessToken(user);
        String refreshToken = jwtProvider.generateRefreshToken(user);

        LoginResponse response = LoginResponse.builder()
                .accessToken(accessToken)
                .refreshToken(refreshToken)
                .user(UserDto.from(user))
                .needRegister(false)
                .providerId(null)
                .email(null)
                .build();

        return ResponseEntity.ok(response);
    }

    @PostMapping("/logout")
    public ResponseEntity<?> logout(@RequestHeader("Authorization") String authHeader) {
        String token = authHeader.replace("Bearer ", "");

        boolean result = authService.logout(token);
        if (!result) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body("유효하지 않은 토큰입니다.");
        }

        return ResponseEntity.ok().build(); // 200 OK
    }

    @PostMapping("/reissue")
    public ResponseEntity<?> reissue(@RequestHeader("Authorization") String bearerToken) {
        if (bearerToken == null || !bearerToken.startsWith("Bearer ")) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body("유효한 refreshToken이 없습니다.");
        }

        String refreshToken = bearerToken.substring(7); // "Bearer " 제거

        // 토큰 유효성 확인
        if (!jwtProvider.validateToken(refreshToken)) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body("유효하지 않은 refreshToken입니다.");
        }

        // 토큰에서 userId 추출
        Long userId = jwtProvider.getUserIdFromToken(refreshToken);

        // Redis에 저장된 refreshToken 비교
        String redisKey = "RT:" + userId;
        String storedToken = redisTemplate.opsForValue().get(redisKey);

        if (storedToken == null || !storedToken.equals(refreshToken)) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body("저장된 refreshToken과 일치하지 않습니다.");
        }

        // accessToken 재발급
        User user = userDetailsService.loadUserEntityById(userId);
        String newAccessToken = jwtProvider.generateAccessToken(user);

        Map<String, String> tokenMap = new HashMap<>();
        tokenMap.put("accessToken", newAccessToken);
        tokenMap.put("refreshToken", refreshToken); // 기존 값 그대로 응답

        return ResponseEntity.ok(tokenMap);
    }

}

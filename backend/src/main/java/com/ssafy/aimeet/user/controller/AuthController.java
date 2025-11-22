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
import com.ssafy.aimeet.user.dto.RefreshTokenResponse;
import com.ssafy.aimeet.user.dto.UserDto;
import com.ssafy.aimeet.user.dto.UserSignupRequest;
import com.ssafy.aimeet.user.service.AuthService;
import com.ssafy.aimeet.user.service.GoogleLoginService;
import com.ssafy.aimeet.user.service.UserService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.redis.core.RedisTemplate;
import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.time.Duration;
import java.util.HashMap;
import java.util.Map;
import java.util.UUID;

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

        // handle(UUID) 생성
        String handle = UUID.randomUUID().toString();

        // Redis에 key : handle(UUID), value : refreshToken 저장
        String redisKey = "handle:" + handle;
        long expirationMillis = jwtProvider.getRefreshTokenExpirationMillis();
        redisTemplate.opsForValue().set(redisKey, refreshToken, Duration.ofMillis(expirationMillis));

        // 쿠키에 httpOnly로 handle 저장
        ResponseCookie cookie = ResponseCookie.from("refresh_handle", handle)
                .httpOnly(true)
                .secure(true)
                .path("/auth/reissue")
                .maxAge(Duration.ofMillis(expirationMillis))
                .sameSite("Strict")
                .build();

        LoginResponse response = LoginResponse.builder()
                .accessToken(accessToken)
                .user(UserDto.from(user))
                .needRegister(false)
                .providerId(null)
                .email(null)
                .build();

        return ResponseEntity.ok()
                .header(HttpHeaders.SET_COOKIE, cookie.toString())
                .body(response);
    }

    @PostMapping("/logout")
    public ResponseEntity<?> logout(@RequestHeader("Authorization") String authHeader,
                                    @CookieValue(value = "refresh_handle", required = false) String handle) {
        if (authHeader == null || !authHeader.startsWith("Bearer ")) {
            return ResponseEntity.badRequest().body("유효하지 않은 Authorization 헤더입니다.");
        }

        String token = authHeader.replace("Bearer ", "");

        boolean result = authService.logout(token, handle);
        if (!result) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body("유효하지 않은 토큰입니다.");
        }

        return ResponseEntity.ok().build(); // 200 OK
    }

    @PostMapping("/reissue")
    public ResponseEntity<?> reissue(@CookieValue(value = "refresh_handle", required = false) String handle) {
        if (handle == null || handle.isBlank()) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body("refresh_handle 쿠키가 존재하지 않습니다.");
        }

        // Redis에서 refreshToken 조회
        String redisKey = "handle:" + handle;
        String refreshToken = redisTemplate.opsForValue().get(redisKey);

        if (refreshToken == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body("유효하지 않은 리프레시 핸들입니다.");
        }

        // Refresh Token 유효성 검증
        if (!jwtProvider.validateToken(refreshToken)) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body("만료되거나 유효하지 않은 Refresh Token입니다.");
        }

        // 토큰에서 userId 추출
        Long userId = jwtProvider.getUserIdFromToken(refreshToken);
        User user = userDetailsService.loadUserEntityById(userId);

        // 토큰 로테이션: 새로운 토큰 발급 + 이전 토큰 무효화
        RefreshTokenResponse tokenResponse = authService.rotateRefreshToken(user, handle);

        // 새로운 handle을 HttpOnly 쿠키에 설정
        // ⚠️ Refresh Token은 절대 JSON 바디로 노출하지 않음 (쿠키에만 저장)
        ResponseCookie newCookie = ResponseCookie.from("refresh_handle", tokenResponse.getHandle())
                .httpOnly(true)              // JavaScript 접근 불가 (XSS 방지)
                .secure(true)                // HTTPS만 전송
                .path("/auth/reissue")       // 특정 경로에만 전송
                .maxAge(Duration.ofMillis(tokenResponse.getExpirationMillis()))
                .sameSite("Strict")          // CSRF 방지
                .build();

        // 응답: Access Token만 바디에 포함 (Refresh Token은 쿠키에만 저장)
        Map<String, String> response = new HashMap<>();
        response.put("accessToken", tokenResponse.getAccessToken());

        return ResponseEntity.ok()
                .header(HttpHeaders.SET_COOKIE, newCookie.toString())
                .body(response);
    }

}

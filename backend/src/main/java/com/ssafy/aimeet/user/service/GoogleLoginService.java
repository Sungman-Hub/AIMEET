package com.ssafy.aimeet.user.service;

import com.google.api.client.googleapis.auth.oauth2.GoogleIdToken;
import com.google.api.client.googleapis.auth.oauth2.GoogleIdTokenVerifier;
import com.google.api.client.googleapis.javanet.GoogleNetHttpTransport;
import com.google.api.client.json.jackson2.JacksonFactory;
import com.ssafy.aimeet.common.security.JwtProvider;
import com.ssafy.aimeet.user.domain.User;
import com.ssafy.aimeet.user.dto.GoogleLoginRequest;
import com.ssafy.aimeet.user.dto.LoginResponse;
import com.ssafy.aimeet.user.dto.UserDto;
import org.springframework.data.redis.core.RedisTemplate;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Service;
import lombok.RequiredArgsConstructor;

import java.time.Duration;
import java.util.Collections;
import java.util.Optional;

@Service
@RequiredArgsConstructor
public class GoogleLoginService {
    private final UserService userService;
    private final JwtProvider jwtProvider; // JWT 토큰 생성기
    private final RedisTemplate<String, String> redisTemplate;
//    private static final String CLIENT_ID = "801502737323-rqhio3oe13q7qdcgbdqtatc59b10chp1.apps.googleusercontent.com"; // OAuth 클라이언트 ID
    // 프론트 엔드에서도 동일한 CLIENT_ID로 사용해야함!!!
     private static final String CLIENT_ID = "407408718192.apps.googleusercontent.com";  // Google OAuth Playground용

    public ResponseEntity<?> login(GoogleLoginRequest request) {
        try {
            // 1. Google에서 제공하는 객체 생성
            GoogleIdTokenVerifier verifier = new GoogleIdTokenVerifier.Builder(
                    GoogleNetHttpTransport.newTrustedTransport(),   // HTTPS 요청 지원
                    JacksonFactory.getDefaultInstance()             // JSON 처리
            )
            .setAudience(Collections.singletonList(CLIENT_ID))
            .build();

            // 2. ID 토큰 검증 및 파싱
            GoogleIdToken idToken = verifier.verify(request.getIdToken());
//            System.out.println("받은 idToken = " + request.getIdToken());

            if (idToken == null) {
                // 401 Unauthorized
                return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                        .body("유효하지 않은 토큰입니다.");
            }

            GoogleIdToken.Payload payload = idToken.getPayload();

            // 3. 사용자 정보 추출
            String email = payload.getEmail();
            String providerId = payload.getSubject(); // 고유 식별자
//                String name = (String) payload.get("name");
//                String pictureUrl = (String) payload.get("picture");
//                boolean emailVerified = Boolean.TRUE.equals(payload.getEmailVerified());

            Optional<User> optionalUser = userService.findUserByProviderId(providerId);

            if (optionalUser.isEmpty()) { // 회원가입이 되어 있지 않은 경우
                LoginResponse response = LoginResponse.builder()
                        .accessToken(null)
                        .refreshToken(null)
                        .user(null)
                        .needRegister(true)
                        .providerId(providerId)
                        .email(email)
                        .build();

                return ResponseEntity.ok(response);
            }

            // 4. 사용자 DB 조회 or 생성 로직 (UserService에서)
            User user = optionalUser.get();
            String accessToken = jwtProvider.generateAccessToken(user);
            String refreshToken = jwtProvider.generateRefreshToken(user);

            // Redis에 refreshToken 저장
            String redisKey = "RT:" + user.getUserId();
            long refreshTokenExpiration = jwtProvider.getRefreshTokenExpirationSeconds();
            redisTemplate.opsForValue().set(redisKey, refreshToken, Duration.ofSeconds(refreshTokenExpiration));

            LoginResponse response = LoginResponse.builder()
                    .accessToken(accessToken)
                    .refreshToken(refreshToken)
                    .user(UserDto.from(user))
                    .needRegister(false)
                    .providerId(null) // 이미 가입된 사용자는 providerId를 다시 줄 필요 없음
                    .email(null)
                    .build();

            return ResponseEntity.ok(response);

        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body("Google 인증 실패: " + e.getMessage());
        }
    }
}

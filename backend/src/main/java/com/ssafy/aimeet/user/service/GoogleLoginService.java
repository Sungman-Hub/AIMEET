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
import org.springframework.stereotype.Service;
import lombok.RequiredArgsConstructor;

import java.util.Collections;
import java.util.Optional;

@Service
@RequiredArgsConstructor
public class GoogleLoginService {
    private final UserService userService;
    private final JwtProvider jwtProvider; // JWT 토큰 생성기
//    private static final String CLIENT_ID = "801502737323-rqhio3oe13q7qdcgbdqtatc59b10chp1.apps.googleusercontent.com"; // OAuth 클라이언트 ID
    private static final String CLIENT_ID = "407408718192.apps.googleusercontent.com";  // Google OAuth Playground용

    public LoginResponse login(GoogleLoginRequest request) {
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
            System.out.println("💬 받은 idToken = " + request.getIdToken());

            if (idToken != null) {
                GoogleIdToken.Payload payload = idToken.getPayload();

                // 3. 사용자 정보 추출
                String email = payload.getEmail();
                String providerId = payload.getSubject(); // 고유 식별자
//                String name = (String) payload.get("name");
//                String pictureUrl = (String) payload.get("picture");
//                boolean emailVerified = Boolean.TRUE.equals(payload.getEmailVerified());

                Optional<User> optionalUser = userService.findUserByProviderId(providerId);

                if (optionalUser.isEmpty()) {
                    // 아직 가입하지 않은 사용자 (지금은 회원가입 미처리니까 예외로 던짐) <- 회원가입 처리 해주어야함...
                    throw new IllegalArgumentException("가입되지 않은 사용자입니다.");
                }

                // 4. 사용자 DB 조회 or 생성 로직 (UserService에서)
                User user = optionalUser.get();
                String accessToken = jwtProvider.generateAccessToken(user);
                String refreshToken = jwtProvider.generateRefreshToken(user);

                return LoginResponse.builder()
                        .accessToken(accessToken)
                        .refreshToken(refreshToken)
                        .user(UserDto.from(user))
                        .build();
            } else {
                throw new RuntimeException("Invalid ID token");
            }

        } catch (Exception e) {
            throw new RuntimeException("Google 인증 실패: " + e.getMessage());
        }
    }
}

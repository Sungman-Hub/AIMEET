package com.ssafy.aimeet.user.service;

import com.ssafy.aimeet.common.security.JwtProvider;
import lombok.RequiredArgsConstructor;
import org.springframework.data.redis.core.RedisTemplate;
import org.springframework.stereotype.Service;

import java.time.Duration;

@Service
@RequiredArgsConstructor
public class AuthService {

    private final RedisTemplate<String, String> redisTemplate;
    private final JwtProvider jwtProvider; // JWT 유효성 검사, 만료시간 추출

    public void logout(String accessToken) {
        if (!jwtProvider.validateToken(accessToken)) {
            throw new IllegalArgumentException("유효하지 않은 토큰입니다.");
        }

        long expiration = jwtProvider.getExpiration(accessToken);
        String key = "logout:" + accessToken;

        redisTemplate.opsForValue().set(key, "logout", Duration.ofMillis(expiration));
    }

}

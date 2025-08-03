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

    public boolean logout(String accessToken) {
        if (!jwtProvider.validateToken(accessToken)) {
            return false;
        }

        // userId 추출
        Long userId = jwtProvider.getUserIdFromToken(accessToken);

        // Redis에서 refreshToken 삭제
        String redisKey = "RT:" + userId;
        redisTemplate.delete(redisKey);

        long expiration = jwtProvider.getExpiration(accessToken);
        String key = "logout:" + accessToken;
        redisTemplate.opsForValue().set(key, "logout", Duration.ofMillis(expiration));
        return true;
    }

}

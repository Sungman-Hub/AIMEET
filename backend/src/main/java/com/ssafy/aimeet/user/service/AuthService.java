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

    public boolean logout(String accessToken, String handle) {
        if (!jwtProvider.validateToken(accessToken)) {
            return false;
        }

        // Redis에서 handle → refreshToken 제거
        if (handle != null && !handle.isBlank()) {
            String redisKey = "handle:" + handle;
            redisTemplate.delete(redisKey);
        }

        // accessToken 만료 시간만큼 블랙리스트 등록
        long expiration = jwtProvider.getExpiration(accessToken);
        String key = "logout:" + accessToken;
        redisTemplate.opsForValue().set(key, "logout", Duration.ofMillis(expiration));

        return true;
    }

}

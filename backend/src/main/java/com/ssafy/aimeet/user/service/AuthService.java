package com.ssafy.aimeet.user.service;

import com.ssafy.aimeet.common.security.JwtProvider;
import com.ssafy.aimeet.user.domain.User;
import com.ssafy.aimeet.user.dto.RefreshTokenResponse;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.redis.core.RedisTemplate;
import org.springframework.stereotype.Service;

import java.time.Duration;

@Slf4j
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
            log.info("Deleted refresh token handle: {}", handle);
        }

        return true;
    }

    /**
     * 토큰 로테이션: 새로운 Refresh Token 발급 및 이전 토큰 무효화
     *
     * ⚠️ Refresh Token은 HttpOnly Cookie에만 저장되고 JSON 바디로 절대 노출되지 않음
     *
     * @param user 사용자 정보
     * @param oldHandle 이전 refresh_handle
     * @return 새로운 Access Token, Handle, 만료 시간 (Refresh Token은 포함 안 함)
     */
    public RefreshTokenResponse rotateRefreshToken(User user, String oldHandle) {
        // 1. 이전 Refresh Token 무효화 (Redis에서 즉시 삭제)
        if (oldHandle != null && !oldHandle.isBlank()) {
            String oldRedisKey = "handle:" + oldHandle;
            redisTemplate.delete(oldRedisKey);
            log.info("Invalidated old refresh token handle: {}", oldHandle);
        }

        // 2. 새로운 토큰 발급
        String newAccessToken = jwtProvider.generateAccessToken(user);
        String newRefreshToken = jwtProvider.generateRefreshToken(user);
        String newHandle = java.util.UUID.randomUUID().toString();

        // 3. 새 Refresh Token을 Redis에 저장 (서버 측)
        String newRedisKey = "handle:" + newHandle;
        long expirationMillis = jwtProvider.getRefreshTokenExpirationMillis();
        redisTemplate.opsForValue().set(newRedisKey, newRefreshToken, Duration.ofMillis(expirationMillis));
        log.info("Generated new refresh token handle: {}, stored in Redis", newHandle);

        // ⚠️ refreshToken은 바디에 담지 않음 (HttpOnly Cookie에만 저장)
        return RefreshTokenResponse.builder()
                .accessToken(newAccessToken)
                .handle(newHandle)
                .expirationMillis(expirationMillis)
                .build();
    }

}

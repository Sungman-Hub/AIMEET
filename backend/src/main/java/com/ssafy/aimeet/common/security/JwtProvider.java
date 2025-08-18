package com.ssafy.aimeet.common.security;

import com.ssafy.aimeet.user.domain.User;
import io.jsonwebtoken.*;
import io.jsonwebtoken.security.Keys;
import jakarta.annotation.PostConstruct;
import jakarta.servlet.http.HttpServletRequest;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.security.Key;
import java.util.Date;

@Slf4j
@Component
public class JwtProvider {

    @Value("${jwt.secret}") // application.properties에 설정된 시크릿 키 불러옴
    private String secret;

    private Key key;

    private final long ACCESS_TOKEN_EXPIRATION = 1000L * 60 * 60 * 9; // 9시간
    private final long REFRESH_TOKEN_EXPIRATION = 1000L * 60 * 60 * 24 * 7; // 7일

    @PostConstruct
    public void init() {
        this.key = Keys.hmacShaKeyFor(secret.getBytes());
        log.info("JWT Provider initialized with secret length: {}", secret.length());
    }

    // 액세스 토큰 생성
    public String generateAccessToken(User user) {
        String token = Jwts.builder()
                .setSubject(String.valueOf(user.getUserId())) // userId가 토큰 주제
                .claim("email", user.getEmail()) // 추가 정보
                .setIssuedAt(new Date()) // 발급 시간
                .setExpiration(new Date(System.currentTimeMillis() + ACCESS_TOKEN_EXPIRATION)) // 만료 시간
                .signWith(key, SignatureAlgorithm.HS256) // 암호화 방식
                .compact();
        log.info("Generated access token for user: {} (userId: {})", user.getEmail(), user.getUserId());
        return token;
    }

    // 리프레시 토큰 생성
    public String generateRefreshToken(User user) {
        String token = Jwts.builder()
                .setSubject(String.valueOf(user.getUserId()))
                .setIssuedAt(new Date())
                .setExpiration(new Date(System.currentTimeMillis() + REFRESH_TOKEN_EXPIRATION))
                .signWith(key, SignatureAlgorithm.HS256)
                .compact();
        log.info("Generated refresh token for user: {} (userId: {})", user.getEmail(), user.getUserId());
        return token;
    }

    // 팀원 초대 토큰 생성
    public String generateInviteToken(Long teamId) {
        long expirationTime = 60 * 60 * 1000; // 1시간 (ms 기준)

        return Jwts.builder()
                .setSubject("team-invite")
                .claim("teamId", teamId)
                .claim("type", "INVITE")
                .setIssuedAt(new Date())
                .setExpiration(new Date(System.currentTimeMillis() + expirationTime))
                .signWith(key, SignatureAlgorithm.HS256)
                .compact();
    }

    // 토큰에서 userId 꺼내기
    public Long getUserIdFromToken(String token) {
        try {
            Claims claims = parseClaims(token);
            Long userId = Long.parseLong(claims.getSubject());
            log.info("Extracted userId from token: {}", userId);
            return userId;
        } catch (Exception e) {
            log.error("Error extracting userId from token: {}", e.getMessage());
            throw e;
        }
    }

    // 토큰 유효성 검증
    public boolean validateToken(String token) {
        try {
            Jwts.parserBuilder().setSigningKey(key).build().parseClaimsJws(token);
            log.info("Token validation successful");
            return true;
        } catch (ExpiredJwtException e) {
            log.warn("Token is expired: {}", e.getMessage());
            return false;
        } catch (UnsupportedJwtException e) {
            log.warn("Unsupported JWT: {}", e.getMessage());
            return false;
        } catch (MalformedJwtException e) {
            log.warn("Malformed JWT: {}", e.getMessage());
            return false;
        } catch (SecurityException e) {
            log.warn("Invalid JWT signature: {}", e.getMessage());
            return false;
        } catch (IllegalArgumentException e) {
            log.warn("JWT claims string is empty: {}", e.getMessage());
            return false;
        } catch (JwtException e) {
            log.warn("JWT validation failed: {}", e.getMessage());
            return false;
        }
    }

    public TokenValidationResult validateTokenDetail(String token) {
        try {
            Jwts.parserBuilder().setSigningKey(key).build().parseClaimsJws(token);
            log.info("Token validation successful");
            return TokenValidationResult.VALID;
        } catch (ExpiredJwtException e) {
            log.warn("Token is expired: {}", e.getMessage());
            return TokenValidationResult.EXPIRED;
        } catch (UnsupportedJwtException e) {
            log.warn("Unsupported JWT: {}", e.getMessage());
            return TokenValidationResult.UNSUPPORTED;
        } catch (MalformedJwtException e) {
            log.warn("Malformed JWT: {}", e.getMessage());
            return TokenValidationResult.MALFORMED;
        } catch (SecurityException e) {
            log.warn("Invalid JWT signature: {}", e.getMessage());
            return TokenValidationResult.SIGNATURE_INVALID;
        } catch (IllegalArgumentException e) {
            log.warn("JWT claims string is empty: {}", e.getMessage());
            return TokenValidationResult.EMPTY;
        } catch (JwtException e) {
            log.warn("JWT validation failed: {}", e.getMessage());
            return TokenValidationResult.UNKNOWN_ERROR;
        }
    }

    // HTTP 요청에서 토큰 추출
    public String resolveToken(HttpServletRequest request) {
        String bearer = request.getHeader("Authorization");
        log.info("Authorization header: {}", bearer);
        
        if (bearer != null && bearer.startsWith("Bearer ")) {
            String token = bearer.substring(7); // "Bearer " 이후만 추출
            log.info("Extracted token from Authorization header");
            return token;
        }

        // WebSocket 핸드셰이크용 ?token=... 도 허용
        String qp = request.getParameter("token");
        if (qp != null && !qp.isBlank()) {
            log.info("Extracted token from query parameter");
            return qp;
        }

        log.warn("No valid token found in header or query param");
        return null;
    }

    // 내부 claims 파싱
    public Claims parseClaims(String token) {
        return Jwts.parserBuilder()
                .setSigningKey(key)
                .build()
                .parseClaimsJws(token)
                .getBody();
    }

    public long getExpiration(String token) {
        Date expiration = Jwts.parser()
                .setSigningKey(key)
                .parseClaimsJws(token)
                .getBody()
                .getExpiration();

        return expiration.getTime() - System.currentTimeMillis();
    }

    public long getRefreshTokenExpirationMillis() {
        return REFRESH_TOKEN_EXPIRATION;
    }
}

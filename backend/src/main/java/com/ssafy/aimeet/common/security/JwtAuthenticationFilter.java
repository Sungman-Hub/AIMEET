package com.ssafy.aimeet.common.security;

import com.ssafy.aimeet.user.domain.User;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.authentication.WebAuthenticationDetailsSource;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;

@Slf4j
@RequiredArgsConstructor
public class JwtAuthenticationFilter extends OncePerRequestFilter {

    private final JwtProvider jwtProvider;
    private final CustomUserDetailsService customUserDetailsService;

    @Override
    protected void doFilterInternal(HttpServletRequest request,
                                    HttpServletResponse response,
                                    FilterChain filterChain) throws ServletException, IOException {

        log.info("JWT Filter processing request: {} {}", request.getMethod(), request.getRequestURI());

        // 요청 헤더에서 JWT 추출
        String token = jwtProvider.resolveToken(request);
        log.info("Extracted token: {}", token != null ? "present" : "null");

        if (token != null) {
            TokenValidationResult result = jwtProvider.validateTokenDetail(token);

            switch (result) {
                case VALID:
                    break;

                case EXPIRED:
                    log.warn("Access token expired");
                    response.setStatus(HttpServletResponse.SC_UNAUTHORIZED);
                    response.setCharacterEncoding("UTF-8");
                    response.setContentType("application/json; charset=UTF-8");
                    response.getWriter().write("{\"message\": \"토큰이 만료되었습니다.\", \"code\": \"EXPIRED\"}");
                    return;

                default:
                    log.warn("Invalid token detected: {}", result.name());
                    response.setStatus(HttpServletResponse.SC_UNAUTHORIZED);
                    response.setCharacterEncoding("UTF-8");
                    response.setContentType("application/json; charset=UTF-8");
                    response.getWriter().write("{\"message\": \"잘못된 토큰입니다.\", \"code\": \"" + result.name() + "\"}");
                    return;
            }

            log.info("Token is valid, extracting user information");

            try {
                // 토큰에서 userId 꺼내기
                Long userId = jwtProvider.getUserIdFromToken(token);
                log.info("Extracted userId: {}", userId);

                // UserDetails 로드
                User user = customUserDetailsService.loadUserEntityById(userId);
                log.info("Loaded user: {} (enabled: {})", user.getEmail(), user.isEnabled());

                // 인증 객체 생성
                UsernamePasswordAuthenticationToken authentication =
                        new UsernamePasswordAuthenticationToken(user, null, user.getAuthorities());
                authentication.setDetails(new WebAuthenticationDetailsSource().buildDetails(request));

                // SecurityContext에 저장 (이후 @AuthenticationPrincipal로 꺼낼 수 있음!)
                SecurityContextHolder.getContext().setAuthentication(authentication);
                log.info("Authentication set in SecurityContext for user: {}", user.getEmail());
            } catch (Exception e) {
                log.error("Error during authentication: {}", e.getMessage(), e);
                response.setStatus(HttpServletResponse.SC_INTERNAL_SERVER_ERROR);
                response.setCharacterEncoding("UTF-8");
                response.setContentType("application/json; charset=UTF-8");
                response.getWriter().write("{\"message\": \"인증 중 오류가 발생했습니다.\"}");
                return;
            }
        } else {
            log.warn("⚠️ Token is null");
        }

        // 다음 필터로 넘기기
        filterChain.doFilter(request, response);
    }
}

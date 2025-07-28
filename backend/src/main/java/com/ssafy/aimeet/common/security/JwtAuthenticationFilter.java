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
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.security.web.authentication.WebAuthenticationDetailsSource;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.util.Arrays;
import java.util.List;

@Slf4j
@RequiredArgsConstructor
public class JwtAuthenticationFilter extends OncePerRequestFilter {

    private final JwtProvider jwtProvider;
    private final CustomUserDetailsService customUserDetailsService;

    // 인증이 필요하지 않은 엔드포인트들
    private static final List<String> PERMIT_ALL_PATTERNS = Arrays.asList(
            "/auth/",
            "/users/check-nickname",
            "/swagger-ui/",
            "/swagger-ui.html",
            "/swagger-resources/",
            "/v3/api-docs/",
            "/webjars/"
    );

    @Override
    protected void doFilterInternal(HttpServletRequest request,
                                    HttpServletResponse response,
                                    FilterChain filterChain) throws ServletException, IOException {

        String requestURI = request.getRequestURI();
        String method = request.getMethod();
        log.info("JWT Filter - Request URI: {}, Method: {}", requestURI, method);

        // 인증이 필요하지 않은 엔드포인트인지 확인
        if (isPermitAllEndpoint(requestURI)) {
            log.info("JWT Filter - Skipping JWT processing for permit-all endpoint: {}", requestURI);
            filterChain.doFilter(request, response);
            return;
        }

        // GET /teams 요청은 인증이 필요하지 않음
        if ("GET".equals(method) && (requestURI.equals("/teams") || requestURI.startsWith("/teams/"))) {
            log.info("JWT Filter - Skipping JWT processing for GET teams request: {}", requestURI);
            filterChain.doFilter(request, response);
            return;
        }

        // POST/PATCH/DELETE /teams 요청인지 확인
        boolean isAuthenticatedTeamsRequest = ("/teams".equals(requestURI) && "POST".equals(method)) || 
            (requestURI.startsWith("/teams/") && ("PATCH".equals(method) || "DELETE".equals(method)));
        
        // POST/PATCH/DELETE /team-members 요청인지 확인
        boolean isAuthenticatedTeamMembersRequest = ("/team-members".equals(requestURI) && "POST".equals(method)) || 
            (requestURI.startsWith("/team-members/") && ("PATCH".equals(method) || "DELETE".equals(method))) ||
            (requestURI.matches("/team-members/\\d+/member-requests") && "GET".equals(method));
        
        // 인증이 필요한 요청인지 확인
        boolean isAuthenticatedRequest = isAuthenticatedTeamsRequest || isAuthenticatedTeamMembersRequest;
        
        if (isAuthenticatedRequest) {
            log.info("JWT Filter - Processing JWT for authenticated request: {} {}", method, requestURI);
        }

        // 요청 헤더에서 JWT 추출
        String token = jwtProvider.resolveToken(request);
        log.info("JWT Filter - Token extracted: {}", token != null ? "present" : "null");

        // 인증이 필요한 요청인 경우 토큰 검증 강화
        if (isAuthenticatedRequest && token == null) {
            log.error("JWT Filter - No token provided for authenticated request: {} {}", method, requestURI);
            response.setStatus(HttpServletResponse.SC_UNAUTHORIZED);
            response.setContentType("application/json");
            response.getWriter().write("{\"error\": \"Authentication required\", \"message\": \"JWT token is required\"}");
            return;
        }

        // 토큰이 있는 경우에만 처리
        if (token != null) {
            log.info("JWT Filter - Processing token for URI: {}", requestURI);
            
            // 토큰 유효성 검증
            if (jwtProvider.validateToken(token)) {
                log.info("JWT Filter - Token is valid");

                try {
                    // 토큰에서 userId 꺼내기
                    Long userId = jwtProvider.getUserIdFromToken(token);
                    log.info("JWT Filter - Extracted userId: {}", userId);

                    // UserDetails 로드
                    User user = customUserDetailsService.loadUserEntityById(userId);
                    log.info("JWT Filter - User loaded: {} (email: {})", user.getNickname(), user.getEmail());

                    // 인증 객체 생성
                    UsernamePasswordAuthenticationToken authentication =
                            new UsernamePasswordAuthenticationToken(user, null, user.getAuthorities());
                    authentication.setDetails(new WebAuthenticationDetailsSource().buildDetails(request));

                    // SecurityContext에 저장 (이후 @AuthenticationPrincipal로 꺼낼 수 있음!)
                    SecurityContextHolder.getContext().setAuthentication(authentication);
                    log.info("JWT Filter - Authentication set in SecurityContext for user: {}", user.getEmail());

                } catch (UsernameNotFoundException e) {
                    log.error("JWT Filter - User not found: {}", e.getMessage());
                    if (isAuthenticatedRequest) {
                        response.setStatus(HttpServletResponse.SC_UNAUTHORIZED);
                        response.setContentType("application/json");
                        response.getWriter().write("{\"error\": \"User not found\", \"message\": \"User does not exist\"}");
                        return;
                    }
                } catch (Exception e) {
                    log.error("JWT Filter - Error during authentication: {}", e.getMessage(), e);
                    if (isAuthenticatedRequest) {
                        response.setStatus(HttpServletResponse.SC_UNAUTHORIZED);
                        response.setContentType("application/json");
                        response.getWriter().write("{\"error\": \"Authentication failed\", \"message\": \"Invalid token or user\"}");
                        return;
                    }
                }
            } else {
                log.warn("JWT Filter - Token validation failed for URI: {}", requestURI);
                if (isAuthenticatedRequest) {
                    response.setStatus(HttpServletResponse.SC_UNAUTHORIZED);
                    response.setContentType("application/json");
                    response.getWriter().write("{\"error\": \"Invalid token\", \"message\": \"Token is expired or invalid\"}");
                    return;
                }
            }
        } else {
            log.warn("JWT Filter - No token provided for URI: {}", requestURI);
        }

        // 다음 필터로 넘기기
        filterChain.doFilter(request, response);
    }

    // 인증이 필요하지 않은 엔드포인트인지 확인하는 메서드
    private boolean isPermitAllEndpoint(String requestURI) {
        return PERMIT_ALL_PATTERNS.stream()
                .anyMatch(pattern -> requestURI.startsWith(pattern));
    }
}

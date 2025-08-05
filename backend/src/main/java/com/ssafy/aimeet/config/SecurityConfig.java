package com.ssafy.aimeet.config;

import com.ssafy.aimeet.common.security.CustomUserDetailsService;
import com.ssafy.aimeet.common.security.JwtAuthenticationFilter;
import com.ssafy.aimeet.common.security.JwtProvider;
import lombok.RequiredArgsConstructor;
import org.springframework.context.annotation.Configuration;
import org.springframework.data.redis.core.RedisTemplate;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.config.annotation.authentication.configuration.AuthenticationConfiguration;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.context.annotation.Bean;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import java.util.Arrays;

@Configuration
@EnableWebSecurity
@RequiredArgsConstructor
public class SecurityConfig {

    private final JwtProvider jwtProvider;
    private final CustomUserDetailsService customUserDetailsService;
    private final RedisTemplate<String, String> redisTemplate;

    // JWT 인증 필터 Bean
    @Bean
    public JwtAuthenticationFilter jwtAuthenticationFilter() {
        return new JwtAuthenticationFilter(jwtProvider, customUserDetailsService, redisTemplate);
    }

    // Spring Security의 핵심 Filter Chain 설정
    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {
        return http
                .csrf(csrf -> csrf.disable()) // CSRF 비활성화 (JWT는 무상태이므로)
                .cors(cors -> cors.configurationSource(corsConfigurationSource())) // CORS 설정 추가
                .sessionManagement(session -> session
                        .sessionCreationPolicy(SessionCreationPolicy.STATELESS)) // 세션 사용 안 함 (JWT만 사용)
                .authorizeHttpRequests(auth -> auth
                        .requestMatchers(
                                "/auth/**", 
                                "/users/check-nickname",
                                "/uploads/**", 
                                "/swagger-ui/**", 
                                "/swagger-ui.html",
                                "/v3/api-docs/**", 
                                "/v3/api-docs",
                                "/swagger-resources/**",
                                "/webjars/**",
                                "/teams", // GET /teams (list)
                                "/teams/search", // GET /teams/search
                                "/teams/{teamId}", // GET /teams/{teamId} (detail)
                                // "/teams/{teamId}/meetings", // GET /teams/{teamId}/meetings (팀 미팅 목록 조회) - 인증 필요로 변경
                                "/team-members/{teamId}", // GET /team-members/{teamId} (멤버 목록 조회)
                                "/groupcall"
                        ).permitAll() // 조회 API만 인증 없이 접근 허용
                        .anyRequest().authenticated() //.permitAll() // 임시로 모든 요청 허용
                )
                .addFilterBefore(jwtAuthenticationFilter(), UsernamePasswordAuthenticationFilter.class) // JWT 필터 등록
                .build();
    }

    // CORS 설정
    @Bean
    public CorsConfigurationSource corsConfigurationSource() {
        CorsConfiguration configuration = new CorsConfiguration();
        configuration.setAllowedOriginPatterns(Arrays.asList("*")); // 모든 origin 허용
        configuration.setAllowedMethods(Arrays.asList("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"));
        configuration.setAllowedHeaders(Arrays.asList("*"));
        configuration.setAllowCredentials(true);
        
        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/**", configuration);
        return source;
    }

    // AuthenticationManager Bean 등록 (로그인 시 필요할 수 있음)
    @Bean
    public AuthenticationManager authenticationManager(AuthenticationConfiguration config) throws Exception {
        return config.getAuthenticationManager();
    }
}
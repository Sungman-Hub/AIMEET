package com.ssafy.aimeet.config;
import com.ssafy.aimeet.common.security.CustomUserDetailsService;
import com.ssafy.aimeet.common.security.JwtAuthenticationFilter;
import com.ssafy.aimeet.common.security.JwtProvider;
import lombok.RequiredArgsConstructor;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.config.annotation.authentication.configuration.AuthenticationConfiguration;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.context.annotation.Bean;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
@Configuration
@EnableWebSecurity
@RequiredArgsConstructor
public class SecurityConfig {
    private final JwtProvider jwtProvider;
    private final CustomUserDetailsService customUserDetailsService;
    // JWT 인증 필터 Bean
    @Bean
    public JwtAuthenticationFilter jwtAuthenticationFilter() {
        return new JwtAuthenticationFilter(jwtProvider, customUserDetailsService);
    }
    // Spring Security의 핵심 Filter Chain 설정
    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {
        return http
                .csrf(csrf -> csrf.disable()) // CSRF 비활성화 (JWT는 무상태이므로)
                .sessionManagement(session -> session
                        .sessionCreationPolicy(SessionCreationPolicy.STATELESS)) // 세션 사용 안 함 (JWT만 사용)
                .authorizeHttpRequests(auth -> auth
                        .requestMatchers("/auth/**", "/users/check-nickname", "/users/*", "/swagger-ui/**", "/v3/api-docs/**").permitAll() // 인증 없이 접근 허용
                        .requestMatchers("GET", "/teams", "/teams/*").permitAll() // GET 요청은 인증 없이 접근 허용 (팀 목록, 팀 상세 조회)
                        .requestMatchers("POST", "/teams").hasRole("USER") // POST 요청은 USER 권한 필요 (팀 생성)
                        .requestMatchers("PATCH", "/teams/*").hasRole("USER") // PATCH 요청은 USER 권한 필요 (팀 수정)
                        .requestMatchers("DELETE", "/teams/*").hasRole("USER") // DELETE 요청은 USER 권한 필요 (팀 삭제)
                        .requestMatchers("POST", "/team-members").hasRole("USER") // POST 요청은 USER 권한 필요 (팀 가입 요청)
                        .requestMatchers("PATCH", "/team-members/*").hasRole("USER") // PATCH 요청은 USER 권한 필요 (팀 가입 요청 처리)
                        .requestMatchers("DELETE", "/team-members/*").hasRole("USER") // DELETE 요청은 USER 권한 필요 (팀 가입 요청 삭제)
                        .requestMatchers("GET", "/team-members/*/member-requests").hasRole("USER") // GET 요청은 USER 권한 필요 (팀 가입 요청 목록 조회)
                        .anyRequest().authenticated() // 나머지는 인증 필요
                )
                .addFilterBefore(jwtAuthenticationFilter(), UsernamePasswordAuthenticationFilter.class) // JWT 필터 등록
                .build();
    }
    // AuthenticationManager Bean 등록 (로그인 시 필요할 수 있음)
    @Bean
    public AuthenticationManager authenticationManager(AuthenticationConfiguration config) throws Exception {
        return config.getAuthenticationManager();
    }
    // 테스트 시 모든 요청을 허용하고 아무 인증도 하지 않는 코드...
//    @Bean
//    public SecurityFilterChain filterChain(HttpSecurity http) throws Exception {
//        return http
//                .csrf(csrf -> csrf.disable())
//                .authorizeHttpRequests(auth -> auth
//                        .anyRequest().permitAll()
//                )
//                .build();
//    }
}
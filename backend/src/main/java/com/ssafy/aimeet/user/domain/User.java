package com.ssafy.aimeet.user.domain;

import com.ssafy.aimeet.common.enums.Gender;
<<<<<<< HEAD
import com.ssafy.aimeet.team.domain.TeamMember;
=======
>>>>>>> feature/file-fixed
import jakarta.persistence.*;
import lombok.*;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.authority.SimpleGrantedAuthority;

import java.time.Instant;
import java.time.LocalDate;
<<<<<<< HEAD
import java.util.ArrayList;
=======
>>>>>>> feature/file-fixed
import java.util.Collection;
import java.util.List;

@Entity
@Table(name = "users")
@Getter @Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class User implements UserDetails {

    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long userId;

    @Column(nullable = false)
    private String providerId;

    @Column(nullable = false, unique = true)
    private String email;

    @Column(nullable = false, length = 50)
    private String nickname;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private Gender gender;

    @Column
    private LocalDate birth;

    @Column
    private String profileImage;

    @Column(nullable = false)
    @Builder.Default
    private boolean isDel = false;

    @Column(name = "created_at", updatable = false)
    private Instant createdAt;

    @Column(name = "updated_at")
    private Instant updatedAt;

<<<<<<< HEAD
    @OneToMany(mappedBy = "user", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<TeamMember> teamMemberships = new ArrayList<>(); // 내가 속한 팀 정보 리스트

=======
>>>>>>> feature/file-fixed
    // 사용자 권한 반환 (기본적으로 ROLE_USER 부여)
    @Override
    public Collection<? extends GrantedAuthority> getAuthorities() {
        return List.of(new SimpleGrantedAuthority("ROLE_USER"));
    }

    // 로그인 식별자(email)
    @Override
    public String getUsername() {
        return this.email;
    }

    // 패스워드 반환 (우리는 소셜 로그인/JWT 기반이라 null)
    @Override
    public String getPassword() {
        return null;
    }

    // 계정 상태 관련 - true면 사용 가능
    @Override public boolean isAccountNonExpired()     { return true; }
    @Override public boolean isAccountNonLocked()      { return true; }
    @Override public boolean isCredentialsNonExpired() { return true; }
    @Override public boolean isEnabled()               { return !isDel; }

    @PrePersist
    public void onCreate() {
        this.createdAt = Instant.now();
        this.updatedAt = Instant.now();
    }

    @PreUpdate
    public void onUpdate() {
        this.updatedAt = Instant.now();
    }
}
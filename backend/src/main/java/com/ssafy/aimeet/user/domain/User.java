package com.ssafy.aimeet.user.domain;

import com.ssafy.aimeet.common.enums.Gender;
import jakarta.persistence.*;
import lombok.*;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.annotation.LastModifiedDate;
import org.springframework.data.jpa.domain.support.AuditingEntityListener;

import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "users")
@Getter
@Builder
@AllArgsConstructor
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@EntityListeners(AuditingEntityListener.class)
public class User {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "user_id")
    private Long userId;

    @Column(name = "provider_id", length = 100, nullable = false)
    private String providerId;

    @Column(name = "email", length = 255, nullable = false, unique = true)
    private String email;

    @Column(name = "nickname", length = 50, nullable = false)
    private String nickname;

    @Enumerated(EnumType.STRING)
    @Column(name = "gender")
    private Gender gender;

    @Column(name = "birth")
    private LocalDate birth;

    @Column(name = "profile_image", length = 500)
    private String profileImage;

    @Column(name = "is_del", nullable = false)
    @Builder.Default
    private Boolean isDel = false;

    @CreatedDate
    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @LastModifiedDate
    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;

    // 비즈니스 메서드
    public void updateProfile(String nickname, Gender gender, LocalDate birth, String profileImage) {
        this.nickname = nickname;
        this.gender = gender;
        this.birth = birth;
        this.profileImage = profileImage;
    }

    public void deleteUser() {
        this.isDel = true;
    }

    public void restoreUser() {
        this.isDel = false;
    }
} 
package com.ssafy.aimeet.user.repository;

import com.ssafy.aimeet.user.domain.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface UserRepository extends JpaRepository<User, Long> {

    /**
     * Provider ID로 사용자 조회 (OAuth2 로그인용)
     */
    Optional<User> findByProviderId(String providerId);

    /**
     * 이메일로 사용자 조회
     */
    Optional<User> findByEmail(String email);

    /**
     * 닉네임으로 사용자 조회 (중복 체크용)
     */
    Optional<User> findByNickname(String nickname);

    /**
     * 삭제되지 않은 사용자만 조회 (Provider ID)
     */
    @Query("SELECT u FROM User u WHERE u.providerId = :providerId AND u.isDel = false")
    Optional<User> findActiveByProviderId(@Param("providerId") String providerId);

    /**
     * 삭제되지 않은 사용자만 조회 (Email)
     */
    @Query("SELECT u FROM User u WHERE u.email = :email AND u.isDel = false")
    Optional<User> findActiveByEmail(@Param("email") String email);

    /**
     * 닉네임 중복 체크 (삭제되지 않은 사용자 중에서)
     */
    @Query("SELECT COUNT(u) > 0 FROM User u WHERE u.nickname = :nickname AND u.isDel = false")
    boolean existsByNicknameAndIsDelFalse(@Param("nickname") String nickname);

    /**
     * 특정 사용자 ID 제외하고 닉네임 중복 체크 (프로필 수정 시)
     */
    @Query("SELECT COUNT(u) > 0 FROM User u WHERE u.nickname = :nickname AND u.userId != :userId AND u.isDel = false")
    boolean existsByNicknameAndUserIdNotAndIsDelFalse(@Param("nickname") String nickname, @Param("userId") Long userId);
} 
<<<<<<< HEAD
package com.ssafy.aimeet.team.repository;

import com.ssafy.aimeet.common.enums.TeamCategory;
import com.ssafy.aimeet.team.domain.Team;
import com.ssafy.aimeet.user.domain.User;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface TeamRepository extends JpaRepository<Team, Long> {

    /**
     * 팀장으로 팀 목록 조회
     */
    List<Team> findByLeader(User leader);

    /**
     * 카테고리별 팀 목록 조회
     */
    Page<Team> findByCategory(TeamCategory category, Pageable pageable);

    /**
     * 팀 이름으로 검색 (LIKE 검색)
     */
    @Query("SELECT t FROM Team t WHERE t.name LIKE %:keyword%")
    Page<Team> findByNameContaining(@Param("keyword") String keyword, Pageable pageable);

    /**
     * 팀 설명으로 검색 (LIKE 검색)
     */
    @Query("SELECT t FROM Team t WHERE t.description LIKE %:keyword%")
    Page<Team> findByDescriptionContaining(@Param("keyword") String keyword, Pageable pageable);

    /**
     * 팀 이름 또는 설명으로 검색
     */
    @Query("SELECT t FROM Team t WHERE t.name LIKE %:keyword% OR t.description LIKE %:keyword%")
    Page<Team> findByNameOrDescriptionContaining(@Param("keyword") String keyword, Pageable pageable);

    /**
     * 카테고리와 키워드로 검색 (팀 이름 기준)
     */
    @Query("SELECT t FROM Team t WHERE t.category = :category AND t.name LIKE %:keyword%")
    Page<Team> findByCategoryAndNameContaining(@Param("category") TeamCategory category, 
                                             @Param("keyword") String keyword, 
                                             Pageable pageable);

    /**
     * 카테고리와 키워드로 검색 (팀 설명 기준)
     */
    @Query("SELECT t FROM Team t WHERE t.category = :category AND t.description LIKE %:keyword%")
    Page<Team> findByCategoryAndDescriptionContaining(@Param("category") TeamCategory category, 
                                                    @Param("keyword") String keyword, 
                                                    Pageable pageable);

    /**
     * 카테고리와 키워드로 검색 (팀 이름 또는 설명)
     */
    @Query("SELECT t FROM Team t WHERE t.category = :category AND (t.name LIKE %:keyword% OR t.description LIKE %:keyword%)")
    Page<Team> findByCategoryAndNameOrDescriptionContaining(@Param("category") TeamCategory category, 
                                                          @Param("keyword") String keyword, 
                                                          Pageable pageable);

    /**
     * 잠금되지 않은 팀만 조회
     */
    @Query("SELECT t FROM Team t WHERE t.locked = false AND t.adminLocked = false")
    Page<Team> findUnlockedTeams(Pageable pageable);

    /**
     * 팀 이름 중복 체크
     */
    boolean existsByName(String name);

    /**
     * 특정 팀 제외하고 팀 이름 중복 체크 (팀 정보 수정 시)
     */
    boolean existsByNameAndTeamIdNot(String name, Long teamId);

    @Query("SELECT t FROM Team t JOIN FETCH t.leader WHERE t.teamId = :teamId")
    java.util.Optional<Team> findByIdWithLeader(@Param("teamId") Long teamId);
=======
package com.ssafy.aimeet.team.repository;

import com.ssafy.aimeet.team.domain.Team;
import com.ssafy.aimeet.user.domain.User;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface TeamRepository extends JpaRepository<Team, Long> {

    /**
     * 팀장으로 팀 목록 조회
     */
    List<Team> findByLeader(User leader);

    /**
     * 카테고리별 팀 목록 조회
     */
    Page<Team> findByCategory(String category, Pageable pageable);

    /**
     * 팀 이름으로 검색 (LIKE 검색)
     */
    @Query("SELECT t FROM Team t WHERE t.name LIKE %:keyword%")
    Page<Team> findByNameContaining(@Param("keyword") String keyword, Pageable pageable);

    /**
     * 팀 설명으로 검색 (LIKE 검색)
     */
    @Query("SELECT t FROM Team t WHERE t.description LIKE %:keyword%")
    Page<Team> findByDescriptionContaining(@Param("keyword") String keyword, Pageable pageable);

    /**
     * 팀 이름 또는 설명으로 검색
     */
    @Query("SELECT t FROM Team t WHERE t.name LIKE %:keyword% OR t.description LIKE %:keyword%")
    Page<Team> findByNameOrDescriptionContaining(@Param("keyword") String keyword, Pageable pageable);

    /**
     * 카테고리와 키워드로 검색 (팀 이름 기준)
     */
    @Query("SELECT t FROM Team t WHERE t.category = :category AND t.name LIKE %:keyword%")
    Page<Team> findByCategoryAndNameContaining(@Param("category") String category, 
                                             @Param("keyword") String keyword, 
                                             Pageable pageable);

    /**
     * 카테고리와 키워드로 검색 (팀 설명 기준)
     */
    @Query("SELECT t FROM Team t WHERE t.category = :category AND t.description LIKE %:keyword%")
    Page<Team> findByCategoryAndDescriptionContaining(@Param("category") String category, 
                                                    @Param("keyword") String keyword, 
                                                    Pageable pageable);

    /**
     * 카테고리와 키워드로 검색 (팀 이름 또는 설명)
     */
    @Query("SELECT t FROM Team t WHERE t.category = :category AND (t.name LIKE %:keyword% OR t.description LIKE %:keyword%)")
    Page<Team> findByCategoryAndNameOrDescriptionContaining(@Param("category") String category, 
                                                          @Param("keyword") String keyword, 
                                                          Pageable pageable);

    /**
     * 잠금되지 않은 팀만 조회
     */
    @Query("SELECT t FROM Team t WHERE t.locked = false AND t.adminLocked = false")
    Page<Team> findUnlockedTeams(Pageable pageable);

    /**
     * 팀 이름 중복 체크
     */
    boolean existsByName(String name);

    /**
     * 특정 팀 제외하고 팀 이름 중복 체크 (팀 정보 수정 시)
     */
    boolean existsByNameAndTeamIdNot(String name, Long teamId);

    @Query("SELECT t FROM Team t JOIN FETCH t.leader WHERE t.teamId = :teamId")
    java.util.Optional<Team> findByIdWithLeader(@Param("teamId") Long teamId);
>>>>>>> feature/file-fixed
} 
package com.ssafy.aimeet.team.service;

import com.ssafy.aimeet.common.enums.MemberStatus;
import com.ssafy.aimeet.common.security.JwtProvider;
import com.ssafy.aimeet.team.domain.Team;
import com.ssafy.aimeet.team.domain.TeamMember;
import com.ssafy.aimeet.team.dto.TeamResponseDto;
import com.ssafy.aimeet.team.repository.TeamMemberRepository;
import com.ssafy.aimeet.team.repository.TeamRepository;
import com.ssafy.aimeet.user.domain.User;
import com.ssafy.aimeet.user.repository.UserRepository;
import io.jsonwebtoken.Claims;
import jakarta.transaction.Transactional;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;
import lombok.extern.slf4j.Slf4j;

import java.time.Instant;

@Slf4j
@Service
@RequiredArgsConstructor
public class InviteService {

    private final JwtProvider jwtProvider;
    private final TeamRepository teamRepository;
    private final TeamMemberRepository teamMemberRepository;
    private final UserRepository userRepository;

    @Transactional
    public TeamResponseDto acceptInvite(String token, Long userId) {
        log.info("🎯 초대 수락 요청: token={}, userId={}", token, userId);

        var claims = jwtProvider.parseClaims(token);
        if (!"INVITE".equals(claims.get("type"))) {
            log.warn("❌ 잘못된 토큰 타입: type={}", claims.get("type"));
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "INVITE_INVALID");
        }

        Long teamId = ((Number) claims.get("teamId")).longValue();
        log.info("📌 토큰 파싱 완료: teamId={}", teamId);

        Team team = teamRepository.findByIdForUpdate(teamId)
                .orElseThrow(() -> {
                    log.warn("❌ 팀 없음: teamId={}", teamId);
                    return new ResponseStatusException(HttpStatus.NOT_FOUND, "TEAM_NOT_FOUND");
                });
        User user = userRepository.getReferenceById(userId);

        if (teamMemberRepository.existsByTeamAndUser(team, user)) {
            int current = teamMemberRepository.countAcceptedMembersByTeam(team);
            log.info("ℹ️ 이미 팀 멤버임: teamId={}, userId={}, 현재 인원={}", teamId, userId, current);
            return TeamResponseDto.from(team, current);
        }

        // 🔒 팀 잠금: adminLocked 로만 판단
        if (Boolean.TRUE.equals(team.getAdminLocked())) {
            log.warn("🔒 팀 잠금 상태: teamId={}, adminLocked={}", teamId, team.getAdminLocked());
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "TEAM_LOCKED");
        }

        // 👥 정원 초과: ACCEPTED 수 ≥ maxMembers
        int current = teamMemberRepository.countAcceptedMembersByTeam(team);
        Integer max = team.getMaxMembers();
        if (max != null && max > 0 && current >= max) {
            log.warn("👥 팀 정원 초과: teamId={}, 현재 인원={}, 최대 인원={}", teamId, current, max);
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "TEAM_FULL");
        }

        TeamMember newMember = TeamMember.builder()
                .team(team).user(user)
                .status(MemberStatus.ACCEPTED)
                .joinedAt(Instant.now())
                .build();
        teamMemberRepository.save(newMember);

        log.info("✅ 초대 수락 완료: teamId={}, userId={}, 가입 후 인원={}", teamId, userId, current + 1);
        return TeamResponseDto.from(team, current + 1);
    }

}

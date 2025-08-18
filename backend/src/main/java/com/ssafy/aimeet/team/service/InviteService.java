// team/service/InviteService.java
package com.ssafy.aimeet.team.service;

import com.ssafy.aimeet.common.enums.MemberStatus;
import com.ssafy.aimeet.common.security.JwtProvider;
import com.ssafy.aimeet.team.domain.Team;
import com.ssafy.aimeet.team.domain.TeamMember;
import com.ssafy.aimeet.team.dto.InviteAcceptOutcome;
import com.ssafy.aimeet.team.dto.InviteAcceptResponseDto;
import com.ssafy.aimeet.team.repository.TeamMemberRepository;
import com.ssafy.aimeet.team.repository.TeamRepository;
import com.ssafy.aimeet.user.domain.User;
import com.ssafy.aimeet.user.repository.UserRepository;
import io.jsonwebtoken.Claims;
import jakarta.transaction.Transactional;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.Optional;

@Slf4j
@Service
@RequiredArgsConstructor
public class InviteService {

    private final JwtProvider jwtProvider;
    private final TeamRepository teamRepository;
    private final TeamMemberRepository teamMemberRepository;
    private final UserRepository userRepository;

    @Transactional
    public InviteAcceptResponseDto acceptInvite(String token, Long userId) {
        log.info("🎯 초대 수락 요청: token={}, userId={}", token, userId);

        if (userId == null) {
            return InviteAcceptResponseDto.builder()
                    .outcome(InviteAcceptOutcome.UNAUTHORIZED)
                    .message("로그인이 필요합니다.")
                    .build();
        }

        // 1) 토큰 파싱(예외 대신 결과로 반환)
        Claims claims;
        try {
            claims = jwtProvider.parseClaims(token);
        } catch (Exception e) {
            log.warn("❌ 토큰 파싱 실패: {}", e.getMessage());
            return InviteAcceptResponseDto.builder()
                    .outcome(InviteAcceptOutcome.INVITE_INVALID)
                    .message("유효하지 않은 초대 링크입니다.")
                    .build();
        }
        if (!"INVITE".equals(claims.get("type"))) {
            log.warn("❌ 잘못된 토큰 타입: type={}", claims.get("type"));
            return InviteAcceptResponseDto.builder()
                    .outcome(InviteAcceptOutcome.INVITE_INVALID)
                    .message("유효하지 않은 초대 링크입니다.")
                    .build();
        }

        Long teamId = ((Number) claims.get("teamId")).longValue();
        log.info("📌 토큰 파싱 완료: teamId={}", teamId);

        // 2) 팀 조회(가입 시도 가능성이 있으므로 락)
        Optional<Team> opt = teamRepository.findByIdForUpdate(teamId);
        if (opt.isEmpty()) {
            log.warn("❌ 팀 없음: teamId={}", teamId);
            return InviteAcceptResponseDto.builder()
                    .outcome(InviteAcceptOutcome.TEAM_NOT_FOUND)
                    .message("초대받은 팀이 존재하지 않습니다.")
                    .build();
        }
        Team team = opt.get();
        User user = userRepository.getReferenceById(userId);

        // 3) 이미 멤버면 성공 흐름과 동일하게 teamId 반환
        if (teamMemberRepository.existsByTeamAndUser(team, user)) {
            int current = teamMemberRepository.countAcceptedMembersByTeam(team);
            log.info("ℹ️ 이미 팀 멤버: teamId={}, userId={}, 현재 인원={}", teamId, userId, current);
            return InviteAcceptResponseDto.builder()
                    .outcome(InviteAcceptOutcome.ALREADY_MEMBER)
                    .message("이미 팀 멤버입니다.")
                    .teamId(team.getTeamId())
                    .currentMembers(current)
                    .maxMembers(team.getMaxMembers())
                    .build();
        }

        // 4) 팀 잠금(adminLocked)
        if (Boolean.TRUE.equals(team.getAdminLocked())) {
            log.warn("🔒 팀 잠금: teamId={}, adminLocked={}", teamId, team.getAdminLocked());
            return InviteAcceptResponseDto.builder()
                    .outcome(InviteAcceptOutcome.TEAM_LOCKED)
                    .message("팀이 잠겨있습니다.")
                    .teamId(team.getTeamId())
                    .currentMembers(teamMemberRepository.countAcceptedMembersByTeam(team))
                    .maxMembers(team.getMaxMembers())
                    .build();
        }

        // 5) 정원 체크
        int current = teamMemberRepository.countAcceptedMembersByTeam(team);
        Integer max = team.getMaxMembers();
        if (max != null && max > 0 && current >= max) {
            log.warn("👥 정원 초과: teamId={}, 현재={}, 최대={}", teamId, current, max);
            return InviteAcceptResponseDto.builder()
                    .outcome(InviteAcceptOutcome.TEAM_FULL)
                    .message("팀 인원이 가득찼습니다.")
                    .teamId(team.getTeamId())
                    .currentMembers(current)
                    .maxMembers(max)
                    .build();
        }

        // 6) 가입 처리
        TeamMember newMember = TeamMember.builder()
                .team(team).user(user)
                .status(MemberStatus.ACCEPTED)
                .joinedAt(Instant.now())
                .build();
        teamMemberRepository.save(newMember);

        // 가입 직후 인원 = current + 1
        int after = current + 1;

        if (max != null && max > 0
                && after >= max
                && !Boolean.TRUE.equals(team.getLocked())) {
            team.lockTeam();
            log.info("🔒 정원 도달로 자동 잠금: teamId={}, after={}, max={}", team.getTeamId(), after, max);
        }

        log.info("✅ 초대 수락 완료: teamId={}, userId={}, 가입 후 인원={}", teamId, userId, current + 1);
        return InviteAcceptResponseDto.builder()
                .outcome(InviteAcceptOutcome.JOINED)
                .message("팀에 가입되었습니다.")
                .teamId(team.getTeamId())
                .currentMembers(current + 1)
                .maxMembers(max)
                .build();
    }
}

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

import java.time.Instant;

@Service
@RequiredArgsConstructor
public class InviteService {

    private final JwtProvider jwtProvider;
    private final TeamRepository teamRepository;
    private final TeamMemberRepository teamMemberRepository;
    private final UserRepository userRepository;

    @Transactional
    public TeamResponseDto acceptInvite(String token, Long userId) {
        var claims = jwtProvider.parseClaims(token);
        if (!"INVITE".equals(claims.get("type"))) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "INVITE_INVALID");
        }

        Long teamId = ((Number) claims.get("teamId")).longValue();
        Team team = teamRepository.findByIdForUpdate(teamId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "TEAM_NOT_FOUND"));
        User user = userRepository.getReferenceById(userId);

        if (teamMemberRepository.existsByTeamAndUser(team, user)) {
            int current = teamMemberRepository.countAcceptedMembersByTeam(team);
            return TeamResponseDto.from(team, current);
        }

        // 🔒 팀 잠금: adminLocked 로만 판단
        if (Boolean.TRUE.equals(team.getAdminLocked())) {
            throw new ResponseStatusException(HttpStatus.LOCKED, "TEAM_LOCKED");
        }

        // 👥 정원 초과: ACCEPTED 수 ≥ maxMembers
        int current = teamMemberRepository.countAcceptedMembersByTeam(team);
        Integer max = team.getMaxMembers();
        if (max != null && max > 0 && current >= max) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "TEAM_FULL");
        }

        TeamMember newMember = TeamMember.builder()
                .team(team).user(user)
                .status(MemberStatus.ACCEPTED)
                .joinedAt(Instant.now())
                .build();
        teamMemberRepository.save(newMember);

        return TeamResponseDto.from(team, current + 1);
    }

}

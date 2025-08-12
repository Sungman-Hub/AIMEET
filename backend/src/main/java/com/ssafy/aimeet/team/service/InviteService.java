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
import org.springframework.stereotype.Service;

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
        // 토큰 파싱 및 검증
        Claims claims = jwtProvider.parseClaims(token);

        if (!"INVITE".equals(claims.get("type"))) {
            throw new IllegalArgumentException("유효하지 않은 초대 토큰입니다.");
        }

        Long teamId = ((Number) claims.get("teamId")).longValue();

        // 팀 존재 확인
        Team team = teamRepository.findByIdForUpdate(teamId)
                .orElseThrow(() -> new IllegalArgumentException("초대받은 팀이 존재하지 않습니다."));
        User user = userRepository.getReferenceById(userId);

        // 이미 멤버면 그대로 팀 정보 반환(정원 체크 불필요)
        if (teamMemberRepository.existsByTeamAndUser(team, user)) {
            int current = teamMemberRepository.countAcceptedMembersByTeam(team);
            return TeamResponseDto.from(team, current);
        }

        // 팀 잠금 여부 체크 (잠금이면 수락 불가)
        if (Boolean.TRUE.equals(team.getLocked()) || Boolean.TRUE.equals(team.getAdminLocked())) {
            throw new IllegalStateException("팀이 잠겨 있어 초대를 수락할 수 없습니다.");
        }

        // 정원 체크 (정원 도달/초과 시 가입 불가)
        int currentMembers = teamMemberRepository.countAcceptedMembersByTeam(team);
        if (currentMembers >= team.getMaxMembers()) {
            throw new IllegalStateException("팀이 이미 최대 인원에 도달하여 초대를 수락할 수 없습니다.");
        }

        // 5. 가입 처리
        TeamMember newMember = TeamMember.builder()
                .team(team)
                .user(user)
                .status(MemberStatus.ACCEPTED)
                .joinedAt(Instant.now())
                .build();
        teamMemberRepository.save(newMember);

        // 6. 응답
        int after = currentMembers + 1;
        return TeamResponseDto.from(team, after);
    }

}

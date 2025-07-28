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
        // 1. 토큰 파싱 및 검증
        Claims claims = jwtProvider.parseClaims(token);

        if (!"INVITE".equals(claims.get("type"))) {
            throw new IllegalArgumentException("유효하지 않은 초대 토큰입니다.");
        }

        Long teamId = ((Number) claims.get("teamId")).longValue();

        // 2. 팀 존재 확인
        Team team = teamRepository.findById(teamId)
                .orElseThrow(() -> new IllegalArgumentException("초대받은 팀이 존재하지 않습니다."));
        User user = userRepository.getReferenceById(userId);

        // 3. 이미 가입된 경우 확인
        if (!teamMemberRepository.existsByTeamAndUser(team, user)) {
            TeamMember newMember = TeamMember.builder()
                    .team(team)
                    .user(user)
                    .status(MemberStatus.ACCEPTED)
                    .joinedAt(Instant.now())
                    .build();
            teamMemberRepository.save(newMember);
        }

        // 5. 응답 생성
        int currentMembers = teamMemberRepository.countAcceptedMembersByTeam(team);
        return TeamResponseDto.from(team, currentMembers);
    }

}

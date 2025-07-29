package com.ssafy.aimeet.user.service;

<<<<<<< HEAD
import com.ssafy.aimeet.common.enums.MemberStatus;
import com.ssafy.aimeet.team.domain.Team;
import com.ssafy.aimeet.team.domain.TeamMember;
import com.ssafy.aimeet.team.dto.TeamResponseDto;
import com.ssafy.aimeet.team.repository.TeamMemberRepository;
=======
import com.ssafy.aimeet.team.dto.TeamResponseDto;
>>>>>>> feature/file-fixed
import com.ssafy.aimeet.team.service.TeamService;
import com.ssafy.aimeet.user.domain.User;
import com.ssafy.aimeet.user.dto.UserDto;
import com.ssafy.aimeet.user.dto.UserSignupRequest;
import com.ssafy.aimeet.user.repository.UserRepository;
<<<<<<< HEAD
=======

>>>>>>> feature/file-fixed
import com.ssafy.aimeet.user.dto.UserUpdateRequest;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;
import java.util.Optional;

@Service
@RequiredArgsConstructor
public class UserService {

    private final UserRepository userRepository;
<<<<<<< HEAD
    private final TeamMemberRepository teamMemberRepository;
=======
    private final TeamService teamService;
>>>>>>> feature/file-fixed

    @Transactional(readOnly = true)
    public Optional<User> findUserByProviderId(String providerId) {
        return userRepository.findByProviderId(providerId);
    }

    @Transactional(readOnly = true)
    public UserDto getUserById(Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new IllegalArgumentException("존재하지 않는 사용자입니다."));
        return UserDto.from(user);
    }

    @Transactional
    public UserDto updateUser(Long userId, UserUpdateRequest request) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new IllegalArgumentException("존재하지 않는 사용자입니다."));
        user.setNickname(request.getNickname());
        user.setDel(request.isDel());
        user.setUpdatedAt(java.time.Instant.now());

        return UserDto.from(user);
    }

    @Transactional(readOnly = true)
    public boolean isNicknameAvailable(String nickname) {
        return !userRepository.existsByNickname(nickname);
    }

    public User createSocialUser(UserSignupRequest dto, MultipartFile profileImage) {
        String imagePath = null;
//        if (profileImage != null && !profileImage.isEmpty()) {
//            // 파일 저장 처리 (예: 로컬 또는 S3 업로드)
//            imagePath = fileService.saveProfileImage(profileImage); // 구현 필요
//        }

        User user = User.builder()
                .providerId(dto.getProviderId())
                .email(dto.getEmail())
                .nickname(dto.getNickname())
                .gender(dto.getGender())
                .birth(dto.getBirth())
                .profileImage(imagePath)
                .build();

        return userRepository.save(user);
    }

<<<<<<< HEAD
    @Transactional(readOnly = true)
    public List<TeamResponseDto> getUserTeams(Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new IllegalArgumentException("존재하지 않는 사용자입니다."));
        List<TeamMember> memberships = teamMemberRepository.findByUserAndStatus(user, MemberStatus.ACCEPTED);
        return memberships.stream()
                .map(tm -> {
                    Team team = tm.getTeam();
                    int currentMembers = teamMemberRepository.countAcceptedMembersByTeam(team);
                    return TeamResponseDto.from(team, currentMembers);
                })
                .toList();
    }

}
=======
//    @Transactional(readOnly = true)
//    public List<TeamResponseDto> getUserTeams(Long userId) {
////        return teamService.getTeamsByUserId(userId);
//    }

}
>>>>>>> feature/file-fixed

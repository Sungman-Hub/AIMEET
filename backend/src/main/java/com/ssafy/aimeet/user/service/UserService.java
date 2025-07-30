package com.ssafy.aimeet.user.service;

import com.ssafy.aimeet.common.enums.MemberStatus;
import com.ssafy.aimeet.team.domain.Team;
import com.ssafy.aimeet.team.domain.TeamMember;
import com.ssafy.aimeet.team.dto.TeamResponseDto;
import com.ssafy.aimeet.team.repository.TeamMemberRepository;
import com.ssafy.aimeet.team.service.TeamService;
import com.ssafy.aimeet.user.domain.User;
import com.ssafy.aimeet.user.dto.UserDto;
import com.ssafy.aimeet.user.dto.UserSignupRequest;
import com.ssafy.aimeet.user.repository.UserRepository;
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
    private final TeamMemberRepository teamMemberRepository;

    @Transactional(readOnly = true)
    public Optional<User> findUserByProviderId(String providerId) {
        return userRepository.findByProviderId(providerId);
    }

    @Transactional(readOnly = true)
    public Optional<UserDto> getUserById(Long userId) {
        return userRepository.findById(userId)
                .map(UserDto::from);
    }

    @Transactional
    public Optional<UserDto> updateUser(Long userId, UserUpdateRequest request) {
        Optional<User> optionalUser = userRepository.findById(userId);

        if (optionalUser.isPresent()) {
            User user = optionalUser.get();
            user.setNickname(request.getNickname());
            user.setDel(request.isDel());
            user.setUpdatedAt(java.time.Instant.now());

            UserDto dto = UserDto.from(user);
            return Optional.of(dto);
        } else {
            return Optional.empty();
        }
    }

    @Transactional(readOnly = true)
    public boolean isNicknameAvailable(String nickname) {
        return !userRepository.existsByNickname(nickname);
    }

    public User createSocialUser(UserSignupRequest dto, MultipartFile profileImage) {

        if (!userRepository.existsByEmail(dto.getEmail())) { // 이메일 중복 검사
            // 예외 처리 어떻게 할지?
        } else if (!userRepository.existsByNickname(dto.getNickname())) { // 닉네임 중복 검사
            // 예외 처리 어떻게 할지?
        }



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

    @Transactional(readOnly = true)
    public Optional<List<TeamResponseDto>> getUserTeams(Long userId) {
        return userRepository.findById(userId)
                .map(user -> {
                    List<TeamMember> memberships = teamMemberRepository.findByUserAndStatus(user, MemberStatus.ACCEPTED);
                    return memberships.stream()
                            .map(tm -> {
                                Team team = tm.getTeam();
                                int currentMembers = teamMemberRepository.countAcceptedMembersByTeam(team);
                                return TeamResponseDto.from(team, currentMembers);
                            })
                            .toList();
                });
    }

}


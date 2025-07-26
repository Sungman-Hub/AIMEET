package com.ssafy.aimeet.user.service;

import com.ssafy.aimeet.team.dto.TeamResponseDto;
import com.ssafy.aimeet.team.service.TeamService;
import com.ssafy.aimeet.user.domain.User;
import com.ssafy.aimeet.user.dto.UserDto;
import com.ssafy.aimeet.user.repository.UserRepository;

import com.ssafy.aimeet.user.dto.UserUpdateRequest;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.RequestBody;

import java.util.List;
import java.util.Optional;

@Service
@RequiredArgsConstructor
public class UserService {

    private final UserRepository userRepository;
    private final TeamService teamService;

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
        // DB에 수정하는 부분이 어디 있는지???

        return UserDto.from(user);
    }

    @Transactional(readOnly = true)
    public boolean isNicknameAvailable(String nickname) {
        return !userRepository.existsByNickname(nickname);
    }

//    @Transactional(readOnly = true)
//    public List<TeamResponseDto> getUserTeams(Long userId) {
////        return teamService.getTeamsByUserId(userId);
//    }

}

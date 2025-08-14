package com.ssafy.aimeet.user.service;

import com.ssafy.aimeet.attendance.repository.AttendanceRepository;
import com.ssafy.aimeet.common.enums.MeetingStatus;
import com.ssafy.aimeet.common.enums.MemberStatus;
import com.ssafy.aimeet.file.service.FileStorageService;
import com.ssafy.aimeet.meeting.repository.MeetingRepository;
import com.ssafy.aimeet.team.domain.Team;
import com.ssafy.aimeet.team.domain.TeamMember;
import com.ssafy.aimeet.team.dto.TeamResponseDto;
import com.ssafy.aimeet.team.repository.TeamMemberRepository;
import com.ssafy.aimeet.team.repository.TeamRepository;
import com.ssafy.aimeet.team.service.TeamService;
import com.ssafy.aimeet.user.domain.User;
import com.ssafy.aimeet.user.dto.UserDto;
import com.ssafy.aimeet.user.dto.UserProfileResponseDto;
import com.ssafy.aimeet.user.dto.UserSignupRequest;
import com.ssafy.aimeet.user.repository.UserRepository;
import com.ssafy.aimeet.user.dto.UserUpdateRequest;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.multipart.MultipartFile;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.Set;

@Slf4j
@Service
@RequiredArgsConstructor
public class UserService {

    private final UserRepository userRepository;
    private final MeetingRepository meetingRepository;
    private final AttendanceRepository attendanceRepository;
    private final TeamMemberRepository teamMemberRepository;
    private final TeamRepository teamRepository;

    private final FileStorageService fileStorageService;

    // 파일 업로드 확장자 제한
    private final Set<String> ALLOWED_EXTENSIONS = Set.of("jpg", "jpeg", "png");

    @Transactional(readOnly = true)
    public Optional<User> findUserByProviderId(String providerId) {
        return userRepository.findByProviderId(providerId);
    }

    @Transactional(readOnly = true)
    public Optional<UserDto> getUserById(Long userId) {
        return userRepository.findById(userId)
                .map(UserDto::from);
    }

    @Transactional(readOnly = true)
    public UserProfileResponseDto getUserProfile(Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new IllegalArgumentException("존재하지 않는 사용자입니다."));

        int teamCount = teamMemberRepository.countByUser_UserIdAndStatus(userId, MemberStatus.ACCEPTED);

        int meetingCount = meetingRepository.countMeetingsByUserTeams(userId);

        int attendanceCount = attendanceRepository.countByUser_UserId(userId);

        return UserProfileResponseDto.builder()
                .userId(user.getUserId())
                .email(user.getEmail())
                .nickname(user.getNickname())
                .gender(user.getGender())
                .birth(user.getBirth())
                .profileImage(user.getProfileImage())
                .createdAt(user.getCreatedAt())
                .teamCount(teamCount)
                .meetingCount(meetingCount)
                .attendanceCount(attendanceCount)
                .build();
    }

    @Transactional
    public Optional<UserDto> updateUser(Long userId, UserUpdateRequest request, MultipartFile profileImage) {
        Optional<User> optionalUser = userRepository.findById(userId);

        if (optionalUser.isEmpty())
            return Optional.empty();

        User user = optionalUser.get();

        if (request.getNickname() != null) { // 닉네임을 넘겨 받은 경우에만 수정
            String newNickname = request.getNickname();
            // 본인의 닉네임과 다를 때만 중복 검사
            if (!user.getNickname().equals(newNickname)) {
                if (userRepository.existsByNickname(newNickname)) {
                    return Optional.empty(); // 닉네임 중복
                }
            }
            user.setNickname(newNickname);
        }

        // 탈퇴 처리
        if (Boolean.TRUE.equals(request.getIsDel())) {
            // 팀장 여부 체크
            if (teamRepository.existsByLeader(user)) {
                throw new IllegalStateException("팀장으로 있는 팀을 먼저 위임하거나 삭제해야 탈퇴할 수 있습니다.");
            }

            // 사용자 is_del = true
            user.setDel(true);
            userRepository.saveAndFlush(user); // UPDATE 즉시 발생 보장
            log.info("user id_del 상태 : " + user.isDel());

            // 내가 생성한 '미시작 예약 회의' 전체 삭제 (OPEN 제외)
            long deleted = meetingRepository.deleteByCreatorAndMeetingStatusAndStartTimeAfter(
                    user,                 // creator
                    MeetingStatus.SCHEDULED,
                    Instant.now()         // 현재 시각 이후(미시작)
            );
            log.info("회원 탈퇴로 예약 회의 {}건 삭제 - userId: {}", deleted, user.getUserId());

            // 내가 가입된 모든 팀 멤버십 제거 (PENDING/ACCEPTED 모두 제거)
            teamMemberRepository.deleteAllByUser(user);
        } else if (request.getIsDel() != null && !request.getIsDel()) {
            // 재가입
            user.setDel(false);
        }

        // 프로필 이미지 새로 업로드한 경우
        if (profileImage != null && !profileImage.isEmpty() && !request.getDeleteProfileImage()) {
            if (!isAllowedExtension(profileImage)) {
                log.warn("허용되지 않은 확장자: {}", profileImage.getOriginalFilename());
                return Optional.empty();
            }

            Optional<String> savedPath = fileStorageService.saveProfileImage(profileImage);
            if (savedPath.isPresent()) {
                user.setProfileImage(savedPath.get());
            } else {
                log.error("프로필 이미지 저장 실패");
                return Optional.empty();
            }
        }

        // 프로필 이미지 삭제 요청
        if (Boolean.TRUE.equals(request.getDeleteProfileImage())) {
            user.setProfileImage("https://i13a503.p.ssafy.io:3001/uploads/profile/default-profile.webp"); // 기본 이미지 URL
        }

        user.setUpdatedAt(java.time.Instant.now());

        UserDto dto = UserDto.from(user);
        return Optional.of(dto);

    }

    @Transactional(readOnly = true)
    public boolean isNicknameAvailable(String nickname) {
        return !userRepository.existsByNickname(nickname);
    }

    public User createSocialUser(UserSignupRequest dto, MultipartFile profileImage) {

        // 이메일 중복 검사
        if (userRepository.existsByEmail(dto.getEmail())) {
            log.info("이미 존재하는 이메일: {}", dto.getEmail());
            return null;
        }

        // 닉네임 중복 검사
        if (userRepository.existsByNickname(dto.getNickname())) {
            log.info("이미 존재하는 닉네임: {}", dto.getNickname());
            return null;
        }

        String imagePath = "https://i13a503.p.ssafy.io:3001/uploads/profile/default-profile.webp"; // 기본 경로

        // 프로필 이미지 저장
        if (profileImage != null && !profileImage.isEmpty()) {
            if (!isAllowedExtension(profileImage)) {
                log.warn("허용되지 않은 확장자: {}", profileImage.getOriginalFilename());
                return null;
            }

            Optional<String> savedPath = fileStorageService.saveProfileImage(profileImage);

            if (savedPath.isPresent()) {
                imagePath = savedPath.get(); // 예: "/uploads/profile/profile_UUID.jpg"
            } else {
                log.error("프로필 이미지 저장 실패");
                return null;
            }
        }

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

    // 파일 확장자 검토 함수
    public boolean isAllowedExtension(MultipartFile file) {
        String fileName = file.getOriginalFilename();
        if (fileName == null || !fileName.contains(".")) return false;

        String ext = fileName.substring(fileName.lastIndexOf('.') + 1).toLowerCase();
        return ALLOWED_EXTENSIONS.contains(ext);
    }

}


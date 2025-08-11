package com.ssafy.aimeet.meeting.service;

import com.ssafy.aimeet.attendance.domain.Attendance;
import com.ssafy.aimeet.attendance.domain.AttendanceLog;
import com.ssafy.aimeet.attendance.dto.AttendanceResponse;
import com.ssafy.aimeet.attendance.repository.AttendanceLogRepository;
import com.ssafy.aimeet.attendance.repository.AttendanceRepository;
import com.ssafy.aimeet.common.enums.AttendanceStatus;
import com.ssafy.aimeet.common.enums.MemberStatus;
import com.ssafy.aimeet.email.dto.EmailRequest;
import com.ssafy.aimeet.email.service.EmailService;
import com.ssafy.aimeet.meeting.dto.*;
import com.ssafy.aimeet.notification.domain.EmailNotification;
import com.ssafy.aimeet.notification.repository.EmailNotificationRepository;
import com.ssafy.aimeet.team.domain.TeamMember;
import com.ssafy.aimeet.team.repository.TeamMemberRepository;
import com.ssafy.aimeet.user.domain.User;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import com.ssafy.aimeet.meeting.domain.Meeting;
import com.ssafy.aimeet.meeting.repository.MeetingRepository;
import com.ssafy.aimeet.user.repository.UserRepository;
import com.ssafy.aimeet.team.repository.TeamRepository;
import com.ssafy.aimeet.team.domain.Team;
import org.springframework.transaction.annotation.Transactional;
import lombok.extern.slf4j.Slf4j;
import org.thymeleaf.context.Context;
import org.thymeleaf.TemplateEngine;

import java.time.format.DateTimeFormatter;
import java.time.temporal.ChronoUnit;
import java.util.Optional;


import java.time.*;
import java.util.*;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
public class MeetingService {

    private final EmailService emailService;
    private final MeetingRepository meetingRepository;
    private final UserRepository userRepository;
    private final TeamRepository teamRepository;
    private final TeamMemberRepository teamMemberRepository;
    private final AttendanceRepository attendanceRepository;
    private final AttendanceLogRepository attendanceLogRepository;
    private final EmailNotificationRepository emailNotificationRepository;
    private final TemplateEngine templateEngine;

    // 출석률 설정
    private static final double ATTENDANCE_RATE = 0.9;

    // 미팅 생성
    @Transactional
    public Optional<MeetingResponse> createMeeting(MeetingCreateRequest request, User user) {
        Instant start = request.getStartTime();
        Instant end = request.getEndTime();
        Instant now = Instant.now();

        // 미팅 시작 시간이 현재보다 이전이면 실패
        if (start.isBefore(now)) {
            log.warn("미팅 생성 실패 - startTime: {}", start);
            return Optional.empty();
        }

        // 종료 시간이 시작 시간보다 이전이면 실패
        if (end.isBefore(start)) {
            log.warn("미팅 생성 실패 - startTime: {}, endTime: {}", start, end);
            return Optional.empty();
        }

        // 미팅 생성자
        Optional<User> creatorTmp = userRepository.findById(request.getCreatorId());
        if (creatorTmp.isEmpty())
            return Optional.empty();
        User creator = creatorTmp.get();

        // 미팅 생성한 팀
        Optional<Team> teamTmp = teamRepository.findById(request.getTeamId());
        if (teamTmp.isEmpty())
            return Optional.empty();
        Team team = teamTmp.get();

        // 미팅 생성은 팀원들만 가능
        if (!teamMemberRepository.existsByTeamAndUserAndAccepted(team, user)) {
            log.warn("미팅 생성 실패 - 유저 {} 는 팀 {} 의 수락된 멤버가 아님", user.getUserId(), team.getTeamId());
            return Optional.empty();
        }

        Meeting meeting = Meeting.builder()
                .creator(creator)
                .team(team)
                .title(request.getTitle())
                .isRecording(false)
                .startTime(request.getStartTime())
                .endTime(request.getEndTime())
                .summary(null)
                .build();

        Meeting savedMeeting = meetingRepository.save(meeting);

        // 팀원 목록 조회
        List<TeamMember> members = teamMemberRepository.findByTeamAndStatus(team, MemberStatus.ACCEPTED);

        DateTimeFormatter formatter = DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm")
                .withZone(ZoneId.of("Asia/Seoul")); // KST

        String formattedStartTime = formatter.format(meeting.getStartTime());

        // 메일 전송 + 알림 예약
        for (TeamMember member : members) {
            Context context = new Context();
            context.setVariable("title", meeting.getTitle());
            context.setVariable("startTime", formattedStartTime);
            context.setVariable("meetingId", meeting.getMeetingId());
            context.setVariable("teamName", meeting.getTeam().getName());

            String html = templateEngine.process("email/meeting_created", context);

            // 1) 즉시 메일 전송
            emailService.sendHtmlMail(EmailRequest.builder()
                    .to(member.getUser().getEmail())
                    .subject("AIMeet - 새로운 회의가 등록되었습니다.")
                    .content(html)
                    .build());

            // 2) 이메일 알림 예약 저장
            EmailNotification noti = EmailNotification.builder()
                    .user(member.getUser())
                    .meeting(savedMeeting)
                    .eventTime(meeting.getStartTime())
                    .notifyTime(meeting.getStartTime().minus(30, ChronoUnit.MINUTES))
                    .isSent(false)
                    .build();

            emailNotificationRepository.save(noti);
        }


        log.info("미팅 생성 완료. 미팅 ID: {}, 팀 ID: {}, 생성자 ID: {}",
                savedMeeting.getMeetingId(), savedMeeting.getTeam().getTeamId(), savedMeeting.getCreator().getUserId());

        MeetingResponse response = MeetingResponse.from(savedMeeting);
        return Optional.of(response);
    }

    // 미팅 정보 상세 조회
    @Transactional(readOnly = true)
    public Optional<MeetingResponse> getMeeting(Long meetingId, User user) {
        // 1. 미팅 조회
        Optional<Meeting> optionalMeeting = meetingRepository.findById(meetingId);
        if (optionalMeeting.isEmpty()) {
            return Optional.empty(); // 미팅이 존재하지 않음
        }

        Meeting meeting = optionalMeeting.get();
        Team team = meeting.getTeam();

        // 2. 미팅 조회는 수락된 팀원만 가능
        if (!teamMemberRepository.existsByTeamAndUserAndAccepted(team, user)) {
            log.warn("미팅 조회 실패 - 유저 {} 는 팀 {} 의 수락된 멤버가 아님", user.getUserId(), team.getTeamId());
            return Optional.empty();
        }

        // 3. 정상 조회
        return Optional.of(toResponse(meeting));
    }

    @Transactional(readOnly = true)
    public List<MeetingListResponse> getMeetingsByTeam(Long teamId, User user) {
        Team team = teamRepository.findById(teamId).orElseThrow();

        if (!teamMemberRepository.existsByTeamAndUserAndAccepted(team, user)) {
            log.warn("미팅 목록 조회 실패 - 유저 {} 는 팀 {} 의 수락된 멤버가 아님", user.getUserId(), team.getTeamId());
            return List.of();
        }

        List<Meeting> meetings = meetingRepository.findByTeamOrderByStartTimeDesc(team); // startTime 기준 정렬

        if (meetings.isEmpty()) return List.of();

        // 출석자 한 번에 로딩
        List<MeetingAttendeeRow> rows = attendanceRepository.findAttendeesByMeetings(meetings);

        // meetingId -> attendees 리스트로 그룹핑
        Map<Long, List<AttendeeDto>> attendeeMap = rows.stream()
                .collect(Collectors.groupingBy(
                        MeetingAttendeeRow::meetingId,
                        Collectors.mapping(r -> AttendeeDto.builder()
                                        .userId(r.userId())
                                        .nickname(r.nickname())
                                        .profileImage(r.profileImage())
                                        .attendanceStatus(r.attendanceStatus())
                                        .build(),
                                Collectors.toList())
                ));

        // 응답 변환
        return meetings.stream()
                .map(m -> toListResponse(m, attendeeMap.getOrDefault(m.getMeetingId(), List.of())))
                .toList();
    }
    // 미팅 종료

    // 미팅 출석 계산하는 함수
    private List<AttendanceResponse> calculateAttendanceForMeeting(Meeting meeting) {
        // 미팅 duration 계산
        Instant start = meeting.getStartTime();
        Instant end = meeting.getEndTime();
        long meetingMillis = Duration.between(start, end).toMillis();

        if (meetingMillis <= 0) {
            log.warn("미팅 시간 비정상: start={} end={}", start, end);
            return List.of();
        }

        // 모든 로그 불러오기
        List<AttendanceLog> logs = attendanceLogRepository.findByMeeting(meeting);

        // 사용자별로 그룹핑
        Map<User, List<AttendanceLog>> logsByUser = logs.stream()
                .collect(Collectors.groupingBy(AttendanceLog::getUser));

        List<AttendanceResponse> result = new ArrayList<>();
        for (Map.Entry<User, List<AttendanceLog>> entry : logsByUser.entrySet()) {
            User user = entry.getKey();
            List<AttendanceLog> userLogs = entry.getValue();

            // 각 로그를 사용해 duration 계산
            long totalParticipatedMillis = userLogs.stream()
                    .mapToLong(log -> Duration.between(log.getJoinedAt(), log.getLeftAt()).toMillis())
                    .sum();

            // 출석률 계산
            double rate = (double) totalParticipatedMillis / meetingMillis;
            AttendanceStatus status = rate >= ATTENDANCE_RATE ? AttendanceStatus.PRESENT : AttendanceStatus.LATE;

            Attendance attendance = attendanceRepository.findByUserAndMeeting(user, meeting)
                    .orElse(new Attendance(meeting.getTeam(), meeting, user, status));

            attendance.updateAttendanceStatus(status);
            attendanceRepository.save(attendance);

            result.add(AttendanceResponse.builder()
                    .userId(user.getUserId())
                    .userName(user.getNickname())
                    .attendanceStatus(status.name())
                    .build());

            log.info("출석 처리 완료 - 출석 ID: {}", attendance.getAttendanceId());
        }
        return result;
    }
    // 미팅 정보 목록 조회 (시작 시간 기준 정렬된 목록)

    @Transactional
    public Optional<MeetingResponse> endMeeting(Long meetingId, User user) {
        Optional<Meeting> optionalMeeting = meetingRepository.findById(meetingId);
        // 미팅을 찾을 수 없을 시
        if (optionalMeeting.isEmpty()) {
            log.warn("회의 종료 실패 - 미팅 ID {} 없음", meetingId);
            return Optional.empty();
        }

        Meeting meeting = optionalMeeting.get();
        Team team = meeting.getTeam();

        // 미팅 생성한 사람
        if (!user.getUserId().equals(meeting.getCreator().getUserId())) {
            log.warn("회의 종료 실패 - 유저 {} 는 미팅 생성자가 아님", user.getUserId());
            return Optional.empty();
        }

//        meeting.updateEndTime(Instant.now()); // UTC 기준

        // 출석 로그 계산
        List<AttendanceResponse> attendanceList = calculateAttendanceForMeeting(meeting);

        log.info("미팅 종료 완료. 미팅 ID: {}", meetingId);
        return Optional.of(MeetingResponse.from(meeting, attendanceList));
    }

    // 미팅 수정
    @Transactional
    public Optional<MeetingResponse> updateMeeting(Long meetingId, Long userId, MeetingUpdateRequest request) {
        Optional<Meeting> optionalMeeting = meetingRepository.findById(meetingId);
        if (optionalMeeting.isEmpty())
            return Optional.empty();

        Meeting meeting = optionalMeeting.get();

        // 권한 확인 (팀장 또는 생성자)
        Optional<Team> optionalTeam = teamRepository.findByIdWithLeader(meeting.getTeam().getTeamId());
        boolean isTeamLeader = optionalTeam
                .map(team -> team.getLeader().getUserId().equals(userId))
                .orElse(false);
        if (!meeting.getCreator().getUserId().equals(userId) && !isTeamLeader) {
            log.warn("미팅 수정 실패 - 권한 없음. 미팅 ID: {}, 사용자 ID: {}", meetingId, userId);
            return Optional.empty();
        }

        // 시간 변수
        Instant now = Instant.now();
        Instant start = meeting.getStartTime();
        Instant end = meeting.getEndTime();

        // 요청값 변수
        String title = request.getTitle();
        String summary = request.getSummary();
        Instant reqStart = request.getStartTime();
        Instant reqEnd = request.getEndTime();
        Boolean isRecoding = request.getIsRecording();

        // 상태 분기
        if (now.isBefore(start)) {
            // 상태: BEFORE
            if ((reqStart != null && reqStart.isBefore(now)) || (reqEnd != null && reqEnd.isBefore(now))) {
                log.warn("미팅 수정 실패 - 과거 시간으로 수정 불가. 미팅 ID: {}, 상태: BEFORE", meetingId);
                return Optional.empty();
            }

            // 시간 간의 논리 검증
            if (reqStart != null && reqEnd == null && reqStart.isAfter(end)) {
                log.warn("미팅 수정 실패 - 시작 시간이 기존 종료 시간보다 늦음. 미팅 ID: {}, 상태: BEFORE", meetingId);
                return Optional.empty();
            }
            if (reqStart == null && reqEnd != null && start.isAfter(reqEnd)) {
                log.warn("미팅 수정 실패 - 기존 시작 시간이 종료 시간보다 늦음. 미팅 ID: {}, 상태: BEFORE", meetingId);
                return Optional.empty();
            }
            if (reqStart != null && reqEnd != null && reqStart.isAfter(reqEnd)) {
                log.warn("미팅 수정 실패 - 시작 시간이 종료 시간보다 늦음. 미팅 ID: {}, 상태: BEFORE", meetingId);
                return Optional.empty();
            }

            // 요약은 수정 불가
            if (summary != null) {
                log.warn("미팅 수정 실패 - 요약은 시작 전 수정 불가. 미팅 ID: {}, 상태: BEFORE", meetingId);
                return Optional.empty();
            }
            // isRecording 수정 불가
            if (isRecoding != null) {
                log.warn("미팅 수정 실패 - isRecording은 진행 중에만 수정 가능. 미팅 ID: {}, 상태: BEFORE", meetingId);
                return Optional.empty();
            }

            // 수정 적용
            if (title != null) meeting.updateTitle(title);
            if (reqStart != null) meeting.updateStartTime(reqStart);
            if (reqEnd != null) meeting.updateEndTime(reqEnd);
        }
        else if (!now.isBefore(start) && !now.isAfter(end)) {
            // 상태: ONGOING
            if (title != null || reqStart != null || reqEnd != null || summary != null) {
                log.warn("미팅 수정 실패 - 진행 중에는 isRecording 외 수정 불가. 미팅 ID: {}", meetingId);
                return Optional.empty();
            }

            if (isRecoding == null) {
                log.warn("미팅 수정 실패 - 진행 중에는 isRecording만 수정 가능. 미팅 ID: {}, 상태: ONGOING", meetingId);
                return Optional.empty();
            }

            meeting.setRecording(isRecoding);
        }
        else {
            // 상태: AFTER
            if (reqStart != null || reqEnd != null) {
                log.warn("미팅 수정 실패 - 종료 후에는 시간 수정 불가. 미팅 ID: {}, 상태: AFTER", meetingId);
                return Optional.empty();
            }
            // isRecording 수정 불가
            if (isRecoding != null) {
                log.warn("미팅 수정 실패 - isRecording은 진행 중에만 수정 가능. 미팅 ID: {}, 상태: AFTER", meetingId);
                return Optional.empty();
            }

            if (title != null) meeting.updateTitle(title);
            if (summary != null) meeting.updateSummary(summary);
        }

        log.info("미팅 정보 수정 완료. 미팅 ID: {}, 수정자 ID: {}", meetingId, userId);
        return Optional.of(MeetingResponse.from(meeting));
    }

    // 미팅 삭제
    @Transactional
    public boolean deleteMeeting(Long meetingId, Long userId) {
        Optional<Meeting> optionalMeeting = meetingRepository.findById(meetingId);

        // 미팅을 찾을 수 없을 시 false 반환
        if (optionalMeeting.isEmpty())
            return false;

        Meeting meeting = optionalMeeting.get();

        // 미팅 시작 시 삭제 불가
        if (meeting.getStartTime().isBefore(Instant.now()))
            return false;

        // 팀장/미팅 생성자 권한 확인
        Optional<Team> optionalTeam = teamRepository.findByIdWithLeader(meeting.getTeam().getTeamId());
        boolean isTeamLeader = optionalTeam
                .map(team -> team.getLeader().getUserId().equals(userId))
                .orElse(false);
        if (!meeting.getCreator().getUserId().equals(userId) && !isTeamLeader) {
            return false;
        }

        meetingRepository.deleteById(meetingId);

        log.info("미팅 삭제 완료. 미팅 ID: {}, 삭제자 ID: {}", meetingId, userId);

        return true;
    }

    // 응답
    private MeetingResponse toResponse(Meeting meeting) {
        String creatorName = userRepository.findById(meeting.getCreator().getUserId())
                .map(User::getNickname)
                .orElse("Unknown");
        List<Attendance> attendanceEntities = attendanceRepository.findByMeeting(meeting);

        // Attendance → AttendanceResponse 변환
        List<AttendanceResponse> attendanceList = attendanceEntities.stream()
                .map(att -> AttendanceResponse.builder()
                        .userId(att.getUser().getUserId())
                        .userName(att.getUser().getNickname())
                        .attendanceStatus(att.getAttendanceStatus().name())
                        .build())
                .toList();

        return MeetingResponse.builder()
                .meetingId(meeting.getMeetingId())
                .creatorId(meeting.getCreator().getUserId())
                .creatorName(creatorName)
                .teamId(meeting.getTeam().getTeamId())
                .title(meeting.getTitle())
                .isRecording(meeting.isRecording())
                .meetingStatus(meeting.getMeetingStatus())
                .startTime(meeting.getStartTime())
                .endTime(meeting.getEndTime())
                .createdAt(meeting.getCreatedAt())
                .summary(meeting.getSummary())
                .attendance(attendanceList)
                .build();
    }

    // 응답
    private MeetingListResponse toListResponse(Meeting meeting, List<AttendeeDto> attendees) {
        return MeetingListResponse.builder()
                .meetingId(meeting.getMeetingId())
                .creatorId(meeting.getCreator().getUserId())
                .creatorName(meeting.getCreator().getNickname())
                .teamId(meeting.getTeam().getTeamId())
                .title(meeting.getTitle())
                .meetingStatus(meeting.getMeetingStatus())
                .startTime(meeting.getStartTime())
                .endTime(meeting.getEndTime())
                .createdAt(meeting.getCreatedAt())
                .attendees(attendees)
                .build();
    }
}

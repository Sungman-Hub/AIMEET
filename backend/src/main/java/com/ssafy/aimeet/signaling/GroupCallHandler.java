package com.ssafy.aimeet.signaling;

import java.net.URI;
import java.time.Instant;
import java.util.Optional;
import java.util.concurrent.*;

import com.ssafy.aimeet.meeting.service.MeetingSummaryService;
import org.kurento.client.IceCandidate;
import org.springframework.stereotype.Component;
import org.springframework.web.socket.CloseStatus;
import org.springframework.web.socket.TextMessage;
import org.springframework.web.socket.WebSocketSession;
import org.springframework.web.socket.handler.TextWebSocketHandler;

import com.google.gson.JsonObject;
import com.google.gson.JsonParser;
import com.ssafy.aimeet.attendance.domain.AttendanceLog;
import com.ssafy.aimeet.attendance.repository.AttendanceLogRepository;
import com.ssafy.aimeet.common.security.JwtProvider;
import com.ssafy.aimeet.meeting.domain.Meeting;
import com.ssafy.aimeet.meeting.repository.MeetingRepository;
import com.ssafy.aimeet.user.domain.User;
import com.ssafy.aimeet.user.repository.UserRepository;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import com.ssafy.aimeet.meeting.service.MeetingService;

import io.jsonwebtoken.Claims;
import lombok.extern.slf4j.Slf4j;


// GroupCallHandler
@Slf4j
@Component
@ConditionalOnProperty(name = "kurento.enabled", havingValue = "true", matchIfMissing = false)
public class GroupCallHandler extends TextWebSocketHandler {

    private final MeetingService meetingService;
    private final RoomManager roomManager;
    private final JwtProvider jwtProvider;
    private final UserRepository userRepository;
    private final MeetingRepository meetingRepository;
    private final AttendanceLogRepository attendanceLogRepository;
    private final UserRegistry registry;
    private final MeetingSummaryService meetingsummary;
    // ── 방 별 '지연 종료' 스케줄을 관리
    private final ScheduledExecutorService scheduler = Executors.newScheduledThreadPool(1);
    private final ConcurrentMap<String, ScheduledFuture<?>> delayedClosers = new ConcurrentHashMap<>();
    private static final long CLOSE_GRACE_MS = 10_000L; // 10초 (원하면 설정값으로 빼세요)

    public GroupCallHandler(RoomManager roomManager, JwtProvider jwtProvider, UserRepository userRepository, MeetingRepository meetingRepository, AttendanceLogRepository attendanceLogRepository, UserRegistry registry, MeetingService meetingService, MeetingSummaryService meetingsummary) {
        this.roomManager = roomManager;
        this.jwtProvider = jwtProvider;
        this.userRepository = userRepository;
        this.meetingRepository = meetingRepository;
        this.attendanceLogRepository = attendanceLogRepository;
        this.registry = registry;
        this.meetingService = meetingService;
        this.meetingsummary = meetingsummary;
    }

    @Override
    public void handleTextMessage(WebSocketSession session, TextMessage message) throws Exception {
        JsonObject jsonMessage = JsonParser.parseString(message.getPayload()).getAsJsonObject(); // 받은 메시지는 JSON 문자열이므로 파싱해서 JsonObject로 변환
        String id = jsonMessage.get("id").getAsString(); // 모든 메시지는 "id": "joinRoom" 같은 식으로 기능을 구분하는 키를 가진다.
        final UserSession user = registry.getBySession(session);

        // 클라이언트가 보낸 id 값에 따라 처리할 동작을 분기
        switch (id) {
            case "joinRoom":
                handleJoinRoom(session, jsonMessage);
                break;
            case "onIceCandidate":
                handleIceCandidate(session, jsonMessage, user);
                break;
            case "receiveVideoFrom":
                handleReceiveVideoFrom(session, jsonMessage, user);
                break;
            case "leaveRoom":
                handleLeaveRoom(session, user);
                break;
            case "startRecording":
                handleStartRecording(session, jsonMessage);
                break;
            case "stopRecording":
                handleStopRecording(session, jsonMessage);
                break;
            case "sttControl":   // ⬅️ 추가
                handleSttControl(session, jsonMessage, user);
                break;
            default:
                log.warn("Unknown message ID: {}", id); // 정의되지 않은 메시지가 들어오면 경고를 출력
                break;
        }
    }

    // 사용자가 회의방에 입장할 때 호출
    // Kurento와 연결을 생성하고, SDP offer를 처리해 SDP answer로 응답하는 핵심 동작
    private void handleJoinRoom(WebSocketSession session, JsonObject message) {
        try {
            // 사용자 정보
            //Long userId = (Long) message.get("userId").getAsLong();
            Long userId = (Long) session.getAttributes().get("userId");

            User user = userRepository.findById(userId)
                    .orElseThrow(() -> new IllegalArgumentException("존재하지 않는 사용자"));

            //String userName = user.getNickname(); // nickname으로 통일

            // 회의방 식별
            Long meetingId = message.get("meetingId").getAsLong();
            String roomId = String.valueOf(meetingId);

            // meetingId로 DB에서 회의 정보 가져오기
            Meeting meeting = meetingRepository.findById(meetingId)
                    .orElseThrow(() -> new IllegalArgumentException("존재하지 않는 회의입니다."));

            // 방이 이미 존재하는지 확인
            boolean roomExists = roomManager.hasRoom(roomId);

            // 방이 없는데 내가 회의 생성자가 아니라면 → 생성 거절
            if (!roomExists && !meeting.getCreator().getUserId().equals(userId)) {
                log.warn("방 생성 권한 없음 - userId: {}, creatorId: {}", userId, meeting.getCreator().getUserId());
                JsonObject error = new JsonObject();
                error.addProperty("id", "error");
                error.addProperty("message", "이 회의방을 생성할 권한이 없습니다.");
                session.sendMessage(new TextMessage(error.toString()));
                return;
            } else if (!roomExists && meeting.getCreator().getUserId().equals(userId)) {
                meeting.openNow();
                meetingRepository.save(meeting);
            }

            if (meeting.getCreator().getUserId().equals(userId)) {
                // 혹시 이전에 예약된 지연 종료가 있으면 취소
                cancelDelayedClose(roomId);
            }

            // 방 객체 가져오기 (없으면 생성됨)
            log.warn("유저 " + user.getNickname() + " " + roomId + "에 접속");
            Room room = roomManager.getRoom(roomId);
            final UserSession userSession = room.join(userId.toString(), session);

            registry.register(userSession);

            // 전부 완료 이후 DB에 저장
            attendanceLogRepository.save(
                    AttendanceLog.builder()
                            .meeting(meeting)
                            .user(user)
                            .joinedAt(Instant.now())
                            .build()
            );

        } catch (Exception e) {
            log.error("joinRoom 처리 중 예외 발생", e);
        }
    }

    private void handleIceCandidate(WebSocketSession session, JsonObject jsonMessage, UserSession user) {
        JsonObject candidate = jsonMessage.get("candidate").getAsJsonObject();

        if (user != null) {
            IceCandidate cand = new IceCandidate(candidate.get("candidate").getAsString(),
                    candidate.get("sdpMid").getAsString(), candidate.get("sdpMLineIndex").getAsInt());
            user.addCandidate(cand, session.getAttributes().get("userId").toString());
        }
    }

    @Override
    public void afterConnectionEstablished(WebSocketSession session) throws Exception {
        URI uri = session.getUri();
        if (uri == null) {
            session.close(CloseStatus.BAD_DATA);
            return;
        }

        // 1. 쿼리스트링에서 token 추출
        String query = uri.getQuery(); // ex: token=xxxxx
        String token = null;

        if (query != null) {
            for (String param : query.split("&")) {
                String[] pair = param.split("=");
                if (pair.length == 2 && pair[0].equals("token")) {
                    token = pair[1];
                    break;
                }
            }
        }

        // 2. 토큰이 없거나 유효하지 않으면 연결 종료
        if (token == null || !jwtProvider.validateToken(token)) {
            log.warn("유효하지 않은 토큰으로 WebSocket 연결 시도");
            session.close(CloseStatus.NOT_ACCEPTABLE.withReason("Invalid JWT"));
            return;
        }

        // 3. JWT에서 사용자 정보 꺼내기
        Claims claims = jwtProvider.parseClaims(token);
        Long userId = Long.valueOf(claims.getSubject());
        String email = claims.get("email", String.class);

        // 4. 세션에 사용자 정보 저장
        session.getAttributes().put("userId", userId);
        session.getAttributes().put("email", email);

        log.info("WebSocket 인증 성공 - userId: {}, email: {}", userId, email);
    }

    private void handleReceiveVideoFrom(WebSocketSession session, JsonObject jsonMessage, UserSession user) {
        try {
            final Long senderId = jsonMessage.get("sender").getAsLong();
            final UserSession sender = registry.getByName(senderId.toString());
            final String sdpOffer = jsonMessage.get("sdpOffer").getAsString();
            user.receiveVideoFrom(sender, sdpOffer);

        } catch (Exception e) {
            log.error("receiveVideoFrom 처리 중 예외 발생", e);
        }
    }

    private void handleLeaveRoom(WebSocketSession session, UserSession user) {
        try {
            log.info("user 정상종료, handleLeaveRoom에서는 아무것도 안 함\nuserId: " + user.getName() + ", roomName: " + user.getRoomName());
        } catch (Exception e) {
            log.error("leaveRoom 처리 중 예외 발생", e);
        }

        // 향후 확장 예시...
        // SSE 알림 전송
        // “○○님이 퇴장했습니다” 브로드캐스트
        // 현재 참가자 목록 실시간 갱신 (브라우저에서 제거 등)
    }

    // 클라이언트가 브라우저를 닫거나, 연결이 끊겼을 때 WebSocket 연결이 끊어짐
    // Spring이 자동으로 afterConnectionClosed() 실행
    @Override
    public void afterConnectionClosed(WebSocketSession session, CloseStatus status) throws Exception {
        String name = session.getAttributes().get("userId").toString();
        log.info("name: " + name + " left the session");
        UserSession user = registry.getByName(name);

        if (user != null) {
            user = registry.removeByUserSession(user);
            Room room = roomManager.getRoom(user.getRoomName());

            if (room != null) {
                // 기존 개별 사용자 leftAt 업데이트(⚠️ 기존 로직 유지)
                Long userId = (Long) session.getAttributes().get("userId");
                Long meetingId = Long.parseLong(room.getName());
                Meeting meeting = meetingRepository.findById(meetingId).orElse(null);
                try {
                    userRepository.findById(userId).ifPresent(u ->
                            meetingRepository.findById(meetingId).ifPresent(m ->
                                    attendanceLogRepository.findFirstByMeetingAndUserOrderByJoinedAtDesc(m, u)
                                            .ifPresent(att -> {
                                                att.setLeftAt(Instant.now());
                                                attendanceLogRepository.save(att);
                                                log.debug("출석 로그 leftAt 업데이트 완료 (userId: {}, meetingId: {})", userId, meetingId);
                                            })
                            )
                    );
                } catch (Exception e) {
                    log.warn("leftAt 업데이트 중 예외", e);
                }

                // 방에서 제거 및 리소스 정리(기존)
                room.leave(user);
                user.close();

                // ── ✅ 호스트가 나간 경우: 지연 종료 예약
                try {
                    if (meeting != null) {
                        Long hostId = meeting.getCreator().getUserId();
                        if (String.valueOf(hostId).equals(name)) {
                            // 호스트 퇴장 → 지연 종료 타이머 시작
                            scheduleDelayedClose(room.getName());
                            log.info("호스트 퇴장 감지, {}ms 후 방 종료 스케줄됨(roomId={})", CLOSE_GRACE_MS, room.getName());
                        }
                    }
                } catch (Exception e) {
                    log.warn("호스트 퇴장 확인 중 예외", e);
                }

                // 모든 참가자 나가서 비어 있으면 즉시 방 삭제(기존 동작 유지)
                if (room.getParticipants().isEmpty()) {
                    log.info("{} 방이 비어서 삭제되었습니다.", room.getName());
                    // 지연 종료 스케줄이 있었다면 취소
                    cancelDelayedClose(room.getName());
                    if (meeting != null) {
                        meeting.closeNow();
                        meetingRepository.save(meeting);

                        try {
                            // 종료 시간 업데이트 및 출석 계산
                            User creator = meeting.getCreator();
                            meetingService.endMeeting(meeting.getMeetingId(), creator);
                            meetingsummary.summarizeMeeting(meeting.getMeetingId(), creator);
                        } catch (Exception e) {
                            log.warn("회의 종료/출석 계산 중 오류", e);
                        }
                        log.info("회의 종료 처리 완료(meetingId={})", meetingId);
                    }
                    roomManager.removeRoom(room);
                }
            } else {
                log.warn("퇴장 실패 - 방 찾기 실패");
            }
        }
    }


    private void handleStartRecording(WebSocketSession session, JsonObject message) {
        try {
            Long meetingId = message.get("meetingId").getAsLong();
            String roomId = String.valueOf(meetingId);

            Room room = roomManager.getRoom(roomId);
            if (room == null) {
                log.warn("녹음 시작 요청 실패 - 존재하지 않는 방: {}", roomId);
                return;
            }

            // 호스트 검증
            Long userId = (Long) session.getAttributes().get("userId");
            Meeting meeting = meetingRepository.findById(meetingId)
                    .orElseThrow(() -> new IllegalArgumentException("회의 없음"));
            if (!meeting.getCreator().getUserId().equals(userId)) {
                log.warn("녹음 시작 권한 없음 - 요청자: {}, 호스트: {}", userId, meeting.getCreator().getUserId());
                return;
            }

            // DB에 녹음 상태 업데이트
            meeting.setRecording(true);
            meetingRepository.save(meeting);

            // 회의방 참가자 모두에게 메시지 전송
            JsonObject notify = new JsonObject();
            notify.addProperty("id", "recordingStarted");

            for (UserSession participant : room.getParticipants()) {
                participant.getSession().sendMessage(new TextMessage(notify.toString()));
            }

            log.info("녹음 시작 - 모든 참여자에게 전파 완료");

        } catch (Exception e) {
            log.error("녹음 시작 처리 중 예외 발생", e);
        }
    }

    private void handleStopRecording(WebSocketSession session, JsonObject message) {
        try {
            Long meetingId = message.get("meetingId").getAsLong();
            String roomId = String.valueOf(meetingId);

            Room room = roomManager.getRoom(roomId);
            if (room == null) {
                log.warn("녹음 종료 요청 실패 - 존재하지 않는 방: {}", roomId);
                return;
            }

            // 호스트 검증
            Long userId = (Long) session.getAttributes().get("userId");
            Meeting meeting = meetingRepository.findById(meetingId)
                    .orElseThrow(() -> new IllegalArgumentException("회의 없음"));

            if (!meeting.getCreator().getUserId().equals(userId)) {
                log.warn("녹음 종료 권한 없음 - 요청자: {}, 호스트: {}", userId, meeting.getCreator().getUserId());
                return;
            }

            // DB 상태 갱신
            meeting.setRecording(false);
            meetingRepository.save(meeting);

            // 모든 참여자에게 녹음 종료 메시지 브로드캐스트
            JsonObject notify = new JsonObject();
            notify.addProperty("id", "recordingStopped");

            for (UserSession participant : room.getParticipants()) {
                participant.getSession().sendMessage(new TextMessage(notify.toString()));
            }

            log.info("녹음 종료 - 모든 참여자에게 전파 완료");

        } catch (Exception e) {
            log.error("녹음 종료 처리 중 예외 발생", e);
        }
    }

    private void handleSttControl(WebSocketSession session, JsonObject message, UserSession user) {
        try {
            if (user == null) {
                log.warn("sttControl 실패 - UserSession 없음");
                return;
            }

            String action = message.has("action") ? message.get("action").getAsString() : "";
            if (!"start".equals(action) && !"stop".equals(action)) {
                log.warn("sttControl 실패 - 잘못된 action: {}", action);
                return;
            }

            String roomId = user.getRoomName();
            Room room = roomManager.getRoom(roomId);
            if (room == null) {
                log.warn("sttControl 실패 - 존재하지 않는 방: {}", roomId);
                return;
            }

            // 호스트 검증
            Long requesterId = (Long) session.getAttributes().get("userId");
            Long meetingId = Long.parseLong(roomId);
            Meeting meeting = meetingRepository.findById(meetingId)
                    .orElseThrow(() -> new IllegalArgumentException("회의 없음"));

            if (!meeting.getCreator().getUserId().equals(requesterId)) {
                log.warn("sttControl 권한 없음 - 요청자: {}, 호스트: {}", requesterId, meeting.getCreator().getUserId());
                return;
            }

            // 모두에게 브로드캐스트
            JsonObject notify = new JsonObject();
            notify.addProperty("id", "sttControl");
            notify.addProperty("action", action);              // "start" | "stop"
            notify.addProperty("name", String.valueOf(requesterId)); // 보낸 사람(호스트) 식별자

            for (UserSession participant : room.getParticipants()) {
                participant.getSession().sendMessage(new TextMessage(notify.toString()));
            }

            log.info("sttControl '{}' 전파 완료 - room: {}, from: {}", action, roomId, requesterId);

        } catch (Exception e) {
            log.error("sttControl 처리 중 예외 발생", e);
        }
    }

    // 지연 종료 예약 취소
    private void cancelDelayedClose(String roomId) {
        Optional.ofNullable(delayedClosers.remove(roomId)).ifPresent(f -> f.cancel(false));
    }

    // 호스트 퇴장 시 지연 종료 예약
    private void scheduleDelayedClose(String roomId) {
        cancelDelayedClose(roomId); // 중복 예약 방지
        ScheduledFuture<?> f = scheduler.schedule(() -> {
            try {
                forceCloseRoom(roomId);
            } catch (Exception e) {
                log.error("지연 종료 처리 중 오류 - roomId: {}", roomId, e);
            } finally {
                delayedClosers.remove(roomId);
            }
        }, CLOSE_GRACE_MS, TimeUnit.MILLISECONDS);
        delayedClosers.put(roomId, f);
    }

    // 방 강제 종료(호스트 최종 퇴장 확정 시)
    private void forceCloseRoom(String roomId) {
        Room room = roomManager.getRoom(roomId);
        if (room == null) return; // 이미 제거됨

        Long meetingId = Long.parseLong(roomId);
        Meeting meeting = meetingRepository.findById(meetingId)
                .orElse(null);

        // 참가자 모두 퇴장 처리 + AttendanceLog leftAt 기록
        for (UserSession participant : room.getParticipants()) {
            try {
                WebSocketSession ws = participant.getSession();
                Long uid = (Long) ws.getAttributes().get("userId");

                // Attendance leftAt 업데이트
                userRepository.findById(uid).ifPresent(u ->
                        meetingRepository.findById(meetingId).ifPresent(m ->
                                attendanceLogRepository.findFirstByMeetingAndUserOrderByJoinedAtDesc(m, u)
                                        .ifPresent(log -> {
                                            log.setLeftAt(Instant.now());
                                            attendanceLogRepository.save(log);
                                        })
                        )
                );

                // 브라우저로 “방 종료” 알림 보내고 소켓 닫기(선택)
                JsonObject notify = new JsonObject();
                notify.addProperty("id", "roomClosed");
                ws.sendMessage(new TextMessage(notify.toString()));
            } catch (Exception ignore) {
            }
        }

        // 방 리소스 정리
        for (UserSession participant : room.getParticipants()) {
            try {
                room.leave(participant);
                participant.close();
                registry.removeByUserSession(participant);
            } catch (Exception e) {
                log.warn("강제 종료 중 참가자 정리 실패: {}", participant.getName(), e);
            }
        }

        // 미팅 상태 CLOSE로 갱신
        if (meeting != null) {
            meeting.closeNow();
            meetingRepository.save(meeting);
            try {
                // 종료 시간 업데이트 및 출석 계산
                User creator = meeting.getCreator();
                meetingService.endMeeting(meeting.getMeetingId(), creator);
                meetingsummary.summarizeMeeting(meeting.getMeetingId(), creator);
            } catch (Exception e) {
                log.warn("회의 종료/출석 계산 중 오류", e);
            }
            log.info("회의 종료 처리 완료(meetingId={})", meetingId);
        }

        roomManager.removeRoom(room);
        log.info("방 강제 종료 완료(roomId={})", roomId);
    }


}

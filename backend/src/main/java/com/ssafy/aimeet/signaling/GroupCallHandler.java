package com.ssafy.aimeet.signaling;

import com.google.gson.Gson;
import com.google.gson.JsonArray;
import com.google.gson.JsonObject;
import com.google.gson.JsonParser;
import com.ssafy.aimeet.attendance.domain.AttendanceLog;
import com.ssafy.aimeet.attendance.repository.AttendanceLogRepository;
import com.ssafy.aimeet.common.security.JwtProvider;
import com.ssafy.aimeet.meeting.domain.Meeting;
import com.ssafy.aimeet.meeting.repository.MeetingRepository;
import com.ssafy.aimeet.user.domain.User;
import com.ssafy.aimeet.user.repository.UserRepository;
import io.jsonwebtoken.Claims;
import lombok.extern.slf4j.Slf4j;
import org.kurento.client.HubPort;
import org.kurento.client.IceCandidate;
import org.kurento.client.WebRtcEndpoint;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;
import org.springframework.web.socket.*;
import org.springframework.web.socket.handler.TextWebSocketHandler;

import java.net.URI;
import java.time.Instant;
import java.util.Optional;

@Slf4j
@Component
@ConditionalOnProperty(name = "kurento.enabled", havingValue = "true", matchIfMissing = false)
public class GroupCallHandler extends TextWebSocketHandler {

    private final RoomManager roomManager;
    private final JwtProvider jwtProvider;
    private final UserRepository userRepository;
    private final MeetingRepository meetingRepository;
    private final AttendanceLogRepository attendanceLogRepository;

    public GroupCallHandler(RoomManager roomManager, JwtProvider jwtProvider, UserRepository userRepository, MeetingRepository meetingRepository, AttendanceLogRepository attendanceLogRepository) {
        this.roomManager = roomManager;
        this.jwtProvider = jwtProvider;
        this.userRepository = userRepository;
        this.meetingRepository = meetingRepository;
        this.attendanceLogRepository = attendanceLogRepository;
    }

    @Override
    public void handleTextMessage(WebSocketSession session, TextMessage message) throws Exception {
        JsonObject jsonMessage = JsonParser.parseString(message.getPayload()).getAsJsonObject(); // 받은 메시지는 JSON 문자열이므로 파싱해서 JsonObject로 변환
        String id = jsonMessage.get("id").getAsString(); // 모든 메시지는 "id": "joinRoom" 같은 식으로 기능을 구분하는 키를 가진다.

        // 클라이언트가 보낸 id 값에 따라 처리할 동작을 분기
        switch (id) {
            case "joinRoom":
                handleJoinRoom(session, jsonMessage);
                break;
            case "onIceCandidate":
                handleIceCandidate(session, jsonMessage);
                break;
            case "receiveVideoFrom":
                handleReceiveVideoFrom(session, jsonMessage);
                break;
            case "leaveRoom":
                handleLeaveRoom(session);
                break;
            case "startRecording":
                handleStartRecording(session, jsonMessage);
                break;
            case "stopRecording":
                handleStopRecording(session, jsonMessage);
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
            Long userId = (Long) session.getAttributes().get("userId");

            User user = userRepository.findById(userId)
                    .orElseThrow(() -> new IllegalArgumentException("존재하지 않는 사용자"));

            String userName = user.getNickname(); // nickname으로 통일

            // 회의방 식별
            Long meetingId = message.get("meetingId").getAsLong();
            String roomId = String.valueOf(meetingId);

            // SDP
            String sdpOffer = message.get("sdpOffer").getAsString();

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
            }

            // 방 객체 가져오기 (없으면 생성됨)
            Room room = roomManager.getRoom(roomId);

            // 송신용 WebRtcEndpoint 생성
            WebRtcEndpoint sendEndpoint = new WebRtcEndpoint.Builder(room.getPipeline()).build();

            // ICE candidate 서버 → 클라이언트 전송
            sendEndpoint.addIceCandidateFoundListener(event -> {
                JsonObject iceCandidateMsg = new JsonObject();
                iceCandidateMsg.addProperty("id", "iceCandidate");
                iceCandidateMsg.add("candidate", JsonParser.parseString(
                        new Gson().toJson(event.getCandidate())));
                try {
                    session.sendMessage(new TextMessage(iceCandidateMsg.toString()));
                } catch (Exception e) {
                    log.error("ICE candidate 전송 실패", e);
                }
            });

            // Kurento에게 offer 전달 → answer 생성 (SDP 교환)
            String sdpAnswer = sendEndpoint.processOffer(sdpOffer);

            // 클라이언트에게 SDP answer 전송
            JsonObject response = new JsonObject();
            response.addProperty("id", "startResponse");
            response.addProperty("sdpAnswer", sdpAnswer);
            session.sendMessage(new TextMessage(response.toString()));

            // ICE candidate 수집 시작
            sendEndpoint.gatherCandidates();

            // UserSession 생성 (SFU 구조)
            UserSession userSession = new UserSession(userName, session, sendEndpoint);

            // Room에 참가자 등록 + 상호 연결 수행
            room.join(userSession);

            attendanceLogRepository.save(
                    AttendanceLog.builder()
                            .meeting(meeting)
                            .user(user)
                            .joinedAt(Instant.now())
                            .build()
            );

            log.info("{} 님이 {} 방에 입장했습니다!", userName, roomId);

            // 새 유저에게 기존 참가자 목록 전송
            JsonObject existingMsg = new JsonObject();
            existingMsg.addProperty("id", "existingParticipants");

            JsonArray participants = new JsonArray();
            for (UserSession participant : room.getParticipants().values()) {
                if (!participant.getUserName().equals(userName)) {
                    participants.add(participant.getUserName());
                }
            }
            existingMsg.add("data", participants);
            session.sendMessage(new TextMessage(existingMsg.toString()));

            // 기존 참가자에게 새 유저 알림 브로드캐스트
            JsonObject newUserMsg = new JsonObject();
            newUserMsg.addProperty("id", "newParticipantArrived");
            newUserMsg.addProperty("userName", userName);

            for (UserSession participant : room.getParticipants().values()) {
                if (!participant.getUserName().equals(userName)) {
                    participant.getSession().sendMessage(new TextMessage(newUserMsg.toString()));
                }
            }


        } catch (Exception e) {
            log.error("joinRoom 처리 중 예외 발생", e);
        }
    }

    private void handleIceCandidate(WebSocketSession session, JsonObject message) {
        try {
            // ICE candidate 정보 추출
            JsonObject candidateJson = message.getAsJsonObject("candidate");
            String candidateStr = candidateJson.get("candidate").getAsString();
            String sdpMid = candidateJson.get("sdpMid").getAsString();
            int sdpMLineIndex = candidateJson.get("sdpMLineIndex").getAsInt();

            // IceCandidate 객체 생성
            IceCandidate candidate = new IceCandidate(candidateStr, sdpMid, sdpMLineIndex);

            // 세션 기반으로 유저 찾기
            UserSession user = roomManager.findUserSession(session);
            if (user == null) {
                log.warn("ICE candidate 처리 실패 - UserSession 없음");
                return;
            }

            // ICE가 도착할 대상 구분 (기본: send)
            String target = message.has("target") ? message.get("target").getAsString() : "send";

            if ("send".equals(target)) {
                user.getSendEndpoint().addIceCandidate(candidate);
                log.debug("[ICE] sendEndpoint 등록: {}", user.getUserName());
            } else if ("receive".equals(target)) {
                if (!message.has("senderName")) {
                    log.warn("receive ICE candidate에 senderName 없음");
                    return;
                }
                String senderName = message.get("senderName").getAsString();
                WebRtcEndpoint recvEp = user.getReceiveEndpoint(senderName);
                if (recvEp != null) {
                    recvEp.addIceCandidate(candidate);
                    log.debug("[ICE] receiveEndpoint 등록: {} → from {}", user.getUserName(), senderName);
                } else {
                    log.warn("[ICE] receiveEndpoint 없음: {} → from {}", user.getUserName(), senderName);
                }
            }

        } catch (Exception e) {
            log.error("ICE candidate 처리 중 예외 발생", e);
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

    private void handleReceiveVideoFrom(WebSocketSession session, JsonObject message) {
        try {
            String senderName = message.get("senderName").getAsString();
            String sdpOffer = message.get("sdpOffer").getAsString();

            UserSession receiver = roomManager.findUserSession(session); // 나
            if (receiver == null) {
                log.warn("수신자 세션 없음");
                return;
            }

            WebRtcEndpoint recvEndpoint = receiver.getReceiveEndpoint(senderName);
            if (recvEndpoint == null) {
                log.warn("수신자에게 해당 송신자 Endpoint 없음: {}", senderName);
                return;
            }

            // SDP 교환
            String sdpAnswer = recvEndpoint.processOffer(sdpOffer);

            // ICE 수집 시작
            recvEndpoint.gatherCandidates();

            // 클라이언트에게 SDP answer 전송
            JsonObject response = new JsonObject();
            response.addProperty("id", "receiveVideoAnswer");
            response.addProperty("sdpAnswer", sdpAnswer);
            response.addProperty("senderName", senderName); // optional
            session.sendMessage(new TextMessage(response.toString()));

            log.info("[SDP] {} 가 {} 로부터 영상 수신 설정 완료", receiver.getUserName(), senderName);

        } catch (Exception e) {
            log.error("receiveVideoFrom 처리 중 예외 발생", e);
        }
    }
    
    private void handleLeaveRoom(WebSocketSession session) {
        try {
            // 세션 기반으로 사용자, 방 찾기
            UserSession user = roomManager.findUserSession(session);
            Room room = roomManager.findRoomBySession(session);

            if (user != null && room != null) {
                room.leave(user.getUserName());
                log.info("{} 님이 {} 방에서 퇴장했습니다.", user.getUserName(), room.getRoomId());

                // 출석 로그 left_at 업데이트
                Long userId = (Long) session.getAttributes().get("userId");
                Long meetingId = Long.parseLong(room.getRoomId()); // roomName = meetingId

                Optional<User> userOpt = userRepository.findById(userId);
                Optional<Meeting> meetingOpt = meetingRepository.findById(meetingId);

                if (userOpt.isPresent() && meetingOpt.isPresent()) {
                    attendanceLogRepository.findByMeetingAndUser(meetingOpt.get(), userOpt.get())
                            .ifPresent(attendanceLog -> {
                                attendanceLog.setLeftAt(Instant.now());
                                attendanceLogRepository.save(attendanceLog);
                                log.debug("출석 로그 leftAt 업데이트 완료 (userId: {}, meetingId: {})", userId, meetingId);
                            });
                }

                // 방 비었으면 리소스 해제
                if (room.getParticipants().isEmpty()) {
                    room.close(); // Composite, MediaPipeline 해제
                    roomManager.removeRoom(room.getRoomId());
                    log.info("{} 방이 비어서 삭제되었습니다.", room.getRoomId());
                }
            } else {
                log.warn("퇴장 실패 - 세션 기반 사용자 또는 방 찾기 실패");
            }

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
    public void afterConnectionClosed(WebSocketSession session, CloseStatus status) {
        handleLeaveRoom(session); // 자발적이든 비자발적이든 동일 로직 재사용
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

            for (UserSession participant : room.getParticipants().values()) {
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

            for (UserSession participant : room.getParticipants().values()) {
                participant.getSession().sendMessage(new TextMessage(notify.toString()));
            }

            log.info("녹음 종료 - 모든 참여자에게 전파 완료");

        } catch (Exception e) {
            log.error("녹음 종료 처리 중 예외 발생", e);
        }
    }

}

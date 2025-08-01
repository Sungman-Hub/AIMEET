package com.ssafy.aimeet.signaling;

import com.google.gson.Gson;
import com.google.gson.JsonObject;
import com.google.gson.JsonParser;
import lombok.extern.slf4j.Slf4j;
import org.kurento.client.HubPort;
import org.kurento.client.IceCandidate;
import org.kurento.client.WebRtcEndpoint;
import org.springframework.stereotype.Component;
import org.springframework.web.socket.*;
import org.springframework.web.socket.handler.TextWebSocketHandler;

@Slf4j
@Component
public class GroupCallHandler extends TextWebSocketHandler {

    private final RoomManager roomManager;

    public GroupCallHandler(RoomManager roomManager) {
        this.roomManager = roomManager;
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
            case "leaveRoom":
                handleLeaveRoom(session);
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
            String roomName = message.get("room").getAsString();
            String userName = message.get("name").getAsString();
            String sdpOffer = message.get("sdpOffer").getAsString();

            // 방 객체 가져오기 (없으면 생성됨)
            Room room = roomManager.getRoom(roomName);

            // Kurento용 WebRTC endpoint 생성
            WebRtcEndpoint endpoint = new WebRtcEndpoint.Builder(room.getPipeline()).build();

            // HubPort 생성 및 연결
            HubPort hubPort = new HubPort.Builder(room.getComposite()).build();
            endpoint.connect(hubPort);   // 내 미디어 → 믹서
            hubPort.connect(endpoint);   // 믹서 출력 → 나

            // ICE candidate 서버 → 클라이언트 전송
            endpoint.addIceCandidateFoundListener(event -> {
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
            String sdpAnswer = endpoint.processOffer(sdpOffer);

            // 클라이언트에게 SDP answer 전송
            JsonObject response = new JsonObject();
            response.addProperty("id", "startResponse");
            response.addProperty("sdpAnswer", sdpAnswer);
            session.sendMessage(new TextMessage(response.toString()));

            // ICE candidate 수집 시작
            endpoint.gatherCandidates();

            // 참가자 세션 등록
            UserSession user = new UserSession(userName, session, endpoint, hubPort);
            room.join(user);

            log.info("{} 님이 {} 방에 입장했습니다!", userName, roomName);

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

            // 현재 세션 ID로 참가자 찾기
            UserSession targetUser = null;
            Room targetRoom = null;

            for (Room room : roomManager.getRooms().values()) {
                for (UserSession user : room.getParticipants().values()) {
                    if (user.getSession().getId().equals(session.getId())) {
                        targetUser = user;
                        targetRoom = room;
                        break;
                    }
                }
                if (targetUser != null) break;
            }

            // WebRtcEndpoint에 ICE candidate 추가
            if (targetUser != null) {
                targetUser.addIceCandidate(candidate);
                log.debug("ICE candidate 등록 완료: {}", candidateStr);
            } else {
                log.warn("ICE candidate 처리 실패 - UserSession을 찾을 수 없음");
            }

        } catch (Exception e) {
            log.error("ICE candidate 처리 중 예외 발생", e);
        }
    }

    private void handleLeaveRoom(WebSocketSession session) {
        try {
            String userName = null;
            Room roomToLeave = null;

            // 참가자 탐색 (세션 ID로)
            for (Room room : roomManager.getRooms().values()) {
                for (UserSession user : room.getParticipants().values()) {
                    if (user.getSession().getId().equals(session.getId())) {
                        userName = user.getUserName();
                        roomToLeave = room;
                        break;
                    }
                }
                if (userName != null) break;
            }

            if (roomToLeave != null && userName != null) {
                // 참가자 제거 및 리소스 해제
                roomToLeave.leave(userName);
                log.info("{} 님이 {} 방에서 퇴장했습니다.", userName, roomToLeave.getName());

                // 방에 아무도 안 남으면 방 자체를 제거
                if (roomToLeave.getParticipants().isEmpty()) {
                    roomToLeave.close(); // Composite + MediaPipeline 해제
                    roomManager.removeRoom(roomToLeave.getName());
                    log.info("{} 방이 비어서 삭제되었습니다.", roomToLeave.getName());
                }
            } else {
                log.warn("퇴장 처리 실패: 세션에 해당하는 사용자를 찾지 못함");
            }

        } catch (Exception e) {
            log.error("leaveRoom 처리 중 예외 발생", e);
        }

        // 향후 확장 예시...
        // 퇴장 시 DB에 left_at 저장 (attendance_log.update(...))
        // 알림 전송 (SSE) 또는 다른 참가자에게 퇴장 메시지 전송
    }

}

package com.ssafy.aimeet.signaling;

import lombok.Getter;
import org.kurento.client.IceCandidate;
import org.kurento.client.WebRtcEndpoint;
import org.springframework.web.socket.WebSocketSession;

import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

@Getter
public class UserSession {

    private final String userName;
    private final WebSocketSession session;

    // 송신용 Endpoint (내 비디오/오디오를 전송하는 WebRtcEndpoint)
    private final WebRtcEndpoint sendEndpoint;

    // 다른 사용자별 수신용 Endpoint (그들의 영상/음성을 받기 위한 WebRtcEndpoint)
    private final Map<String, WebRtcEndpoint> receiveEndpoints = new ConcurrentHashMap<>();

    public UserSession(String userName, WebSocketSession session, WebRtcEndpoint sendEndpoint) {
        this.userName = userName;
        this.session = session;
        this.sendEndpoint = sendEndpoint;
    }

    public void addIceCandidate(IceCandidate candidate) {
        sendEndpoint.addIceCandidate(candidate);
    }

    // 수신용 Endpoint 추가
    public void addReceiveEndpoint(String senderName, WebRtcEndpoint endpoint) {
        receiveEndpoints.put(senderName, endpoint);
    }

    // 수신용 Endpoint 조회
    public WebRtcEndpoint getReceiveEndpoint(String senderName) {
        return receiveEndpoints.get(senderName);
    }

    // 자원 해제 (퇴장 시)
    public void release() {
        if (sendEndpoint != null) {
            sendEndpoint.release();
        }
        for (WebRtcEndpoint endpoint : receiveEndpoints.values()) {
            endpoint.release();
        }
        receiveEndpoints.clear();
    }

}

package com.ssafy.aimeet.signaling;

import lombok.Getter;
import org.kurento.client.HubPort;
import org.kurento.client.IceCandidate;
import org.kurento.client.WebRtcEndpoint;
import org.springframework.web.socket.WebSocketSession;

@Getter
public class UserSession {

    private final String userName;
    private final WebSocketSession session;
    private final WebRtcEndpoint endpoint;
    private final HubPort hubPort;

    public UserSession(String userName, WebSocketSession session,
                       WebRtcEndpoint endpoint, HubPort hubPort) {
        this.userName = userName;
        this.session = session;
        this.endpoint = endpoint;
        this.hubPort = hubPort;
    }

    public void addIceCandidate(IceCandidate candidate) {
        endpoint.addIceCandidate(candidate);
    }

    public void release() {
        if (endpoint != null) endpoint.release();
        if (hubPort != null) hubPort.release();
    }
}

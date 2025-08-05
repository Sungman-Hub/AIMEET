package com.ssafy.aimeet.signaling;

import lombok.Getter;
import org.kurento.client.MediaPipeline;
import org.kurento.client.WebRtcEndpoint;
import org.kurento.client.Composite;

import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

@Getter
public class Room {

    private final String roomId;
    private final MediaPipeline pipeline;
    private final Map<String, UserSession> participants = new ConcurrentHashMap<>();

    public Room(String roomId, MediaPipeline pipeline) {
        this.roomId = roomId;
        this.pipeline = pipeline;
    }

    public void join(UserSession newUser) {
        String newUserName = newUser.getUserName();
        participants.put(newUserName, newUser);

        // 기존 사용자와 상호 연결
        for (UserSession existingUser : participants.values()) {
            String existingUserName = existingUser.getUserName();

            if (!existingUserName.equals(newUserName)) {
                // 기존 사용자 → 새 사용자 수신용 Endpoint 생성 및 연결
                WebRtcEndpoint recvFromExisting = new WebRtcEndpoint.Builder(pipeline).build();
                existingUser.getSendEndpoint().connect(recvFromExisting); // 중계
                newUser.addReceiveEndpoint(existingUserName, recvFromExisting); // 저장

                // 새 사용자 → 기존 사용자 수신용 Endpoint 생성 및 연결
                WebRtcEndpoint recvFromNew = new WebRtcEndpoint.Builder(pipeline).build();
                newUser.getSendEndpoint().connect(recvFromNew); // 중계
                existingUser.addReceiveEndpoint(newUserName, recvFromNew); // 저장
            }
        }
    }

    public void leave(String userName) {
        UserSession user = participants.remove(userName);
        if (user != null) {
            user.release();

            // 다른 사용자들의 receiveEndpoint 중에서 이 사용자로부터 받은 것들도 제거
            for (UserSession otherUser : participants.values()) {
                WebRtcEndpoint endpoint = otherUser.getReceiveEndpoint(userName);
                if (endpoint != null) {
                    endpoint.release();
                    otherUser.getReceiveEndpoints().remove(userName);
                }
            }
        }
    }

    public void close() {
        for (UserSession user : participants.values()) {
            user.release();
        }
        participants.clear();
        pipeline.release();
    }

}
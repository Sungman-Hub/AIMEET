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
    private final Composite composite;
    private final Map<String, UserSession> participants = new ConcurrentHashMap<>();

    public Room(String roomId, MediaPipeline pipeline) {
        this.roomId = roomId;
        this.pipeline = pipeline;
        this.composite = new Composite.Builder(pipeline).build(); // 생성 시 같이 생성
    }

    public void join(UserSession user) {
        participants.put(user.getUserName(), user);
    }

    public void leave(String userName) {
        UserSession user = participants.remove(userName);
        if (user != null) {
            user.release();
        }
    }

    public void close() {
        for (UserSession user : participants.values()) {
            user.release();
        }
        participants.clear();
        pipeline.release();
    }

    public Composite getComposite() {
        return composite;
    }
}
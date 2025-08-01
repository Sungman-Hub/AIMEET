package com.ssafy.aimeet.signaling;

import org.kurento.client.KurentoClient;
import org.springframework.stereotype.Component;
import org.springframework.web.socket.WebSocketSession;

import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

@Component
public class RoomManager {

    private final KurentoClient kurentoClient;
    private final Map<String, Room> rooms = new ConcurrentHashMap<>();

    public RoomManager(KurentoClient kurentoClient) {
        this.kurentoClient = kurentoClient;
    }

    public Room getRoom(String roomName) {
        return rooms.computeIfAbsent(roomName, name ->
                new Room(name, kurentoClient.createMediaPipeline()));
    }

    public void removeRoom(String roomName) {
        rooms.remove(roomName);
    }

    public Map<String, Room> getRooms() {
        return rooms;
    }

    public Room findRoomBySession(WebSocketSession session) {
        return rooms.values().stream()
                .filter(room -> room.getParticipants().values().stream()
                        .anyMatch(user -> user.getSession().getId().equals(session.getId())))
                .findFirst()
                .orElse(null);
    }

    public UserSession findUserSession(WebSocketSession session) {
        for (Room room : rooms.values()) {
            for (UserSession user : room.getParticipants().values()) {
                if (user.getSession().getId().equals(session.getId())) {
                    return user;
                }
            }
        }
        return null;
    }

    public boolean hasRoom(String roomName) {
        return rooms.containsKey(roomName);
    }

    // 추후에 findRoomByUserName() 같은 메서드가 필요할 수 있음 (퇴장 처리용)
}
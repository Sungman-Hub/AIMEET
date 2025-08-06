package com.ssafy.aimeet.config;

import com.ssafy.aimeet.signaling.GroupCallHandler;
import lombok.RequiredArgsConstructor;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.socket.config.annotation.*;

@Configuration
@EnableWebSocket
@RequiredArgsConstructor
//@ConditionalOnProperty(name = "kurento.enabled", havingValue = "true", matchIfMissing = false)
public class WebSocketConfig implements WebSocketConfigurer {

    private final GroupCallHandler groupCallHandler;

    @Override
    public void registerWebSocketHandlers(WebSocketHandlerRegistry registry) {
        registry.addHandler(groupCallHandler, "/groupcall") // WebSocket 요청이 /groupcall로 들어오면 groupCallHandler가 처리하게 등록
                .setAllowedOrigins("*");           // CORS 허용 (개발용) (개발 시 OK, 배포 시 제한 필요)
                // .withSockJS();                    // 선택: SockJS fallback 지원 (옵션)
    }
    // 클라이언트에서 WebSocket 연결 요청
    // nst socket = new WebSocket("ws://localhost:8080/groupcall");
}
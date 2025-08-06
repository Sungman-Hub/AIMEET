package com.ssafy.aimeet.config;

import org.kurento.client.KurentoClient;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import com.ssafy.aimeet.signaling.RoomManager;
import com.ssafy.aimeet.signaling.UserRegistry;

@Configuration
public class KurentoClientConfig {

    @Value("${kurento.ws.uri}")
    private String kmsWsUri;

    @Bean
    public UserRegistry registry() {
        return new UserRegistry();
    }

    @Bean
    public RoomManager roomManager() {
        return new RoomManager();
    }

    @Bean
    //@ConditionalOnProperty(name = "kurento.enabled", havingValue = "true", matchIfMissing = false)
    public KurentoClient kurentoClient() {
        return KurentoClient.create(kmsWsUri);
    }
}

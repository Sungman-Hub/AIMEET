package com.ssafy.aimeet.config;

import org.kurento.client.KurentoClient;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class KurentoClientConfig {

    @Value("${kurento.ws.uri:ws://localhost:8888/kurento}")
    private String kmsWsUri;

    @Bean
    @ConditionalOnProperty(name = "kurento.enabled", havingValue = "true", matchIfMissing = false)
    public KurentoClient kurentoClient() {
        return KurentoClient.create(kmsWsUri);
    }
}

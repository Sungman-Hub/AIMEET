package com.ssafy.aimeet.config;

import org.kurento.client.KurentoClient;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class KurentoClientConfig {

    @Value("${kurento.ws.uri}")
    private String kmsWsUri;

    @Bean
    public KurentoClient kurentoClient() {
        return KurentoClient.create(kmsWsUri);
    }
}

package com.ssafy.aimeet;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.data.jpa.repository.config.EnableJpaAuditing;
import org.springframework.scheduling.annotation.EnableScheduling;
import org.springframework.web.socket.config.annotation.EnableWebSocket;

@SpringBootApplication
@EnableJpaAuditing
@EnableScheduling
@EnableWebSocket
public class AimeetApplication {

	public static void main(String[] args) {
		SpringApplication.run(AimeetApplication.class, args);
	}

}

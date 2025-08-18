package com.ssafy.aimeet.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.data.redis.connection.RedisConnectionFactory;
import org.springframework.data.redis.core.RedisTemplate;
import org.springframework.data.redis.serializer.StringRedisSerializer;

@Configuration // 이 클래스는 설정 파일이다!!
public class RedisConfig {

    @Bean // 이 메서드가 리턴하는 객체를 Spring이 관리하는 Bean으로 등록
    public RedisTemplate<String, String> redisTemplate(RedisConnectionFactory connectionFactory) {
        RedisTemplate<String, String> template = new RedisTemplate<>();

        // 키와 값 모두 문자열로 직렬화!!
        template.setKeySerializer(new StringRedisSerializer());
        template.setValueSerializer(new StringRedisSerializer());
        template.setHashKeySerializer(new StringRedisSerializer());
        template.setHashValueSerializer(new StringRedisSerializer());

        template.setConnectionFactory(connectionFactory); // Redis와 연결될 커넥션 설정
        return template;
    }
}

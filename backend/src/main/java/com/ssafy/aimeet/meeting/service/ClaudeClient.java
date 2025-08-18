package com.ssafy.aimeet.meeting.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.reactive.function.client.WebClient;
import reactor.core.publisher.Mono;

import java.util.List;
import java.util.Map;

@Slf4j
@Component
public class ClaudeClient {

    private final WebClient webClient;
    private final ObjectMapper objectMapper;

    public ClaudeClient(@Value("${claude.proxy-url}") String proxyUrl,
                        @Value("${claude.api-key}") String apiKey,
                        ObjectMapper objectMapper) {
        this.objectMapper = objectMapper;
        this.webClient = WebClient.builder()
                .baseUrl(proxyUrl)
                .defaultHeader("x-api-key", apiKey)
                .defaultHeader("anthropic-version", "2023-06-01")
                .defaultHeader("User-Agent", "Mozilla/5.0 (compatible; AimeetClient/1.0)")
                .build();
    }

    public Mono<String> summarize(String instruction, String content) {
        String combinedPrompt = instruction + "\n\n" + content;
        Map<String, Object> requestBody = Map.of(
                "model", "claude-3-7-sonnet-latest",
                "max_tokens", 1024,
                "messages", List.of(
                        Map.of("role", "user", "content", combinedPrompt)
                )
        );

        log.info("Claude 요청 본문: {}", toJsonSafely(requestBody));

        return webClient.post()
                .contentType(MediaType.APPLICATION_JSON)
                .bodyValue(requestBody)
                .retrieve()
                .onStatus(status -> status.isError(), clientResponse ->
                        clientResponse.bodyToMono(String.class).flatMap(errorBody -> {
                            log.error("Claude 요청 실패 - 상태: {}, 응답: {}", clientResponse.statusCode(), errorBody);
                            return Mono.error(new RuntimeException("Claude API 호출 실패"));
                        }))
                .bodyToMono(String.class)
                .map(responseJson -> {
                    log.info("Claude 응답: {}", responseJson);
                    return extractSummary(responseJson);
                });
    }

    private String extractSummary(String responseJson) {
        if (responseJson == null) {
            log.error("Claude 응답이 null입니다. 응답을 받지 못했습니다.");
            throw new RuntimeException("Claude 응답이 null입니다.");
        }

        log.info("Claude 응답: {}", responseJson);

        // Claude 응답 파싱
        try {
            Map<String, Object> responseMap = objectMapper.readValue(responseJson, Map.class);
            Object contentObj = responseMap.get("content");

            if (contentObj instanceof List<?> contentList && !contentList.isEmpty()) {
                Object firstItem = contentList.get(0);
                if (firstItem instanceof Map<?, ?> firstMap && firstMap.get("text") instanceof String summaryText) {
                    return summaryText;
                }
            }

            log.error("Claude 응답 파싱 실패. 응답 전체: {}", responseJson);
            throw new RuntimeException("Claude 응답 형식이 올바르지 않습니다");

        } catch (Exception ex) {
            log.error("Claude 응답 파싱 중 예외 발생. 응답 전체: {}", responseJson, ex);
            throw new RuntimeException("Claude 응답 파싱 실패", ex);
        }
    }

    private String toJsonSafely(Object obj) {
        try {
            return objectMapper.writeValueAsString(obj);
        } catch (Exception e) {
            return "Json 직렬화 실패";
        }
    }
}

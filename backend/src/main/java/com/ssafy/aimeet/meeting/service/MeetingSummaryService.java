package com.ssafy.aimeet.meeting.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.ssafy.aimeet.meeting.domain.Meeting;
import com.ssafy.aimeet.meeting.dto.MeetingResponse;
import com.ssafy.aimeet.meeting.repository.MeetingRepository;
import com.ssafy.aimeet.stt.domain.SttLog;
import com.ssafy.aimeet.stt.repository.STTRepository;
import com.ssafy.aimeet.team.domain.Team;
import com.ssafy.aimeet.team.repository.TeamMemberRepository;
import com.ssafy.aimeet.user.domain.User;
import com.ssafy.aimeet.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import jakarta.annotation.PostConstruct;
import org.springframework.core.io.ClassPathResource;
import java.io.*;
import java.nio.charset.StandardCharsets;
import java.util.*;
import java.util.stream.Collectors;
import scala.collection.JavaConverters;
import org.openkoreantext.processor.OpenKoreanTextProcessorJava;
import org.openkoreantext.processor.tokenizer.KoreanTokenizer.KoreanToken;
import scala.collection.Seq;

@Slf4j
@Service
@RequiredArgsConstructor
public class MeetingSummaryService {

    private final STTRepository sttRepository;
    private final MeetingRepository meetingRepository;
    private final UserRepository userRepository;
    private final TeamMemberRepository teamMemberRepository;
    private final ClaudeClient claudeClient;
    private final ObjectMapper objectMapper;

    private Set<String> koreanStopWords;
    private static final int TOKEN_THRESHOLD = 150_000; // sonnet 3.7 토큰 한도: 20만
    private static final int LOG_MAX_LEN = 100;

    // 불용어 파일 로드
    @PostConstruct
    public void init() {
        koreanStopWords = new HashSet<>();
        try {
            ClassPathResource resource = new ClassPathResource("stopwords-ko.txt");
            try (BufferedReader reader = new BufferedReader(
                    new InputStreamReader(resource.getInputStream(), StandardCharsets.UTF_8))) {
                String line;
                while ((line = reader.readLine()) != null) {
                    koreanStopWords.add(line.trim());
                }
            }
        } catch (Exception e) {
            log.warn("불용어 파일 로딩 실패 - 전처리에서 불용어 제거를 건너뜀");
            koreanStopWords = Collections.emptySet();
        }
    }

    // 품사 기반 불용어 필터링
    public String removeStopWords(String text) {
        if (text == null || text.isBlank()) return text;

        // 1. 정규화
        CharSequence normalized = OpenKoreanTextProcessorJava.normalize(text);

        // 2. 토큰화
        Seq<KoreanToken> tokens = OpenKoreanTextProcessorJava.tokenize(normalized);

        // 3. Scala Seq → Java List로 변환
        List<KoreanToken> tokenList = JavaConverters.seqAsJavaList(tokens);

        // 4. 품사 기반 불용어 필터링
        List<String> cleaned = tokenList.stream()
                .filter(token -> {
                    String pos = token.pos().toString();
                    // 제거할 품사 목록: 조사, 어미, 부호, 특별한 조사, 관형사
                    return !List.of("Josa", "Eomi", "Punctuation", "KoreanParticle", "Determiner").contains(pos);
                })
                .map(KoreanToken::text)
                .collect(Collectors.toList());
        return String.join(" ", cleaned);
    }

    // 정의된 파일 사용해 불용어 필터링
    public String removeStopWordswithFile(String text) {
        if (text == null || text.isBlank()) return text;

        return Arrays.stream(text.split("\\s+"))
                .filter(word -> !koreanStopWords.contains(word))
                .collect(Collectors.joining(" "));
    }

    // 토큰 계산
    public int countTokensUtf8(String text) {
        if (text == null) return 0;
        return text.getBytes(StandardCharsets.UTF_8).length;
    }

    // 토큰 수가 많으면 텍스트 자름
    public String truncateByUtf8TokenLimit(String text, int maxTokens) {
        byte[] utf8Bytes = text.getBytes(StandardCharsets.UTF_8);
        if (utf8Bytes.length <= maxTokens) return text;

        byte[] truncated = Arrays.copyOfRange(utf8Bytes, 0, maxTokens);
        return new String(truncated, StandardCharsets.UTF_8)
                .replaceAll("[^\\p{Print}\\s]", "");
    }

    // 프롬프트 전처리
    public String preprocessForPrompt(String raw) {
        String removed = removeStopWords(raw);
        String cleaned = removeStopWordswithFile(removed);
        String shortened = truncateByUtf8TokenLimit(cleaned, TOKEN_THRESHOLD);
        return shortened;
    }

    @Transactional
    public Optional<MeetingResponse> summarizeMeeting(Long meetingId, User user) {
        log.info("[요약 시작] 회의 ID: {}, 사용자 ID: {}", meetingId, user.getUserId());

        Optional<Meeting> optionalMeeting = meetingRepository.findById(meetingId);
        if (optionalMeeting.isEmpty()) return Optional.empty();
        Meeting meeting = optionalMeeting.get();

        // 팀원 권한 확인
        if (!teamMemberRepository.existsByTeamAndUserAndAccepted(meeting.getTeam(), user)) return Optional.empty();

        // 회의 로그 구성
        List<SttLog> logs = sttRepository.findByMeetingOrderByCreatedAtAsc(meeting);

        // 로그가 없으면 요약하지 않음
        if (logs.isEmpty()) {
            log.warn("로그가 없어 요약하지 않음");
            return Optional.empty();
        }

        StringBuilder logOnlyBuilder = new StringBuilder();
        for (SttLog log : logs) {
            String nickname = userRepository.findById(log.getUser().getUserId())
                    .map(User::getNickname).orElse("알 수 없음");
            logOnlyBuilder.append(nickname).append(": ").append(log.getSttText()).append("\n");
        }

        // STT 로그 길이 체크
        if (logOnlyBuilder.length() < LOG_MAX_LEN) {
            log.warn("STT 로그가 {}자 미만이어서 요약하지 않음 ({}자)", LOG_MAX_LEN, logOnlyBuilder.length());
            return Optional.empty();
        }

        StringBuilder builder = new StringBuilder();
        builder.append("[회의 제목: ").append(meeting.getTitle()).append("]\n")
                .append("[회의 일시: ").append(meeting.getStartTime()).append(" ~ ").append(meeting.getEndTime()).append("]\n")
                .append("[팀 유형: ").append(meeting.getTeam().getCategory()).append("]\n")
                .append("[로그]\n")
                .append(logOnlyBuilder);

        // 프롬프트 구성
        String instruction = """
            당신은 숙련된 회의 요약 전문가입니다. 아래 회의 발언 로그를 요약해 주세요.
           
            - 이 회의 로그는 음성 인식(STT)을 통해 텍스트로 변환된 것으로, 일부 발화 내용이 왜곡되었거나 불완전할 수 있습니다. 전처리 과정에서 문법적으로 완전하지 않거나 연결어가 누락되거나 회의 전체가 아닌 일부만 제공되었을 수 있습니다. 
              이 점을 고려하여 맥락을 고려해 왜곡된 표현을 보완하거나 올바르게 추정하여 요약해 주세요.
            - 의미 없는 감탄사나 반복 표현은 제외하고 핵심만 요약해 주세요.
            - 요약 분량은 1000자 이내로 제한해 주세요.
            - 창작된 내용은 절대 포함하지 마세요.
            - 화자 구분이 의미 있는 경우에는 요약에 각 화자를 명시해 주세요.
            
            요약은 다음 4가지 항목으로 나눠서 작성해 주세요:
            1. 회의 주제 (한 문장)
            2. 주요 논의 (3~5 항목)
            3. 주요 결정사항과 다음 단계
            4. (선택) 회의의 전반적 분위기
            """;

        String meetingText = preprocessForPrompt(builder.toString());

        String tmpTxt = instruction + meetingText;
        int txtLen = countTokensUtf8(tmpTxt);
        log.info("요약 요청 프롬프트 (tokens): {}, {}", txtLen);

        try {
            String summary = claudeClient.summarize(instruction, meetingText).block();
            if (summary == null) return Optional.empty();

            meeting.updateSummary(summary);
            meetingRepository.save(meeting);
            return Optional.of(MeetingResponse.from(meeting));

        } catch (Exception e) {
            log.error("회의 요약 중 오류 발생", e);
            return Optional.empty();
        }
    }
}

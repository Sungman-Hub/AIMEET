package com.ssafy.aimeet.email.service;

import com.ssafy.aimeet.email.dto.EmailRequest;
import jakarta.mail.MessagingException;
import jakarta.mail.internet.MimeMessage;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.stereotype.Service;

@Slf4j
@Service
@RequiredArgsConstructor
public class EmailService {

    private final JavaMailSender mailSender;

    public void sendHtmlMail(EmailRequest request) throws MessagingException {
        try {
            MimeMessage message = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(message, false, "UTF-8");

            helper.setTo(request.getTo());
            helper.setSubject(request.getSubject());
            helper.setText(request.getContent(), true); // true: HTML 메일

            mailSender.send(message);
            log.info("✅ 이메일 전송 성공: {}", request.getTo());

        } catch (MessagingException e) {
            log.error("❌ 이메일 전송 실패: {}", request.getTo(), e);
            throw e;
        }
    }
}
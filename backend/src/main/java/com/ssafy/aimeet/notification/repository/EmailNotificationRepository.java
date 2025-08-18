package com.ssafy.aimeet.notification.repository;

import com.ssafy.aimeet.notification.domain.EmailNotification;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.Instant;
import java.util.List;

public interface EmailNotificationRepository extends JpaRepository<EmailNotification, Long> {

    /**
     * 발송 대상 잡을 한 번에 로드!!!
     * - is_sent = false
     * - notify_time <= :now
     * - retry_count <= :maxRetry
     * - user / meeting / team 을 fetch join 으로 N+1 방지!!!
     * - Pageable 로 배치 크기 제한(예: PageRequest.of(0, 200))
     */
    @Query("""
        select n from EmailNotification n
        join fetch n.user u
        join fetch n.meeting m
        join fetch m.team t
        where n.isSent = false
          and n.notifyTime <= :now
          and n.retryCount <= :maxRetry
        order by n.notifyTime asc
    """)
    List<EmailNotification> findDueWithJoins(@Param("now") Instant now,
                                             @Param("maxRetry") int maxRetry,
                                             Pageable pageable);


    // notify_time 이 현재 시각 이전이고, 아직 전송되지 않은 알림 조회
    List<EmailNotification> findByNotifyTimeBeforeAndIsSentFalse(Instant now);
}

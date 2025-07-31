package com.ssafy.aimeet.stt.repository;

import com.ssafy.aimeet.stt.domain.SttLog;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface STTRepository extends JpaRepository<SttLog, Long> {
}

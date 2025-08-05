// src/pages/SpeechPage.jsx
import React, { useEffect, useRef, useState } from "react";
import api from "../apis/axiosInstance";

const SpeechPage = () => {
  /** ───────────────────────── SpeechRecognition 준비 */
  const SpeechRecognition =
    window.SpeechRecognition || window.webkitSpeechRecognition;

  /** ───────────────────────── 전역 대체 변수들 */
  const recognitionRef = useRef(null);   // (전역) recognition
  const micOnRef       = useRef(false);  // 최신 micOn 값 저장
  const [micOn, setMicOn]       = useState(false);
  const [messages, setMessages] = useState([]); // 인식 로그

  /** ───────────────────────── recognition 설정 */
  useEffect(() => {
    if (!SpeechRecognition) {
      alert("Web Speech API를 지원하지 않는 브라우저입니다.");
      return;
    }

    // 인스턴스 생성
    recognitionRef.current = new SpeechRecognition();
    recognitionRef.current.lang            = "ko-KR";
    recognitionRef.current.interimResults  = false;
    recognitionRef.current.maxAlternatives = 1;
    // recognitionRef.current.continuous      = true; // 연속 인식

    // 결과 이벤트
    recognitionRef.current.onresult = (event) => {
      const transcript = event.results[0][0].transcript;
      console.log(`📝 인식된 내용: ${transcript}`);
      api.post("/stt-logs", { meetingId: 10, sttText: transcript }); // API 전송
      setMessages((prev) => [...prev, transcript]);
    };

    // 오류 이벤트
    recognitionRef.current.onerror = (event) => {
      console.log(`❌ 오류 발생: ${event.error}`);
    };

    // 종료 이벤트 ─ micOn 유지 시 재시작
    recognitionRef.current.onend = () => {
      console.log("onend, micOn =", micOnRef.current);
      if (micOnRef.current) {
        // InvalidStateError 예방을 위한 약간의 지연
        setTimeout(() => recognitionRef.current?.start(), 150);
      } else {
        console.log("🎙 인식 종료");
      }
    };

    // 언마운트 시 정리
    return () => recognitionRef.current?.stop();
  }, [SpeechRecognition]);

  /** ───────────────────────── micOn state → ref 동기화 */
  useEffect(() => {
    micOnRef.current = micOn;
  }, [micOn]);

  /** ───────────────────────── 마이크 토글 */
  const toggleMic = () => {
    if (!recognitionRef.current) return;
    if (micOn) recognitionRef.current.stop();
    else       recognitionRef.current.start();
    setMicOn((prev) => !prev);
  };

  /** ───────────────────────── UI */
  return (
    <div className="min-h-screen flex flex-col items-center justify-center gap-8 p-6">
      {/* 마이크 토글 버튼 */}
      <button
        onClick={toggleMic}
        className={`px-6 py-3 rounded-xl font-semibold text-white transition ${
          micOn ? "bg-red-500" : "bg-green-600"
        }`}
      >
        {micOn ? "마이크 끄기" : "마이크 켜기"}
      </button>

      {/* 인식된 텍스트 출력 영역 */}
      <div className="w-full max-w-xl border rounded-xl shadow p-4 space-y-2">
        {messages.length === 0 ? (
          <p className="text-center text-gray-500">
            아직 인식된 내용이 없습니다.
          </p>
        ) : (
          messages.map((msg, idx) => (
            <p key={idx} className="text-gray-800">
              {msg}
            </p>
          ))
        )}
      </div>
    </div>
  );
};

export default SpeechPage;

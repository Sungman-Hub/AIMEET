// src/components/MicPickerModal.jsx
import { useEffect, useState } from "react";

export default function MicPickerModal({ open, onClose, onConfirm, defaultId }) {
  const [mics, setMics] = useState([]);
  const [sel, setSel] = useState(defaultId || "default");
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!open) return;
    (async () => {
      try {
        // 라벨 노출 위해 1회 권한 요청(이미 허용돼 있으면 즉시 통과)
        try {
          const s = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
          s.getTracks().forEach(t => t.stop());
        } catch {}
        const devices = await navigator.mediaDevices.enumerateDevices();
        const list = devices.filter(d => d.kind === "audioinput");
        setMics(list);
        // 기본값 보정
        if (defaultId && list.some(d => d.deviceId === defaultId)) {
          setSel(defaultId);
        } else if (!defaultId && list[0]) {
          setSel(list[0].deviceId);
        }
      } finally {
        setReady(true);
      }
    })();
  }, [open, defaultId]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50">
      <div className="bg-white rounded-xl shadow-xl p-4 w-[380px]">
        <h3 className="text-lg font-semibold mb-3">마이크 선택</h3>
        <select
          className="w-full border rounded px-3 py-2"
          value={sel}
          onChange={(e) => setSel(e.target.value)}
          disabled={!ready}
        >
          {mics.length === 0 && <option>마이크 없음</option>}
          {mics.map(d => (
            <option key={d.deviceId} value={d.deviceId}>
              {d.label || `마이크 (${d.deviceId.slice(0,6)}…)`}
            </option>
          ))}
        </select>

        <div className="mt-4 flex justify-end gap-2">
          <button className="px-3 py-2 rounded border" onClick={onClose}>취소</button>
          <button
            className="px-3 py-2 rounded bg-blue-600 text-white disabled:opacity-50"
            onClick={() => onConfirm(sel)}
            disabled={!ready || mics.length === 0}
          >
            적용하고 켜기
          </button>
        </div>
      </div>
    </div>
  );
}

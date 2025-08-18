import React, { useEffect, useRef, useState } from "react";
import axios from "@/apis/axiosInstance";
import { Paperclip, Upload, Trash2, Loader2, Download } from "lucide-react";
import { Button } from "@/components/Button";

const ALLOWED_EXT = new Set([
  "jpg",
  "jpeg",
  "png",
  "pdf",
  "docx",
  "pptx",
  "xlsx",
  "zip",
  "txt",
  "csv",
  "mp4",
  "mp3",
]);
const MAX_FILE_MB = 50;
const MAX_FILE_BYTES = MAX_FILE_MB * 1024 * 1024;

const MAX_FILES_PER_BATCH = 5; // 한 번에 올릴 수 있는 파일 수
const MAX_TOTAL_FILES_HINT = 15; // 업로드 가능한 파일 상한

export default function MeetingFilesPanel({
  meetingId,
  teamId,
  currentUserId,
  meetingCreatorId,
  canUpload = false,
  className = "",
}) {
  const [files, setFiles] = useState([]);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [uploadError, setUploadError] = useState("");
  const [teamLeaderId, setTeamLeaderId] = useState(null);
  const fileInputRef = useRef(null);
  const isFileLimitReached = files.length >= MAX_TOTAL_FILES_HINT;

  // 이미지 매직 넘버 확인 함수
  async function sniffImageType(file) {
    const buf = new Uint8Array(await file.slice(0, 16).arrayBuffer());
    // JPEG: FF D8 FF
    if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return "jpeg";
    // PNG: 89 50 4E 47 0D 0A 1A 0A
    if (
      buf[0] === 0x89 &&
      buf[1] === 0x50 &&
      buf[2] === 0x4e &&
      buf[3] === 0x47 &&
      buf[4] === 0x0d &&
      buf[5] === 0x0a &&
      buf[6] === 0x1a &&
      buf[7] === 0x0a
    )
      return "png";
    // GIF: "GIF87a" or "GIF89a"
    if (
      buf[0] === 0x47 &&
      buf[1] === 0x49 &&
      buf[2] === 0x46 &&
      buf[3] === 0x38 &&
      (buf[4] === 0x39 || buf[4] === 0x37) &&
      buf[5] === 0x61
    )
      return "gif";
    // WebP: "RIFF" .... "WEBP"
    if (
      buf[0] === 0x52 &&
      buf[1] === 0x49 &&
      buf[2] === 0x46 &&
      buf[3] === 0x46 &&
      buf[8] === 0x57 &&
      buf[9] === 0x45 &&
      buf[10] === 0x42 &&
      buf[11] === 0x50
    )
      return "webp";
    return null;
  }

  // ── 공통 slice 헬퍼
  const readBytes = async (file, start, len) =>
    new Uint8Array(await file.slice(start, start + len).arrayBuffer());

  // ── PDF: "%PDF-" (25 50 44 46 2D)
  async function isPDF(file) {
    const b = await readBytes(file, 0, 5);
    return (
      b[0] === 0x25 &&
      b[1] === 0x50 &&
      b[2] === 0x44 &&
      b[3] === 0x46 &&
      b[4] === 0x2d
    );
  }

  // ── ZIP 컨테이너: "PK\x03\x04"
  async function isZIP(file) {
    const b = await readBytes(file, 0, 4);
    return b[0] === 0x50 && b[1] === 0x4b && b[2] === 0x03 && b[3] === 0x04;
  }

  // ── OOXML(Office) 계열은 ZIP 컨테이너여야 함 (docx/pptx/xlsx)
  async function isDocx(file) {
    return isZIP(file);
  }
  async function isPptx(file) {
    return isZIP(file);
  }
  async function isXlsx(file) {
    return isZIP(file);
  }

  // ── MP4(ISO BMFF): offset 4~8에 'ftyp'
  async function isMP4(file) {
    if (file.size < 12) return false;
    const b = await readBytes(file, 4, 4);
    return b[0] === 0x66 && b[1] === 0x74 && b[2] === 0x79 && b[3] === 0x70; // 'ftyp'
  }

  // ── MP3: "ID3" 태그(앞 3바이트) 또는 프레임 싱크 0xFFEx
  async function isMP3(file) {
    const b = await readBytes(file, 0, 10);
    const id3 = b[0] === 0x49 && b[1] === 0x44 && b[2] === 0x33; // "ID3"
    const frameSync = b.length >= 2 && b[0] === 0xff && (b[1] & 0xe0) === 0xe0;
    return id3 || frameSync;
  }

  // ── TXT/CSV: 텍스트 유사성 휴리스틱 (앞부분에서 제어문자/널바이트가 거의 없어야 함)
  async function looksLikeCSV(file) {
    const sampleLen = Math.min(4096, file.size);
    const b = await readBytes(file, 0, sampleLen);
    let nonPrintable = 0,
      zeroBytes = 0;
    for (let i = 0; i < b.length; i++) {
      const v = b[i];
      if (v === 0x00) zeroBytes++;
      // 허용: \t(9), \n(10), \r(13)
      const printable =
        (v >= 0x20 && v <= 0x7e) || v === 0x09 || v === 0x0a || v === 0x0d;
      if (!printable) nonPrintable++;
    }
    // 널바이트가 있거나, 비인쇄 문자가 20% 이상이면 바이너리로 간주
    if (zeroBytes > 0) return false;
    return nonPrintable / (b.length || 1) < 0.2;
  }

  async function looksLikeText(file) {
    // 0) 간단 MIME 힌트
    const t = file.type || "";
    const likelyTextTypes = [
      /^text\//,
      /^application\/(json|xml|javascript|x-javascript|x-www-form-urlencoded)$/i,
    ];
    if (likelyTextTypes.some((rx) => rx.test(t))) return true;
    if (/^image\/|^audio\/|^video\//i.test(t)) return false;

    // 1) 샘플 읽기
    const sampleLen = Math.min(8192, file.size);
    const sample = new Uint8Array(await file.slice(0, sampleLen).arrayBuffer());
    if (sample.length === 0) return true; // 빈 파일은 텍스트로 간주

    // 2) 매직 넘버(대표 바이너리들 빠르게 컷)
    const startsWith = (...bytes) => bytes.every((b, i) => sample[i] === b);
    if (
      startsWith(0x25, 0x50, 0x44, 0x46) || // %PDF
      startsWith(0x50, 0x4b, 0x03, 0x04) || // PK.. (ZIP/docx/xlsx)
      startsWith(0x50, 0x4b, 0x05, 0x06) || // PK.. (empty ZIP)
      startsWith(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a) || // PNG
      startsWith(0xff, 0xd8, 0xff) || // JPEG
      startsWith(0x47, 0x49, 0x46, 0x38, 0x37, 0x61) || // GIF87a
      startsWith(0x47, 0x49, 0x46, 0x38, 0x39, 0x61) || // GIF89a
      startsWith(0x4d, 0x5a) // MZ (exe)
    )
      return false;

    // 3) BOM 처리
    // UTF-8 BOM
    if (startsWith(0xef, 0xbb, 0xbf)) return true;
    // UTF-16 BE/LE BOM
    if (startsWith(0xfe, 0xff)) {
      try {
        new TextDecoder("utf-16be", { fatal: true }).decode(sample);
        return true;
      } catch {}
    }
    if (startsWith(0xff, 0xfe)) {
      try {
        new TextDecoder("utf-16le", { fatal: true }).decode(sample);
        return true;
      } catch {}
    }

    // 4) UTF-8 엄격 디코드 시도 (대부분의 텍스트 파일 커버)
    try {
      new TextDecoder("utf-8", { fatal: true }).decode(sample);
      return true;
    } catch {
      // 계속 진행: 휴리스틱
    }

    // 5) 휴리스틱: 제어문자/널바이트/UTF-16 패턴
    let zeroBytes = 0,
      controlBytes = 0;
    for (let i = 0; i < sample.length; i++) {
      const v = sample[i];
      if (v === 0x00) zeroBytes++;
      // 허용: 탭(9), 개행(10), 캐리지리턴(13)
      const printable =
        (v >= 0x20 && v <= 0x7e) || v === 0x09 || v === 0x0a || v === 0x0d;
      if (!printable) controlBytes++;
    }

    // UTF-16 추정: 동일 홀짝 위치에 0x00이 많이 분포
    const zerosEven = countZerosAtParity(sample, 0);
    const zerosOdd = countZerosAtParity(sample, 1);
    const zeroRate = zeroBytes / sample.length;

    // 널이 많고(>25%), 짝/홀중 한쪽에 편중되면 UTF-16 텍스트로 간주
    if (
      zeroRate > 0.25 &&
      (zerosEven > zeroBytes * 0.8 || zerosOdd > zeroBytes * 0.8)
    ) {
      return true;
    }

    // 널이 아주 많으면 바이너리일 확률↑
    if (zeroBytes > sample.length * 0.3) return false;

    // 제어문자 비율로 최종 판단 (여유있게 20% 기준)
    const controlRate = controlBytes / sample.length;
    return controlRate < 0.2;

    function countZerosAtParity(bytes, parity) {
      let c = 0;
      for (let i = parity; i < bytes.length; i += 2) if (bytes[i] === 0x00) c++;
      return c;
    }
  }
  const extValidators = {
    pdf: isPDF,
    docx: isDocx,
    pptx: isPptx,
    xlsx: isXlsx,
    zip: isZIP,
    mp4: isMP4,
    mp3: isMP3,
    txt: looksLikeText,
    csv: looksLikeText,
  };

  const prettyExt = (e) => e.toUpperCase();

  const fetchFiles = async () => {
    if (!meetingId) return;
    setLoading(true);
    setError("");
    try {
      const { data } = await axios.get(`/meeting-files/${meetingId}`);
      setFiles(Array.isArray(data) ? data : []);
    } catch (e) {
      console.error(e);
      setError("파일 목록을 불러오지 못했습니다.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let ignore = false;
    const run = async () => {
      if (!teamId) return;
      try {
        const { data } = await axios.get(`/teams/${teamId}`);
        if (!ignore) {
          const leaderId = data?.leader_id ?? data?.leaderId ?? null;
          if (leaderId) setTeamLeaderId(leaderId);
        }
      } catch (e) {
        console.warn("[MeetingFilesPanel] 팀장 정보 조회 실패:", e?.message);
      }
    };
    run();
    return () => (ignore = true);
  }, [teamId]);

  useEffect(() => {
    fetchFiles();
  }, [meetingId]);

  const validateFile = async (file) => {
    const name = file.name || "";
    const ext = name.includes(".") ? name.split(".").pop().toLowerCase() : "";
    if (!ALLOWED_EXT.has(ext)) return `허용되지 않은 확장자입니다: ${ext}`;
    if (file.size > MAX_FILE_BYTES)
      return `파일 크기 초과: ${MAX_FILE_MB}MB 이하만 업로드 가능합니다.`;
    // 이미지 계열이면 매직 넘버로 실제 포맷 확인
    const imageExts = ["jpg", "jpeg", "png", "gif", "webp"];
    if (imageExts.includes(ext)) {
      const detected = await sniffImageType(file);
      if (!detected || !imageExts.includes(detected)) {
        return `이미지 파일이 손상되었거나 올바른 형식이 아닙니다. (${ext})`;
      }
    }
    // 비이미지면 포맷별 스니핑/휴리스틱
    const fn = extValidators[ext];
    if (typeof fn === "function") {
      const ok = await fn(file);
      if (!ok) {
        return `${prettyExt(
          ext
        )} 형식으로 보이지 않습니다. 파일이 손상되었거나 확장자만 바뀐 파일일 수 있어요.`;
      }
    }
    return null;
  };

  const openPicker = () => fileInputRef.current?.click();

  const onFileInputChange = async (e) => {
    const list = Array.from(e.target.files || []);
    e.target.value = "";
    if (!list.length) return;
    await uploadFiles(list);
  };

  const onDrop = async (e) => {
    e.preventDefault();
    const list = Array.from(e.dataTransfer.files || []);
    if (!list.length) return;
    await uploadFiles(list);
  };
  const onDragOver = (e) => e.preventDefault();

  const uploadFiles = async (list) => {
    if (!canUpload) return;

    // 개수 제한
    if (list.length > MAX_FILES_PER_BATCH) {
      setUploadError(
        `한 번에 최대 ${MAX_FILES_PER_BATCH}개까지 업로드할 수 있습니다.`
      );
      return;
    }

    setUploadError("");
    const results = await Promise.all(list.map(validateFile));
    const firstError = results.find((msg) => !!msg);
    if (firstError) {
      setUploadError(firstError);
      return;
    }

    const form = new FormData();
    form.append("meetingId", String(meetingId));
    list.forEach((f) => form.append("files", f));

    setUploading(true);
    setUploadError("");
    try {
      await axios.post(`/meeting-files`, form, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      await fetchFiles();
    } catch (e) {
      console.error(e);
      setUploadError("업로드에 실패했습니다. 권한/형식/용량을 확인해주세요.");
    } finally {
      setUploading(false);
    }
  };

  const removeFile = async (fileId) => {
    if (!confirm("이 파일을 삭제할까요?")) return;
    try {
      await axios.delete(`/meeting-files/${fileId}`);
      await fetchFiles();
    } catch (e) {
      console.error(e);
      alert("삭제 권한이 없거나 삭제에 실패했습니다.");
    }
  };

  const downloadWithCookie = async (fileId, fileName = "download") => {
    const res = await axios.get(`/meeting-files/${fileId}/download`, {
      responseType: "blob",
      withCredentials: true,
    });
    const blob = res.data;
    const blobUrl = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = blobUrl;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(blobUrl);
  };

  const canDeleteFor = (f) => {
    const uploaderId = f.user_id ?? null;

    // 업로더 / 미팅 생성자 / 팀장
    if (!currentUserId) return false;
    if (currentUserId === uploaderId) return true;
    if (currentUserId === meetingCreatorId) return true;
    if (teamLeaderId && currentUserId === teamLeaderId) return true;
    return false;
  };

  return (
    <div className={`mt-6 ${className}`}>
      <div className="flex items-center justify-between mb-2">
        <h3 className="text-sm font-semibold text-gray-700">사전 자료</h3>
        {canUpload && !isFileLimitReached && (
          <div className="flex items-center gap-2">
            <Button
              size="sm"
              variant="outline"
              onClick={openPicker}
              disabled={uploading}
            >
              <Upload className="w-4 h-4 mr-1" />
              파일 업로드
            </Button>
            <input
              ref={fileInputRef}
              type="file"
              multiple
              onChange={onFileInputChange}
              className="hidden"
            />
          </div>
        )}
      </div>

      {/* 드래그&드롭 박스 */}
      {canUpload && !isFileLimitReached && (
        <div
          onDrop={onDrop}
          onDragOver={onDragOver}
          className="rounded-lg border border-dashed border-gray-300 p-3 text-xs text-gray-500 bg-white hover:bg-gray-50 transition-colors"
        >
          파일을 업로드하세요.
          <div className="mt-1">
            허용 확장자: jpg, jpeg, png, pdf, docx, pptx, xlsx, zip, txt, csv,
            mp4, mp3 / {MAX_FILE_MB}MB 이하
          </div>
          {uploading && (
            <div className="mt-2 inline-flex items-center text-gray-600">
              <Loader2 className="w-4 h-4 animate-spin mr-1" />
              업로드 중…
            </div>
          )}
          {uploadError && (
            <div className="mt-2 rounded-md border border-rose-200 bg-rose-50 px-2 py-1 text-rose-600">
              {uploadError}
            </div>
          )}
        </div>
      )}

      {/* 목록 */}
      <div className="mt-3 max-h-64 overflow-auto custom-scroll">
        {loading ? (
          <div className="text-sm text-gray-500">목록 불러오는 중…</div>
        ) : files.length === 0 ? (
          <div className="text-sm text-gray-400">
            업로드된 사전 자료가 없습니다.
          </div>
        ) : (
          <ul className="space-y-2">
            {files.map((f) => {
              const fileId = f.file_id;
              const name = f.file_name ?? "파일";
              const uploadTime = f.upload_time
                ? new Date(f.upload_time).toLocaleString()
                : "";
              return (
                <li
                  key={fileId}
                  className="flex items-center justify-between rounded-lg border bg-white px-3 py-2"
                >
                  <div className="min-w-0 flex items-center gap-2">
                    <Paperclip className="w-4 h-4 text-purple-600 shrink-0" />
                    <div className="min-w-0">
                      <div className="truncate text-sm text-gray-800">
                        {name}
                      </div>
                      <div className="text-[11px] text-gray-500">
                        {uploadTime && `${uploadTime}`}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <button
                      onClick={() => downloadWithCookie(fileId, name)}
                      className="text-xs text-purple-700 hover:underline bg-white"
                    >
                      <Download className="w-4 h-4 mr-1" />
                    </button>
                    {canDeleteFor(f) && (
                      <button
                        className="p-1 rounded hover:bg-gray-100 bg-white"
                        title="삭제"
                        onClick={() => removeFile(fileId)}
                      >
                        <Trash2 className="w-4 h-4 text-gray-500" />
                      </button>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
        {error && (
          <div className="mt-2 rounded-md border border-rose-200 bg-rose-50 px-2 py-1 text-rose-600">
            {error}
          </div>
        )}
      </div>

      {isFileLimitReached && (
        <div className="mt-2 text-[11px] text-rose-600">
          최대 {MAX_TOTAL_FILES_HINT}개의 파일까지만 업로드할 수 있습니다.
        </div>
      )}
    </div>
  );
}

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
        console.warn(
          "[MeetingFilesPanel] 팀장 정보 조회 실패(옵션):",
          e?.message
        );
      }
    };
    run();
    return () => (ignore = true);
  }, [teamId]);

  useEffect(() => {
    fetchFiles();
  }, [meetingId]);

  const validateFile = (file) => {
    const name = file.name || "";
    const ext = name.includes(".") ? name.split(".").pop().toLowerCase() : "";
    if (!ALLOWED_EXT.has(ext)) return `허용되지 않은 확장자입니다: ${ext}`;
    if (file.size > MAX_FILE_BYTES)
      return `파일 크기 초과: ${MAX_FILE_MB}MB 이하만 업로드 가능합니다.`;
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
    const bad = list.map(validateFile).filter(Boolean);
    if (bad.length) {
      setUploadError(bad[0]);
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

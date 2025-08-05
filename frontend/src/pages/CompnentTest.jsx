import { useRef } from "react";
import { useGroupCall } from "../hooks/useGroupCall";
export default function GroupRoom() {
  const localRef  = useRef(null);
  const { join, remotes } = useGroupCall("team-1", "june");

  return (
    <div className="grid grid-cols-3 gap-4 p-6">
      <video ref={localRef} autoPlay playsInline muted
             className="rounded shadow col-span-1" />
      <button onClick={()=>join(localRef.current)}
              className="col-span-2 bg-purple-600 text-white px-4 py-2 rounded">
        회의 입장
      </button>

      {/* 원격 참가자 비디오 */}
      {remotes.map(r => (
        <video key={r.name} ref={r.ref} autoPlay playsInline
               className="rounded col-span-1" />
      ))}
    </div>
  );
}

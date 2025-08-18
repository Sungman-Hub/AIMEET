import * as WebRtcPeer from './WebRtcPeer.esm.js';   // ②

// ③ 외부에서   import { WebRtcPeer } …   가능
export { WebRtcPeer };
// ③ 외부에서   import kurentoUtils from …  가능
export default { WebRtcPeer };
/*
 * (C) Copyright 2014 Kurento (http://kurento.org/)
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 *
 */

// 브라우저, 서버 간 웹 소캣 채널 생성
var ws = new WebSocket("wss://" + location.host + "/groupcall");
// 참가자 별 객체를 보관하는 해시 맵
var participants = {};
var name;

// 브라우저 탭이 닫히면 ws 깔끔하게 종료
window.onbeforeunload = function () {
  ws.close();
};

// 웹소켓으로 들어오는 메시지 처리
ws.onmessage = function (message) {
  var parsedMessage = JSON.parse(message.data);
  console.info("Received message: " + message.data);

  switch (parsedMessage.id) {
    // 이미 있던 참가자 목록
    case "existingParticipants":
      onExistingParticipants(parsedMessage);
      break;
    // 새 사람이 들어옴
    case "newParticipantArrived":
      onNewParticipant(parsedMessage);
      break;
    // 누군가 퇴장
    case "participantLeft":
      onParticipantLeft(parsedMessage);
      break;
    // WebRTC SDP 답변 수신
    case "receiveVideoAnswer":
      receiveVideoResponse(parsedMessage);
      break;
    // 서버가 받은 ICE 후보 전달
    case "iceCandidate":
      participants[parsedMessage.name].rtcPeer.addIceCandidate(
        parsedMessage.candidate,
        function (error) {
          if (error) {
            console.error("Error adding candidate: " + error);
            return;
          }
        }
      );
      break;
    default:
      console.error("Unrecognized message", parsedMessage);
  }
};

// 방 참가
function register() {
  // 닉네임, 방이름 입력 후 Join 버튼 클릭
  name = document.getElementById("name").value;
  var room = document.getElementById("roomName").value;

  document.getElementById("room-header").innerText = "ROOM " + room;
  document.getElementById("join").style.display = "none";
  document.getElementById("room").style.display = "block";

  var message = {
    id: "joinRoom",
    name: name,
    room: room,
  };
  sendMessage(message);
}

function onNewParticipant(request) {
  receiveVideo(request.name);
}

function receiveVideoResponse(result) {
  participants[result.name].rtcPeer.processAnswer(
    result.sdpAnswer,
    function (error) {
      if (error) return console.error(error);
    }
  );
}

function callResponse(message) {
  if (message.response != "accepted") {
    console.info("Call not accepted by peer. Closing call");
    stop();
  } else {
    webRtcPeer.processAnswer(message.sdpAnswer, function (error) {
      if (error) return console.error(error);
    });
  }
}

function onExistingParticipants(msg) {
  var constraints = {
    audio: true,
    video: {
      mandatory: {
        maxWidth: 320,
        maxFrameRate: 15,
        minFrameRate: 15,
      },
    },
  };
  console.log(name + " registered in room " + room);
  // 나 자신
  var participant = new Participant(name);
  participants[name] = participant;
  var video = participant.getVideoElement();

  var options = {
    localVideo: video,
    mediaConstraints: constraints,
    onicecandidate: participant.onIceCandidate.bind(participant),
  };
  participant.rtcPeer = new kurentoUtils.WebRtcPeer.WebRtcPeerSendonly(
    options,
    function (error) {
      if (error) {
        return console.error(error);
      }
      this.generateOffer(participant.offerToReceiveVideo.bind(participant));
    }
  );

  msg.data.forEach(receiveVideo);
}

function leaveRoom() {
  sendMessage({
    id: "leaveRoom",
  });

  for (var key in participants) {
    participants[key].dispose();
  }

  document.getElementById("join").style.display = "block";
  document.getElementById("room").style.display = "none";

  ws.close();
}

function receiveVideo(sender) {
  var participant = new Participant(sender);
  participants[sender] = participant;
  var video = participant.getVideoElement();

  var options = {
    remoteVideo: video,
    onicecandidate: participant.onIceCandidate.bind(participant),
  };

  participant.rtcPeer = new kurentoUtils.WebRtcPeer.WebRtcPeerRecvonly(
    options,
    function (error) {
      if (error) {
        return console.error(error);
      }
      this.generateOffer(participant.offerToReceiveVideo.bind(participant));
    }
  );
}

function onParticipantLeft(request) {
  console.log("Participant " + request.name + " left");
  var participant = participants[request.name];
  participant.dispose();
  delete participants[request.name];
}

function sendMessage(message) {
  var jsonMessage = JSON.stringify(message);
  console.log("Sending message: " + jsonMessage);
  ws.send(jsonMessage);
}

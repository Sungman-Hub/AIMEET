# WebRTC-ALL

### 구성도

![AIMeet-architect.drawio.png](readme-image/AIMeet-architect.drawio.png)

(Deprecated)

### 상세 설정 값

(Docker Container)

- MySQL

    - mysql:latest
	
- Kurento Media Server

    - kurento/kurento-media-server:latest
	
- Tomcat (Test Server)

    - tomcat:latest
	
- Jenkins

    - jenkins/jenkins:jdk17
	
- Frontend

    - 배포파일 구성: node:latest
	- Nginx: nginx:latest
	
- backend

	- amazoncorretto:17

### EC2에 Docker 배포 및 컨테이너 구성

- Docker 설치
    
    참고: https://docs.docker.com/engine/install/ubuntu/
    
    - Conflicting packages 제거
    
    ```bash
    for pkg in docker.io docker-doc docker-compose docker-compose-v2 podman-docker containerd runc; do sudo apt-get remove $pkg; done
    ```
    
    - Docker의 apt repository 설정
    
    ```bash
    # Add Docker's official GPG key:
    sudo apt-get update
    sudo apt-get install ca-certificates curl
    sudo install -m 0755 -d /etc/apt/keyrings
    sudo curl -fsSL https://download.docker.com/linux/ubuntu/gpg -o /etc/apt/keyrings/docker.asc
    sudo chmod a+r /etc/apt/keyrings/docker.asc
    
    # Add the repository to Apt sources:
    echo \
      "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.asc] https://download.docker.com/linux/ubuntu \
      $(. /etc/os-release && echo "${UBUNTU_CODENAME:-$VERSION_CODENAME}") stable" | \
      sudo tee /etc/apt/sources.list.d/docker.list > /dev/null
    sudo apt-get update
    ```
    
    - Docker 패키지 설치
    
    ```bash
    sudo apt-get install docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
    ```
    
    - 설치 확인
    
    ```bash
    sudo docker run hello-world
    ```
    
- MySQL 컨테이너 배포
    - EC2 방화벽 설정
    
    ```bash
    sudo iptables -I DOCKER-USER -s {Client IP/MASK} -p tcp --dport 3306 -j RETURN
    ```
    
    - MySQL 컨테이너 구성 (CLI)
    
    ```bash
    sudo docker run --name aimeet-mysql -e MYSQL_ROOT_PASSWORD=<password> -d -p 3306:3306 mysql:latest
    ```
    
- Kurento Media Server 배포
    - EC2 방화벽 설정
    
    ```bash
    sudo iptables -I DOCKER-USER -p tcp --dport 8888 -j RETURN
    ```
    
    - KMS 컨테이너 구성 (CLI)
    
    ```bash
    sudo docker run -d -it --name aimeet-kms -p 8888:8888/tcp -p 50000-50500:50000-50500/udp -e KMS_MIN_PORT=50000 -e KMS_MAX_PORT=50500 kurento/kurento-media-server
    ```
    
- Test Tomcat 컨테이너 배포    
    - EC2 방화벽 설정
    
    ```bash
    sudo iptables -I DOCKER-USER -s {Client IP/MASK} -p tcp --dport 5443 -j RETURN
    ```
    
    - 테스트 JRE 컨테이너 구성
    
    ```bash
    sudo docker run -t -d --name aimeet-test-backend --privileged -p 23122:22 -p 5443:5443 ubuntu
    ```
    
    - KMS 컨테이너 구성 (CLI)
    
    ```bash
    sudo docker run -d --name aimeet-tomcat -p 5443:5443 tomcat
    ```
    
- Redis 컨테이너 배포
    - EC2 방화벽 설정
    
    ```bash
    sudo iptables -I DOCKER-USER -s {Client IP/MASK} -p tcp --dport 6379 -j RETURN
    ```
    
    - MySQL 컨테이너 구성 (CLI)
    
    ```bash
    sudo docker run -it -d --name aimeet-redis -p 6379:6379 redis
    
    sudo docker run -d --name aimeet-redis -p 6379:6379 \
         -v /root/redis/redis.conf:/redis.conf \
         redis redis-server /redis.conf
    ```
    
- Jenkins 컨테이너
    
    설정 참고: https://choco-one.tistory.com/6
    
    - EC2 방화벽 설정
    
    ```
    sudo iptables -I DOCKER-USER -p tcp --dport 8887 -j RETURN
    
    ### GitLab등에서도 접속할 수 있어야 함
    ```
    
    - Jenkins 컨테이너 구성
    
    ```bash
    sudo docker run -it --name aimeet-jenkins --env JENKINS_OPTS=--httpPort=8887 -p 8887:8887 jenkins/jenkins:jdk17
    ```
    
    - 내부 네트워크 생성
    
    ```bash
    sudo docker network create aimeet
    ```
    
    - Jenkins Web 접속 후 설정
        - Git Repositories
            
            ![image.png](readme-image/image.png)
            
        - Triggers
            
            ![image.png](readme-image/image%201.png)
            
            ![image.png](readme-image/image%202.png)
            
    - Frontend-Node (DEPRECATED)
        - EC2 방화벽 설정
        
        ```bash
        sudo ufw allow 3000/tcp
        ```
        
        - Frontend dockerfile
        
        ```docker
        FROM node:latest
        
        COPY . .
        RUN yarn install
        
        EXPOSE 3000
        
        RUN yarn build
        
        RUN yarn global add serve
        
        CMD ["serve", "-s", "dist"]
        ```
        
        - Frontend docker compose
        
        ```docker
        version: "3.1"
        services:
          client:
            container_name: aimeet-react
            build:
              context: /root/jenkins/aimeet-front/frontend
              dockerfile: Dockerfile
            ports:
              - 3000:3000
        ```
        
        - Frontend jenkins execute shell
        
        ```bash
        ssh -t -t root@172.17.0.1 <<EOF
        rm -rf /root/jenkins/aimeet-front/frontend
        exit
        EOF
        scp -r /var/jenkins_home/workspace/aimeet-front/frontend/ root@172.17.0.1:/root/jenkins/aimeet-front
        ssh -t -t root@172.17.0.1 <<EOF
        cd /root/jenkins/aimeet-front
        cp dockerfile frontend/
        docker-compose -f docker-compose.yml down
        docker-compose -f docker-compose.yml up --build -d
        exit
        EOF
        ```
        
    - Frontend-Nginx
        - EC2 방화벽 설정
        
        ```bash
        sudo iptables -I DOCKER-USER -p tcp --dport 443 -j RETURN
        ```
        
        - Nginx dockerfile
        
        ```docker
        FROM node:latest AS BUILD
        
        COPY ./frontend .
        RUN yarn install
        
        RUN yarn build
        
        FROM nginx:latest
        
        COPY --from=BUILD ./dist /usr/share/nginx/html
        
        EXPOSE 443
        ```
        
        Node에서 build 진행 후 nginx container에 빌드를 복사, 이후 443 포트 노출
        
        - Nginx docker compose
        
        ```docker
        version: '3'
        
        services:
          nginx:
            image: nginx:latest
            container_name: aimeet-nginx
            build:
              context: /root/jenkins/aimeet-nginx
              dockerfile: Dockerfile
            ports:
              - "80:80"
              - "443:443"
            volumes:
              - /root/nginx/conf:/etc/nginx/conf.d
              - /root/nginx/cert/conf:/etc/letsencrypt
              - /root/nginx/cert/www:/var/www/certbot
            depends_on:
              - certbot
            networks:
              - default
        
          certbot:
            image: certbot/certbot
            volumes:
              - /root/nginx/cert/conf:/etc/letsencrypt
              - /root/nginx/cert/www:/var/www/certbot
            networks:
              - default
        
        networks:
          default:
            external:
              name: aimeet
        ```
        
        Volume을 certbot과 연동하여 SSL 발급 자동화
        
        ```bash
        # Certbot을 이용해 SSL 인증키 발급
        docker-compose run --rm certbot certonly --webroot --webroot-path=/var/www/certbot -d {Your Domain}
        ```
        
        - Nginx config file (nginx.conf)
        
        ```
        server {
            listen 80;
            server_name i13a503.p.ssafy.io;
            server_tokens off;
        
            location /.well-known/acme-challenge/ {
                root /var/www/certbot;
            }
        
            location / {
                return 301 https://$host$request_uri;
            }
        }
        
        server {
            listen 443 ssl;
            server_name i13a503.p.ssafy.io;
            server_tokens off;
        
            ssl_certificate /etc/letsencrypt/live/i13a503.p.ssafy.io/fullchain.pem;
            ssl_certificate_key /etc/letsencrypt/live/i13a503.p.ssafy.io/privkey.pem;
        
            root /usr/share/nginx/html;
            index index.html;
        
            location / {
                 try_files $uri /index.html;
            }
        }
        ```
        
        - Nginx jenkins execute shell
        
        ```bash
        cd /var/jenkins_home/workspace/aimeet-back/backend
        cp /var/jenkins_home/application.properties /var/jenkins_home/workspace/aimeet-back/backend/src/main/resources/application.properties
        cp /var/jenkins_home/cert.p12 /var/jenkins_home/workspace/aimeet-back/backend/src/main/resources/cert.p12
        sudo bash ./gradlew clean build
        
        ssh -t -t root@172.17.0.1 <<EOF
        rm -rf /root/jenkins/aimeet-back/backend
        mkdir /root/jenkins/aimeet-back/backend
        exit
        EOF
        scp -r /var/jenkins_home/workspace/aimeet-back/backend/build/libs root@172.17.0.1:/root/jenkins/aimeet-back/backend
        #scp /var/jenkins_home/cert.p12 root@172.17.0.1:/root/jenkins/aimeet-back/backend/libs/cert.p12
        ssh -t -t root@172.17.0.1 <<EOF
        cd /root/jenkins/aimeet-back
        docker-compose -f docker-compose.yml down
        docker-compose -f docker-compose.yml up --build -d
        exit
        EOF
        ```
        
    - Backend
        - EC2 방화벽 설정
        
        ```bash
        sudo iptables -I DOCKER-USER -p tcp --dport 3001 -j RETURN
        ```
        
        - Backend dockerfile
        
        ```docker
        FROM amazoncorretto:17
        
        ENTRYPOINT java -jar /deploy/aimeet-0.0.1-SNAPSHOT.jar
        
        EXPOSE 8080
        ```
        
        - Backend docker compose
        
        ```docker
        version: "3.1"
        services:
          spring:
            container_name: aimeet-backend
            build:
              context: /root/jenkins/aimeet-back
              dockerfile: Dockerfile
            ports:
              - 3001:3001
            volumes:
              - /root/jenkins/aimeet-back/backend/libs:/deploy
              - /root/backend/uploads:/home/ubuntu/aimeet/uploads
            networks:
              - default
        
        networks:
          default:
            external:
              name: aimeet
        ```
        
        사진 업로드를 위해 EC2의 /root/backend/uploads → Backend의 /home/ubuntu/aimeet/uploads에 매핑
        
        - Backend jenkins execute shell
        
        ```bash
        cd /var/jenkins_home/workspace/aimeet-back/backend
        sudo bash ./gradlew clean build
        ssh -t -t root@172.17.0.1 <<EOF
        rm -rf /root/jenkins/aimeet-back/backend
        mkdir /root/jenkins/aimeet-back/backend
        exit
        EOF
        scp -r /var/jenkins_home/workspace/aimeet-back/backend/build/libs root@172.17.0.1:/root/jenkins/aimeet-back/backend
        ssh -t -t root@172.17.0.1 <<EOF
        cd /root/jenkins/aimeet-back
        docker-compose -f docker-compose.yml down
        docker-compose -f docker-compose.yml up --build -d
        exit
        EOF
        ```
        
- AI Server
    - [AI Server에서] Reverse tunneling 설정
    
    ```
    ssh -R 0.0.0.0:3000:localhost:3000 ubuntu@i13a503.p.ssafy.io
    ```
    
    - [EC2에서]에서 설정
    
    ```
    # in /etc/ssh/sshd_config
    ...
    GatewayPorts yes
    ...
    
    # Console
    sudo systemctl restart ssh
    sudo ufw allow 3000/tcp
    ```
    




# CV Server - Computer Vision 기반 모션 인식 서버

## 프로젝트 개요

CV Server는 실시간 영상 스트림에서 손 제스처를 인식하여 회의실 환경에서의 사용자 상호작용을 지원하는 WebSocket 기반 서버입니다. YOLO 모델을 활용하여 손 탐지 및 모션 분석을 수행하며, 다양한 제스처에 따른 이벤트를 클라이언트에게 전송합니다.

## ✨ 주요 기능

### 🖐️ 모션 인식
- **두 손 유지 (2초)**: 회의실 퇴장 신호
- **한 손 들기 (2초)**: 발언권 요청
- **왼쪽→오른쪽 스와이프**: 녹음 시작

### 회의실 관리
- 다중 방 지원 및 사용자 관리
- 실시간 방 상태 모니터링
- 사용자 입퇴장 추적

### 실시간 통신
- WebSocket 기반 양방향 통신
- SSL/TLS 보안 연결 지원
- 자동 재연결 및 상태 관리

## 🚀 빠른 시작 (Quick Start)

### 📋 사전 준비사항

**시스템 요구사항:**
- **Python**: 3.8 이상
- **GPU**: CUDA 지원 GPU (권장)

**필수 파일:**
- `cv_server/model/best.pt` (YOLO 손 탐지 모델)

---

## 🛠️ 단계별 설치 및 실행

### 1단계: 프로젝트 다운로드
```bash
# 저장소 클론
git clone <repository-url>

# 프로젝트 디렉토리로 이동
cd S13P11A503
```

### 2단계: Python 환경 설정
```bash
# Python 버전 확인 (3.8 이상 필요)
python --version

# 가상환경 생성
python -m venv venv

# 가상환경 활성화
# Windows의 경우:
venv\Scripts\activate
# macOS/Linux의 경우:
source venv/bin/activate
```

### 3단계: 필요한 패키지 설치
```bash
# cv_server 디렉토리로 이동
cd cv_server

# 의존성 패키지 설치
pip install -r requirements.txt
```

**설치되는 주요 패키지:**
- `torch` - PyTorch 딥러닝 프레임워크
- `ultralytics` - YOLO 모델 실행
- `opencv-python` - 컴퓨터 비전 처리
- `websockets` - WebSocket 서버
- `numpy` - 수치 계산

### 4단계: 모델 파일 확인
```bash
# 모델 파일이 존재하는지 확인
ls -la model/

# 파일이 없다면 오류가 발생합니다
# model/best.pt 파일이 반드시 있어야 합니다
```

### 5단계: GPU 환경 확인 (권장)
```bash
# CUDA 사용 가능 여부 확인
python -c "import torch; print(f'CUDA available: {torch.cuda.is_available()}')"

# GPU 정보 확인 (CUDA 사용 가능한 경우)
python -c "import torch; print(f'GPU count: {torch.cuda.device_count()}')"
```

### 6단계: 서버 실행
```bash
# cv_server 디렉토리에서 실행
python main.py
```

---

## ✅ 실행 성공 확인

서버가 정상적으로 실행되면 다음과 같은 출력을 확인할 수 있습니다:

```
============================================================
CV 서버 - 영상 처리 및 모션 인식
============================================================
[INFO] GPU 사용 가능: [GPU명]
[INFO] 설정된 GPU 디바이스: 8번
[INFO] 사용자 및 방 관리 기능이 활성화되었습니다.
[INFO] 콘솔 명령어 인터페이스가 활성화되었습니다.
[START] CV 서버를 시작합니다... (포트: 3000)
[SUCCESS] 서버가 시작되었습니다. wss://0.0.0.0:3000
```

**성공 표시:**
- ✅ 서버가 포트 3000에서 실행됨
- ✅ 콘솔 명령어 인터페이스 활성화
- ✅ GPU 사용 가능 (또는 CPU 모드)

---

## 🎯 첫 실행 시 확인사항

1️⃣ **포트 3000이 사용 가능한지 확인**
2️⃣ **방화벽에서 포트 3000 허용**
3️⃣ **GPU 드라이버가 최신 버전인지 확인**
4️⃣ **모델 파일 `best.pt`가 올바른 위치에 있는지 확인**

## ⚙️ 설정 및 커스터마이징

### 환경 변수 설정

```bash
# Windows
set CUDA_VISIBLE_DEVICES=8

# macOS/Linux
export CUDA_VISIBLE_DEVICES=8
```

### 서버 설정 수정

`main.py`에서 다음 설정을 수정할 수 있습니다:

```python
# 서버 설정
host = "0.0.0.0"      # 서버 호스트 (모든 IP에서 접근 가능)
port = 3000           # 서버 포트
use_ssl = True        # SSL 사용 여부
```

### 모션 감지 파라미터 조정

`motion_detector.py`에서 다음 값을 조정할 수 있습니다:

```python
# 설정값
self.detection_threshold = 2.0    # 제스처 유지 시간 (초)
self.frame_skip = 1               # 프레임 처리 주기
# 손 탐지 신뢰도는 _detect_hands 메서드의 0.9 값 수정
```

## 📡 API 사용법

### WebSocket 연결

```javascript
// 클라이언트 예시
const ws = new WebSocket('wss://localhost:3000');

ws.onopen = function() {
    console.log('서버에 연결되었습니다.');
    
    // 방 입장
    ws.send(JSON.stringify({
        type: 'join',
        room: 'meeting-001',
        name: 'user123',
        nickname: '홍길동'
    }));
};

ws.onmessage = function(event) {
    const data = JSON.parse(event.data);
    console.log('수신:', data);
};
```

### 영상 프레임 전송

```javascript
// Canvas에서 영상 프레임을 Base64로 변환하여 전송
const canvas = document.getElementById('videoCanvas');
const imageData = canvas.toDataURL('image/jpeg', 0.8);

ws.send(JSON.stringify({
    type: 'video_frame',
    image: imageData,
    room: 'meeting-001',
    name: 'user123'
}));
```

## 🖥️ 서버 관리

### 콘솔 명령어

서버 실행 후 사용 가능한 관리 명령어:

| 명령어 | 설명 | 예시 |
|--------|------|------|
| `1` | 활성화된 모든 방 목록 조회 | `명령어 입력> 1` |
| `2` | 특정 방의 상세 정보 조회 | `명령어 입력> 2` → `조회할 방 ID 입력: meeting-001` |
| `q` | 서버 종료 | `명령어 입력> q` |

### 방 상태 모니터링

```
[INFO] 활성화된 방 목록 (총 2개):
  1. 방 ID: meeting-001 - 사용자 3명
     사용자: user1 (김철수), user2 (이영희), user3 (박민수)
  2. 방 ID: meeting-002 - 사용자 1명
     사용자: user4 (정수민)
```

## 🚨 문제 해결

### 일반적인 설치 문제

#### 1️⃣ pip 설치 오류
```bash
# 가상환경 생성
deactivate
rm -rf venv
python -m venv venv
source venv/bin/activate  # Windows: venv\Scripts\activate
```

#### 2️⃣ PyTorch 설치 실패
```bash
# CUDA 버전에 맞는 PyTorch 설치
# https://pytorch.org/get-started/locally/ 에서 명령어 확인
pip install torch torchvision torchaudio --index-url https://download.pytorch.org/whl/cu118
```

#### 3️⃣ OpenCV 설치 오류
```bash
# 시스템 의존성 설치 (Ubuntu/Debian)
sudo apt-get update
sudo apt-get install python3-opencv

# 또는 pip로 재설치
pip uninstall opencv-python
pip install opencv-python
```

### 실행 시 문제

#### 1️⃣ 모델 파일 없음
```
[ERROR] 모델 로드 실패: [Errno 2] No such file or directory: 'model/best.pt'
```
**해결 방법:**
```bash
# 모델 파일 위치 확인
ls -la model/
# 파일이 없다면 다운로드 또는 복사
```

#### 2️⃣ GPU 사용 불가
```
[WARNING] GPU를 사용할 수 없습니다. CPU를 사용합니다.
```
**해결 방법:**
```bash
# CUDA 설치 확인
nvidia-smi
# PyTorch CUDA 버전 확인
python -c "import torch; print(torch.version.cuda)"
```

#### 3️⃣ SSL 인증서
```
[ERROR] OpenSSL 명령어 실행 실패: [Errno 2] No such file or directory: 'openssl'
```
**해결 방법:**
```bash
# OpenSSL 설치 (Ubuntu/Debian)
sudo apt-get install openssl

# 또는 SSL 비활성화
# main.py에서 use_ssl = False로 변경
```


## 📁 프로젝트 구조
```
S13P11A503/
└── cv_server/                    # CV 서버 메인 디렉토리
    ├── main.py                  # 서버 실행 파일
    ├── motion_detector.py       # 모션 감지 로직
    ├── websocket_server.py      # WebSocket 서버
    ├── model/
    │   └── best.pt             # YOLO 손 탐지 모델
    ├── ultralytics_config/      # YOLO 설정
    ├── requirements.txt         # Python 의존성
    └── README.md               # 서버 문서

```


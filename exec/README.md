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
    

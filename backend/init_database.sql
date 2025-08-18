-- AIMeet 데이터베이스 초기화 스크립트
DROP DATABASE IF EXISTS aimeetdb;
CREATE DATABASE aimeetdb;
USE aimeetdb;

-- 권한 확인 (필요시)
-- GRANT ALL PRIVILEGES ON aimeetdb.* TO 'root'@'localhost';
-- FLUSH PRIVILEGES; 
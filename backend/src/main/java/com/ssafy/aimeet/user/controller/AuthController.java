package com.ssafy.aimeet.user.controller;

import com.ssafy.aimeet.user.dto.GoogleLoginRequest;
import com.ssafy.aimeet.user.dto.LoginResponse;
import com.ssafy.aimeet.user.service.GoogleLoginService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RequiredArgsConstructor
@RestController
@RequestMapping("/auth")
public class AuthController {

    private final GoogleLoginService googleLoginService;

    @PostMapping("/login")
    public ResponseEntity<LoginResponse> socialLogin(@RequestBody GoogleLoginRequest request) {
        return ResponseEntity.ok(googleLoginService.login(request));
    }

    // 작성해야함....
//    @PostMapping("/register")
//    public ResponseEntity<?> register(@RequestBody RegisterRequest request) { ... }
//
//    @PostMapping("/logout")
//    public ResponseEntity<?> logout(@RequestHeader("Authorization") String token) { ... }

}

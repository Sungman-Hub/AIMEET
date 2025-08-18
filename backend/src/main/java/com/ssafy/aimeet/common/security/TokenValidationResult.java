package com.ssafy.aimeet.common.security;

public enum TokenValidationResult {
    VALID,
    EXPIRED,
    MALFORMED,
    UNSUPPORTED,
    SIGNATURE_INVALID,
    EMPTY,
    UNKNOWN_ERROR
}
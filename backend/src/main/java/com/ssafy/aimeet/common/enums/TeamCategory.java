package com.ssafy.aimeet.common.enums;

import com.fasterxml.jackson.annotation.JsonCreator;
import com.fasterxml.jackson.annotation.JsonValue;

public enum TeamCategory {
    SELF_DEV("SELF-DEV"),
    HOBBY("HOBBY"),
    BUSINESS("BUSINESS"),
    SOCIAL("SOCIAL");

    private final String value;

    TeamCategory(String value) {
        this.value = value;
    }

    @JsonValue
    public String getValue() {
        return value;
    }

    @JsonCreator
    public static TeamCategory fromValue(String value) {
        if (value == null) {
            return null;
        }
        
<<<<<<< HEAD
        for (TeamCategory category : TeamCategory.values()) {
            if (category.getValue().equals(value)) {
=======
        // SELF-DEV를 SELF_DEV로 변환
        String normalizedValue = value.replace('-', '_');
        
        for (TeamCategory category : TeamCategory.values()) {
            if (category.name().equals(normalizedValue)) {
>>>>>>> feature/file-fixed
                return category;
            }
        }
        throw new IllegalArgumentException("Unknown category: " + value);
    }
} 
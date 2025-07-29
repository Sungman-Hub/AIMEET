package com.ssafy.aimeet.team.dto;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class TeamSearchRequestDto {
    private String keyword;
    private String category;
    private SearchTarget searchTarget;
    private int page = 0;
    private int size = 10;

    public enum SearchTarget {
        TITLE, DESCRIPTION, ALL
    }
} 
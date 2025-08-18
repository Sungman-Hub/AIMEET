package com.ssafy.aimeet.team.dto;

import com.ssafy.aimeet.common.enums.TeamCategory;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class TeamSearchRequestDto {
    private String keyword;
    private TeamCategory category;
    private SearchTarget searchTarget;
    private int page = 0;
    private int size = 10;

    public enum SearchTarget {
        TEAM_NAME, DESCRIPTION, ALL
    }
} 
package com.ssafy.aimeet.team.dto;

<<<<<<< HEAD
import com.ssafy.aimeet.common.enums.TeamCategory;
=======
>>>>>>> feature/file-fixed
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class TeamSearchRequestDto {
    private String keyword;
<<<<<<< HEAD
    private TeamCategory category;
=======
    private String category;
>>>>>>> feature/file-fixed
    private SearchTarget searchTarget;
    private int page = 0;
    private int size = 10;

    public enum SearchTarget {
        TITLE, DESCRIPTION, ALL
    }
} 
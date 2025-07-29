package com.ssafy.aimeet.team.dto;

<<<<<<< HEAD
import com.ssafy.aimeet.common.enums.TeamCategory;
=======
>>>>>>> feature/file-fixed
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class TeamUpdateRequestDto {
    @Size(min = 2, max = 100, message = "팀 이름은 2자 이상 100자 이하여야 합니다.")
    private String name;

<<<<<<< HEAD
    private Long leaderId;

    private TeamCategory category;
=======
    @Size(max = 20, message = "카테고리는 20자를 초과할 수 없습니다.")
    private String category;
>>>>>>> feature/file-fixed

    @Size(max = 1000, message = "팀 설명은 1000자를 초과할 수 없습니다.")
    private String description;

    private Integer maxMembers;
    private Boolean locked;
    private Boolean adminLocked;
} 
package com.ssafy.aimeet.team.dto;

<<<<<<< HEAD
import com.ssafy.aimeet.common.enums.TeamCategory;
=======
>>>>>>> feature/file-fixed
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import jakarta.validation.constraints.Min;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class TeamCreateRequestDto {
    @NotBlank(message = "팀 이름은 필수입니다.")
    @Size(min = 2, max = 100, message = "팀 이름은 2자 이상 100자 이하여야 합니다.")
    private String name;

<<<<<<< HEAD
    @NotNull(message = "카테고리는 필수입니다.")
    private TeamCategory category;
=======
    @NotBlank(message = "카테고리는 필수입니다.")
    @Size(max = 20, message = "카테고리는 20자를 초과할 수 없습니다.")
    private String category;
>>>>>>> feature/file-fixed

    @Size(max = 1000, message = "팀 설명은 1000자를 초과할 수 없습니다.")
    private String description;

    @NotNull(message = "최대 멤버 수는 필수입니다.")
    @Min(value = 2, message = "최대 멤버 수는 2명 이상이어야 합니다.")
    private Integer maxMembers;
} 
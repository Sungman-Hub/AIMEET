package com.ssafy.aimeet.team.dto;

import com.ssafy.aimeet.common.enums.TeamCategory;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Max;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class TeamCreateRequestDto {
    @NotBlank(message = "팀 이름은 필수입니다.")
    @Size(min = 2, max = 100, message = "팀 이름은 2자 이상 100자 이하여야 합니다.")
    private String name;

    @NotNull(message = "카테고리는 필수입니다.")
    private TeamCategory category;
    
    @Size(max = 1000, message = "팀 설명은 1000자를 초과할 수 없습니다.")
    private String description;

    @NotNull(message = "최대 멤버 수는 필수입니다.")
    @Min(value = 2, message = "최대 멤버 수는 2명 이상이어야 합니다.")
    @Max(value = 10, message = "최대 멤버 수는 10명 이하여야 합니다.")
    private Integer maxMembers;
} 
package com.ssafy.aimeet.common.enums;

import jakarta.persistence.AttributeConverter;
import jakarta.persistence.Converter;

@Converter
public class TeamCategoryConverter implements AttributeConverter<TeamCategory, String> {

    @Override
    public String convertToDatabaseColumn(TeamCategory category) {
        if (category == null) {
            return null;
        }
        return category.getValue();
    }

    @Override
    public TeamCategory convertToEntityAttribute(String dbData) {
        if (dbData == null) {
            return null;
        }
        return TeamCategory.fromValue(dbData);
    }
} 
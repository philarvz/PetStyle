package mx.petstyle.modules.station.dto;

import mx.petstyle.modules.station.model.Station;
import mx.petstyle.modules.stylist.dto.StylistDTO;

import java.time.LocalTime;

public record StationDTO(
        Long id,
        String name,
        Integer position,
        boolean active,
        LocalTime openingTime,
        LocalTime closingTime,
        StylistDTO defaultStylist
) {
    public static StationDTO from(Station s) {
        return new StationDTO(
                s.getId(),
                s.getName(),
                s.getPosition(),
                s.isActive(),
                s.getOpeningTime(),
                s.getClosingTime(),
                StylistDTO.from(s.getDefaultStylist())
        );
    }
}

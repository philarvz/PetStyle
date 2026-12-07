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

    /**
     * Variante para cuentas de estilista: oculta al titular (defaultStylist)
     * de estaciones ajenas para no revelar quien atiende en cada una, pero
     * conserva el resto de los datos para que la agenda del dia pueda
     * pintar la columna cuando el estilista tenga una cita puntual ahi.
     */
    public static StationDTO fromHidingStylist(Station s) {
        return new StationDTO(
                s.getId(),
                s.getName(),
                s.getPosition(),
                s.isActive(),
                s.getOpeningTime(),
                s.getClosingTime(),
                null
        );
    }
}

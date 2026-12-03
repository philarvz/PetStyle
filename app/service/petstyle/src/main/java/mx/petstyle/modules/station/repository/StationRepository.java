package mx.petstyle.modules.station.repository;

import mx.petstyle.modules.station.model.Station;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.List;

public interface StationRepository extends JpaRepository<Station, Long> {

    @Query("""
            SELECT s FROM Station s
            LEFT JOIN FETCH s.defaultStylist ds
            LEFT JOIN FETCH ds.user
            ORDER BY s.position ASC, s.id ASC
            """)
    List<Station> findAllOrdered();

    @Query("""
            SELECT s FROM Station s
            LEFT JOIN FETCH s.defaultStylist ds
            LEFT JOIN FETCH ds.user
            WHERE s.active = true
            ORDER BY s.position ASC, s.id ASC
            """)
    List<Station> findActiveOrdered();
}

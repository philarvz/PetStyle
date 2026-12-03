package mx.petstyle.modules.stylist.repository;

import mx.petstyle.modules.stylist.model.Stylist;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface StylistRepository extends JpaRepository<Stylist, Long> {

    List<Stylist> findAllByOrderByNameAsc();

    List<Stylist> findByActiveTrueOrderByNameAsc();
}

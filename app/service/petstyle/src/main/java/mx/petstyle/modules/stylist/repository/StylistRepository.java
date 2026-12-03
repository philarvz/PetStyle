package mx.petstyle.modules.stylist.repository;

import mx.petstyle.modules.stylist.model.Stylist;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.List;
import java.util.Optional;

public interface StylistRepository extends JpaRepository<Stylist, Long> {

    @Query("""
            SELECT s FROM Stylist s
            LEFT JOIN FETCH s.user
            ORDER BY s.name ASC
            """)
    List<Stylist> findAllByOrderByNameAsc();

    @Query("""
            SELECT s FROM Stylist s
            LEFT JOIN FETCH s.user
            WHERE s.active = true
            ORDER BY s.name ASC
            """)
    List<Stylist> findByActiveTrueOrderByNameAsc();

    @Query("""
            SELECT s FROM Stylist s
            LEFT JOIN FETCH s.user
            WHERE s.id = :id
            """)
    Optional<Stylist> findByIdFetchingUser(Long id);

    @Query("""
            SELECT s FROM Stylist s
            WHERE s.user IS NOT NULL
              AND LOWER(s.user.email) = LOWER(:email)
            """)
    Optional<Stylist> findByUserEmail(String email);
}

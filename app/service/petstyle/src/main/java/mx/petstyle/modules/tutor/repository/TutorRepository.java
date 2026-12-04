package mx.petstyle.modules.tutor.repository;

import mx.petstyle.modules.tutor.model.Tutor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.Optional;

public interface TutorRepository extends JpaRepository<Tutor, Long> {

    /**
     * Busca por nombre o email. El service nunca pasa null: usa "" para
     * listar todo (porque un like '%%' matchea cualquier texto).
     */
    @Query("""
            SELECT DISTINCT t FROM Tutor t
            LEFT JOIN FETCH t.pets
            LEFT JOIN FETCH t.habitualPackage
            WHERE t.guest = false
              AND (LOWER(t.name) LIKE LOWER(CONCAT('%', :search, '%'))
                   OR LOWER(COALESCE(t.email, '')) LIKE LOWER(CONCAT('%', :search, '%')))
            """)
    Page<Tutor> search(String search, Pageable pageable);

    Optional<Tutor> findFirstByPhone(String phone);

    Optional<Tutor> findFirstByEmailIgnoreCase(String email);

    @Query("""
            SELECT t FROM Tutor t
            LEFT JOIN FETCH t.pets
            LEFT JOIN FETCH t.habitualPackage
            WHERE t.id = :id
            """)
    Optional<Tutor> findByIdWithPets(Long id);

    boolean existsByEmailIgnoreCase(String email);
}

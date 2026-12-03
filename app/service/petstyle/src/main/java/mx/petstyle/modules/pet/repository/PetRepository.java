package mx.petstyle.modules.pet.repository;

import mx.petstyle.modules.pet.model.Pet;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.Optional;

public interface PetRepository extends JpaRepository<Pet, Long> {

    @Query("""
            SELECT p FROM Pet p
            JOIN FETCH p.tutor
            WHERE p.id = :id
            """)
    Optional<Pet> findByIdWithTutor(Long id);
}

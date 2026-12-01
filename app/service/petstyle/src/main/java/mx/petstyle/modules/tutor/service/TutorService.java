package mx.petstyle.modules.tutor.service;

import mx.petstyle.kernel.ApiException;
import mx.petstyle.modules.catalog.model.CatalogPackage;
import mx.petstyle.modules.catalog.repository.CatalogPackageRepository;
import mx.petstyle.modules.pet.model.Pet;
import mx.petstyle.modules.tutor.dto.SaveTutorRequest;
import mx.petstyle.modules.tutor.model.MembershipType;
import mx.petstyle.modules.tutor.model.Tutor;
import mx.petstyle.modules.tutor.repository.TutorRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Service
public class TutorService {

    private final TutorRepository tutorRepository;
    private final CatalogPackageRepository packageRepository;

    public TutorService(TutorRepository tutorRepository,
                        CatalogPackageRepository packageRepository) {
        this.tutorRepository = tutorRepository;
        this.packageRepository = packageRepository;
    }

    @Transactional(readOnly = true)
    public Page<Tutor> search(String q, Pageable pageable) {
        String term = (q == null) ? "" : q.trim();
        return tutorRepository.search(term, pageable);
    }

    @Transactional(readOnly = true)
    public Tutor get(Long id) {
        return tutorRepository.findByIdWithPets(id)
                .orElseThrow(() -> ApiException.notFound("Tutor no encontrado: " + id));
    }

    @Transactional
    public Tutor create(SaveTutorRequest r) {
        if (r.email() != null && !r.email().isBlank()
                && tutorRepository.existsByEmailIgnoreCase(r.email())) {
            throw ApiException.conflict("Ya existe un tutor con el correo: " + r.email());
        }
        Tutor t = new Tutor();
        applyScalars(t, r);
        syncPets(t, r.pets());
        return tutorRepository.save(t);
    }

    @Transactional
    public Tutor update(Long id, SaveTutorRequest r) {
        Tutor t = get(id);
        if (r.email() != null && !r.email().isBlank()
                && !r.email().equalsIgnoreCase(t.getEmail())
                && tutorRepository.existsByEmailIgnoreCase(r.email())) {
            throw ApiException.conflict("Ya existe un tutor con el correo: " + r.email());
        }
        applyScalars(t, r);
        syncPets(t, r.pets());
        return tutorRepository.save(t);
    }

    @Transactional
    public void delete(Long id) {
        if (!tutorRepository.existsById(id)) {
            throw ApiException.notFound("Tutor no encontrado: " + id);
        }
        tutorRepository.deleteById(id);
    }

    private void applyScalars(Tutor t, SaveTutorRequest r) {
        t.setName(r.name().trim());
        t.setPhone(r.phone());
        t.setEmail(r.email());
        t.setMembership(r.membership() == null ? MembershipType.NONE : r.membership());
        if (r.habitualPackageId() == null) {
            t.setHabitualPackage(null);
        } else {
            CatalogPackage pkg = packageRepository.findById(r.habitualPackageId())
                    .orElseThrow(() -> ApiException.badRequest(
                            "Paquete habitual invalido: " + r.habitualPackageId()));
            t.setHabitualPackage(pkg);
        }
    }

    /**
     * Fusiona la lista entrante con las mascotas existentes: respeta ids
     * conocidos (update), crea las nuevas y elimina las que no vuelven en
     * el request (orphanRemoval).
     */
    private void syncPets(Tutor tutor, List<SaveTutorRequest.PetInput> input) {
        Map<Long, Pet> existingById = new HashMap<>();
        for (Pet p : tutor.getPets()) {
            if (p.getId() != null) existingById.put(p.getId(), p);
        }
        tutor.getPets().clear();

        for (SaveTutorRequest.PetInput in : input) {
            Pet p = (in.id() != null && existingById.containsKey(in.id()))
                    ? existingById.get(in.id())
                    : new Pet();
            p.setTutor(tutor);
            p.setName(in.name().trim());
            p.setSpecies(in.species());
            p.setBreed(in.breed());
            p.setBirthDate(in.birthDate());
            p.setPhotoUrl(in.photoUrl());
            p.setCareNotes(in.careNotes());
            p.setGroomingPrefs(in.groomingPrefs());
            tutor.getPets().add(p);
        }
    }
}

package mx.petstyle.modules.tutor.model;

import jakarta.persistence.CascadeType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EntityListeners;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.OneToMany;
import jakarta.persistence.Table;
import mx.petstyle.modules.catalog.model.CatalogPackage;
import mx.petstyle.modules.pet.model.Pet;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.annotation.LastModifiedDate;
import org.springframework.data.jpa.domain.support.AuditingEntityListener;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;

/**
 * Tutor ("cliente") del directorio (RF-CLI). Agrupa una o varias
 * mascotas y tiene una membresia opcional.
 */
@Entity
@Table(name = "tutor")
@EntityListeners(AuditingEntityListener.class)
public class Tutor {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 120)
    private String name;

    @Column(length = 20)
    private String phone;

    @Column(length = 160)
    private String email;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private MembershipType membership = MembershipType.NONE;

    /**
     * Indica que el tutor se creo por una reservacion publica donde el
     * cliente eligio NO guardarse en el directorio (checkbox apagado).
     * El tutor sigue existiendo para que la reserva no quede huerfana,
     * pero se filtra del listado de Clientes.
     */
    @Column(name = "is_guest", nullable = false)
    private boolean guest = false;

    /**
     * Paquete habitual del tutor (RF-CLI-02 columna "Plan habitual").
     * Nullable: no todos los clientes tienen uno asignado.
     */
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "habitual_package_id")
    private CatalogPackage habitualPackage;

    @OneToMany(mappedBy = "tutor", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<Pet> pets = new ArrayList<>();

    @CreatedDate
    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @LastModifiedDate
    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }

    public String getPhone() { return phone; }
    public void setPhone(String phone) { this.phone = phone; }

    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }

    public MembershipType getMembership() { return membership; }
    public void setMembership(MembershipType membership) { this.membership = membership; }

    public CatalogPackage getHabitualPackage() { return habitualPackage; }
    public void setHabitualPackage(CatalogPackage habitualPackage) { this.habitualPackage = habitualPackage; }

    public List<Pet> getPets() { return pets; }
    public void setPets(List<Pet> pets) { this.pets = pets; }

    public boolean isGuest() { return guest; }
    public void setGuest(boolean guest) { this.guest = guest; }

    public Instant getCreatedAt() { return createdAt; }
    public Instant getUpdatedAt() { return updatedAt; }
}

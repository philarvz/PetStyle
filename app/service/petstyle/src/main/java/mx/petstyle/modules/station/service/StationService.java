package mx.petstyle.modules.station.service;

import mx.petstyle.kernel.ApiException;
import mx.petstyle.modules.audit.service.AuditService;
import mx.petstyle.modules.station.model.Station;
import mx.petstyle.modules.station.repository.StationRepository;
import mx.petstyle.modules.stylist.model.Stylist;
import mx.petstyle.modules.stylist.repository.StylistRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class StationService {

    private final StationRepository repository;
    private final StylistRepository stylistRepository;
    private final AuditService auditService;

    public StationService(StationRepository repository,
                          StylistRepository stylistRepository,
                          AuditService auditService) {
        this.repository = repository;
        this.stylistRepository = stylistRepository;
        this.auditService = auditService;
    }

    @Transactional(readOnly = true)
    public List<Station> list(boolean onlyActive) {
        return onlyActive ? repository.findActiveOrdered() : repository.findAllOrdered();
    }

    @Transactional(readOnly = true)
    public Station get(Long id) {
        return repository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Estación no encontrada: " + id));
    }

    /**
     * Asigna o libera al titular (defaultStylist) de una estacion. Pasar
     * null en stylistId deja la estacion sin titular.
     */
    @Transactional
    public Station assignStylist(Long stationId, Long stylistId) {
        Station s = get(stationId);
        if (stylistId == null) {
            s.setDefaultStylist(null);
        } else {
            Stylist st = stylistRepository.findByIdFetchingUser(stylistId)
                    .orElseThrow(() -> ApiException.badRequest(
                            "El estilista no existe: " + stylistId));
            if (!st.isActive()) {
                throw ApiException.badRequest(
                        "No puedes asignar a un estilista inactivo.");
            }
            s.setDefaultStylist(st);
        }
        Station saved = repository.save(s);
        auditService.record("STATION_STYLIST_ASSIGNED", "Station", saved.getId(),
                saved.getDefaultStylist() == null
                        ? "Estación '" + saved.getName() + "' sin titular"
                        : "Estación '" + saved.getName() + "' asignada a "
                                + saved.getDefaultStylist().getName());
        return saved;
    }
}

package mx.petstyle.modules.station.service;

import mx.petstyle.kernel.ApiException;
import mx.petstyle.modules.station.model.Station;
import mx.petstyle.modules.station.repository.StationRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class StationService {

    private final StationRepository repository;

    public StationService(StationRepository repository) {
        this.repository = repository;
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
}

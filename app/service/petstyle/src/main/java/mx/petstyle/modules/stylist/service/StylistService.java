package mx.petstyle.modules.stylist.service;

import mx.petstyle.kernel.ApiException;
import mx.petstyle.modules.stylist.model.Stylist;
import mx.petstyle.modules.stylist.repository.StylistRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class StylistService {

    private final StylistRepository repository;

    public StylistService(StylistRepository repository) {
        this.repository = repository;
    }

    @Transactional(readOnly = true)
    public List<Stylist> list(boolean onlyActive) {
        return onlyActive ? repository.findByActiveTrueOrderByNameAsc()
                          : repository.findAllByOrderByNameAsc();
    }

    @Transactional(readOnly = true)
    public Stylist get(Long id) {
        return repository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Estilista no encontrado: " + id));
    }
}

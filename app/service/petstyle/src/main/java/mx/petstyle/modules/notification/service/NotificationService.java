package mx.petstyle.modules.notification.service;

import mx.petstyle.modules.notification.channel.NotificationChannelStrategy;
import mx.petstyle.modules.notification.channel.NotificationRequest;
import mx.petstyle.modules.notification.channel.NotificationResult;
import mx.petstyle.modules.notification.model.Notification;
import mx.petstyle.modules.notification.model.NotificationChannel;
import mx.petstyle.modules.notification.model.NotificationStatus;
import mx.petstyle.modules.notification.repository.NotificationRepository;
import mx.petstyle.modules.reservation.model.Reservation;
import mx.petstyle.modules.tutor.model.Tutor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;

/**
 * Coordina el envio del aviso "tu mascota esta lista" al tutor:
 *   1) elige canal segun los datos de contacto (email primero, luego
 *      telefono para WhatsApp),
 *   2) dispatcha con la strategy del canal,
 *   3) persiste el resultado como bitacora (status SENT/FAILED/SKIPPED).
 *
 * Es el unico lugar que decide "como se avisa"; TrackingService solo le
 * pide "avisa a este tutor por esta reservacion".
 */
@Service
public class NotificationService {

    private final NotificationRepository repository;
    private final Map<NotificationChannel, NotificationChannelStrategy> strategies;

    public NotificationService(NotificationRepository repository,
                               List<NotificationChannelStrategy> channelStrategies) {
        this.repository = repository;
        this.strategies = channelStrategies.stream()
                .collect(Collectors.toMap(NotificationChannelStrategy::channel, Function.identity()));
    }

    @Transactional
    public Notification notifyReady(Reservation reservation) {
        Tutor tutor = reservation.getPet().getTutor();
        NotificationChannel channel = pickChannel(tutor);
        String target = targetFor(tutor, channel);

        Notification n = new Notification();
        n.setReservation(reservation);
        n.setTutor(tutor);
        n.setChannel(channel);
        n.setTarget(target);
        n.setSubject(subjectFor(reservation));
        n.setBody(bodyFor(reservation));
        n.setSentAt(LocalDateTime.now());

        if (target == null || target.isBlank()) {
            n.setStatus(NotificationStatus.SKIPPED);
            n.setErrorMessage("Tutor sin datos de contacto para " + channel);
            return repository.save(n);
        }

        NotificationChannelStrategy strategy = strategies.get(channel);
        if (strategy == null) {
            n.setStatus(NotificationStatus.FAILED);
            n.setErrorMessage("No hay estrategia registrada para canal " + channel);
            return repository.save(n);
        }

        NotificationRequest request = new NotificationRequest(
                reservation, tutor, target, n.getSubject(), n.getBody());
        NotificationResult result;
        try {
            result = strategy.dispatch(request);
        } catch (RuntimeException ex) {
            result = NotificationResult.failed(ex.getClass().getSimpleName() + ": " + ex.getMessage());
        }
        n.setStatus(result.status());
        n.setErrorMessage(result.errorMessage());
        return repository.save(n);
    }

    @Transactional(readOnly = true)
    public List<Notification> listByReservation(Long reservationId) {
        return repository.findByReservationId(reservationId);
    }

    private NotificationChannel pickChannel(Tutor tutor) {
        if (tutor.getEmail() != null && !tutor.getEmail().isBlank()) {
            return NotificationChannel.EMAIL;
        }
        return NotificationChannel.WHATSAPP;
    }

    private String targetFor(Tutor tutor, NotificationChannel channel) {
        return switch (channel) {
            case EMAIL -> tutor.getEmail();
            case WHATSAPP -> tutor.getPhone();
        };
    }

    private String subjectFor(Reservation r) {
        return "Tu mascota " + r.getPet().getName() + " ya esta lista";
    }

    private String bodyFor(Reservation r) {
        return "Hola " + r.getPet().getTutor().getName()
                + ", " + r.getPet().getName() + " ya termino su servicio ("
                + r.getCode() + "). Te esperamos para la entrega.";
    }
}

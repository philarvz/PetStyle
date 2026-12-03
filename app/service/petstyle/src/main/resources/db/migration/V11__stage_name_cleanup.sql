-- V11: estandariza los nombres de etapa.
--  1) Renombra "Bano" (sin acento, de datos previos) a "Baño" para que
--     coincida con el seed actual del TrackingService.
--  2) Elimina las etapas residuales "Listo para entrega": ya no son
--     etapas de trabajo, el estado LISTA de la reserva es equivalente
--     y se muestra en la ultima columna del kanban por status, no por
--     presencia de una etapa adicional.

UPDATE reservation_stage
SET name = 'Baño'
WHERE name = 'Bano';

DELETE FROM reservation_stage
WHERE name = 'Listo para entrega';

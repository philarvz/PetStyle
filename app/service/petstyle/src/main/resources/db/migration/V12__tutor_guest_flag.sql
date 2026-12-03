-- V12: diferencia entre tutores "guest" (reservaciones hechas desde la
-- landing publica sin pedir guardarse como cliente) y tutores regulares
-- del directorio. Los guest siguen siendo necesarios porque la reserva
-- requiere pet -> tutor, pero no aparecen en la pagina de Clientes.

ALTER TABLE tutor
    ADD COLUMN is_guest BOOLEAN NOT NULL DEFAULT FALSE;

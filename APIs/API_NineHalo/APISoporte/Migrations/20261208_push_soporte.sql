CREATE TABLE IF NOT EXISTS soporte_push_suscripcion (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    id_usuario INT NOT NULL,
    huella BINARY(32) NOT NULL UNIQUE,
    endpoint VARCHAR(2048) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
    INDEX ix_soporte_push_usuario (id_usuario)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS soporte_push_envio (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    id_suscripcion BIGINT UNSIGNED NOT NULL,
    id_usuario INT NOT NULL,
    vence DATETIME NOT NULL,
    siguiente DATETIME NOT NULL,
    INDEX ix_soporte_push_pendiente (siguiente, id),
    INDEX ix_soporte_push_vence (vence),
    FOREIGN KEY (id_suscripcion) REFERENCES soporte_push_suscripcion(id) ON DELETE CASCADE
) ENGINE=InnoDB;

DELIMITER $$
DROP TRIGGER IF EXISTS trg_soporte_push_mensaje$$
CREATE TRIGGER trg_soporte_push_mensaje AFTER INSERT ON mensaje
FOR EACH ROW
BEGIN
    INSERT INTO soporte_push_envio (id_suscripcion, id_usuario, vence, siguiente)
    SELECT s.id, s.id_usuario, UTC_TIMESTAMP() + INTERVAL 1 DAY, UTC_TIMESTAMP()
    FROM conversacion c
    JOIN soporte_push_suscripcion s ON s.id_usuario = c.id_usuario
    WHERE c.id_conversacion = NEW.id_conversacion AND c.id_usuario <> NEW.id_remitente;
END$$

DROP PROCEDURE IF EXISTS sp_soporte_push_suscribir$$
CREATE PROCEDURE sp_soporte_push_suscribir(IN p_actor INT, IN p_endpoint VARCHAR(2048) CHARACTER SET ascii)
    INSERT INTO soporte_push_suscripcion (id_usuario, huella, endpoint)
    VALUES (p_actor, UNHEX(SHA2(p_endpoint, 256)), p_endpoint)
    ON DUPLICATE KEY UPDATE id_usuario = p_actor$$

DROP PROCEDURE IF EXISTS sp_soporte_push_desuscribir$$
CREATE PROCEDURE sp_soporte_push_desuscribir(IN p_actor INT, IN p_endpoint VARCHAR(2048) CHARACTER SET ascii)
    DELETE FROM soporte_push_suscripcion WHERE id_usuario = p_actor AND huella = UNHEX(SHA2(p_endpoint, 256))$$

DROP PROCEDURE IF EXISTS sp_soporte_push_pendientes$$
CREATE PROCEDURE sp_soporte_push_pendientes()
BEGIN
    DELETE FROM soporte_push_envio WHERE vence <= UTC_TIMESTAMP() LIMIT 100;
    SELECT e.id, s.endpoint, e.id_usuario AS Actor
    FROM soporte_push_envio e JOIN soporte_push_suscripcion s ON s.id = e.id_suscripcion AND s.id_usuario = e.id_usuario
    WHERE e.siguiente <= UTC_TIMESTAMP() AND e.vence > UTC_TIMESTAMP()
    ORDER BY e.siguiente, e.id LIMIT 20;
END$$

DROP PROCEDURE IF EXISTS sp_soporte_push_reservar$$
CREATE PROCEDURE sp_soporte_push_reservar(IN p_id BIGINT UNSIGNED)
BEGIN
    UPDATE soporte_push_envio e JOIN soporte_push_suscripcion s ON s.id = e.id_suscripcion AND s.id_usuario = e.id_usuario
    SET e.siguiente = UTC_TIMESTAMP() + INTERVAL 2 MINUTE
    WHERE e.id = p_id AND e.siguiente <= UTC_TIMESTAMP() AND e.vence > UTC_TIMESTAMP();
    SELECT ROW_COUNT();
END$$

DROP PROCEDURE IF EXISTS sp_soporte_push_finalizar$$
CREATE PROCEDURE sp_soporte_push_finalizar(IN p_id BIGINT UNSIGNED)
    DELETE FROM soporte_push_envio WHERE id = p_id$$
DELIMITER ;

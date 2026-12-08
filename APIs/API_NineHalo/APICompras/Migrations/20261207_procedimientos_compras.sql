-- Ejecutar en la base de APICompras antes de desplegar la API nueva.
-- Usa JSON_CONTAINS para las listas de IDs en los servidores sin JSON_TABLE.
-- Requiere las migraciones de compras existentes y sp_registrar_compra / sp_registrar_bitacora.
-- Ejecutar con una cuenta definidora que conserve los permisos requeridos sobre las tablas.
-- Conceder EXECUTE sobre estos procedimientos a la cuenta de APICompras si sus permisos son individuales.
-- Las transacciones y los bloqueos de pago se mantienen en la conexión que abre la API.
DELIMITER $$

DROP PROCEDURE IF EXISTS sp_nh_compras_activar_compras$$
CREATE PROCEDURE sp_nh_compras_activar_compras(IN `suffix` VARCHAR(64) CHARACTER SET ascii, IN `ids` LONGTEXT, IN `actor` INT UNSIGNED)
SQL SECURITY DEFINER
BEGIN
    UPDATE compra AS c
    SET c.estado = 'ACTIVA',
        c.fecha_vencimiento = DATE_ADD(NOW(), INTERVAL c.duracion_meses_compra MONTH),
        c.referencia_pago = CONCAT(c.referencia_pago, `suffix`)
    WHERE c.id_usuario = `actor` AND c.estado = 'PENDIENTE'
      AND JSON_CONTAINS(`ids`, CAST(c.id_compra AS CHAR)) = 1;
END$$

DROP PROCEDURE IF EXISTS sp_nh_compras_cancelar_compras$$
CREATE PROCEDURE sp_nh_compras_cancelar_compras(IN `ids` LONGTEXT, IN `actor` INT UNSIGNED)
SQL SECURITY DEFINER
BEGIN
    UPDATE compra AS c
    SET c.estado = 'CANCELADA'
    WHERE c.id_usuario = `actor` AND c.estado = 'PENDIENTE'
      AND JSON_CONTAINS(`ids`, CAST(c.id_compra AS CHAR)) = 1;
END$$

DROP PROCEDURE IF EXISTS sp_nh_compras_compra_por_id$$
CREATE PROCEDURE sp_nh_compras_compra_por_id(IN `id` BIGINT UNSIGNED, IN `actor` INT UNSIGNED)
SQL SECURITY DEFINER
BEGIN
    SELECT id_compra,id_licencia,fecha_compra,fecha_vencimiento,estado FROM compra WHERE id_compra=`id` AND id_usuario=`actor`;
END$$

DROP PROCEDURE IF EXISTS sp_nh_compras_control_cancelar$$
CREATE PROCEDURE sp_nh_compras_control_cancelar(IN `actor` INT UNSIGNED, IN `key` CHAR(36) CHARACTER SET ascii COLLATE ascii_bin)
SQL SECURITY DEFINER
BEGIN
    UPDATE pedido_pago_control SET estado='CANCELADO' WHERE id_usuario=`actor` AND clave_operacion=`key`;
END$$

DROP PROCEDURE IF EXISTS sp_nh_compras_control_confirmar$$
CREATE PROCEDURE sp_nh_compras_control_confirmar(IN `actor` INT UNSIGNED, IN `operation` CHAR(36) CHARACTER SET ascii COLLATE ascii_bin)
SQL SECURITY DEFINER
BEGIN
    UPDATE pedido_pago_control SET estado='CONFIRMADO' WHERE id_usuario=`actor` AND clave_operacion=`operation`;
END$$

DROP PROCEDURE IF EXISTS sp_nh_compras_control_incierto$$
CREATE PROCEDURE sp_nh_compras_control_incierto(IN `actor` INT UNSIGNED, IN `key` CHAR(36) CHARACTER SET ascii COLLATE ascii_bin)
SQL SECURITY DEFINER
BEGIN
    UPDATE pedido_pago_control SET estado='INCIERTO' WHERE id_usuario=`actor` AND clave_operacion=`key`;
END$$

DROP PROCEDURE IF EXISTS sp_nh_compras_control_iniciar$$
CREATE PROCEDURE sp_nh_compras_control_iniciar(IN `method` VARCHAR(10), IN `attempt` CHAR(36) CHARACTER SET ascii, IN `actor` INT UNSIGNED, IN `key` CHAR(36) CHARACTER SET ascii COLLATE ascii_bin)
SQL SECURITY DEFINER
BEGIN
    UPDATE pedido_pago_control SET estado='EN_CURSO',metodo=`method`,intento=`attempt`,codigo=NULL,respuesta=NULL WHERE id_usuario=`actor` AND clave_operacion=`key`;
END$$

DROP PROCEDURE IF EXISTS sp_nh_compras_control_leer$$
CREATE PROCEDURE sp_nh_compras_control_leer(IN `actor` INT UNSIGNED, IN `key` CHAR(36) CHARACTER SET ascii COLLATE ascii_bin)
SQL SECURITY DEFINER
BEGIN
    SELECT estado,metodo,intento,codigo,respuesta FROM pedido_pago_control WHERE id_usuario=`actor` AND clave_operacion=`key`;
END$$

DROP PROCEDURE IF EXISTS sp_nh_compras_control_legado$$
CREATE PROCEDURE sp_nh_compras_control_legado(IN `actor` INT UNSIGNED, IN `key` CHAR(36) CHARACTER SET ascii COLLATE ascii_bin)
SQL SECURITY DEFINER
BEGIN
    INSERT IGNORE INTO pedido_pago_control(id_usuario,clave_operacion,estado) VALUES(`actor`,`key`,'LEGADO');
END$$

DROP PROCEDURE IF EXISTS sp_nh_compras_control_nuevo$$
CREATE PROCEDURE sp_nh_compras_control_nuevo(IN `actor` INT UNSIGNED, IN `operation` CHAR(36) CHARACTER SET ascii COLLATE ascii_bin)
SQL SECURITY DEFINER
BEGIN
    INSERT INTO pedido_pago_control(id_usuario,clave_operacion,estado) VALUES(`actor`,`operation`,'LIBRE');
END$$

DROP PROCEDURE IF EXISTS sp_nh_compras_control_resultado$$
CREATE PROCEDURE sp_nh_compras_control_resultado(IN `state` VARCHAR(20), IN `code` VARCHAR(50), IN `json` LONGTEXT, IN `actor` INT UNSIGNED, IN `key` CHAR(36) CHARACTER SET ascii COLLATE ascii_bin)
SQL SECURITY DEFINER
BEGIN
    UPDATE pedido_pago_control SET estado=`state`,codigo=`code`,respuesta=`json` WHERE id_usuario=`actor` AND clave_operacion=`key`;
END$$

DROP PROCEDURE IF EXISTS sp_nh_compras_factura_insertar$$
CREATE PROCEDURE sp_nh_compras_factura_insertar(IN `number` VARCHAR(48) CHARACTER SET ascii, IN `actor` INT UNSIGNED, IN `key` CHAR(36) CHARACTER SET ascii COLLATE ascii_bin, IN `provider` VARCHAR(10), IN `reference` VARCHAR(192) CHARACTER SET ascii, IN `method` VARCHAR(10), IN `total` DECIMAL(15,2), IN `rate` DECIMAL(14,6), IN `crc` DECIMAL(15,2), IN `json` LONGTEXT)
SQL SECURITY DEFINER
BEGIN
    INSERT INTO factura(numero,id_usuario,clave_operacion,proveedor,transaccion,metodo,fecha_utc,total_usd,tipo_cambio,total_crc,contenido)
    VALUES(`number`,`actor`,`key`,`provider`,`reference`,`method`,UTC_TIMESTAMP(),`total`,`rate`,`crc`,`json`);
END$$

DROP PROCEDURE IF EXISTS sp_nh_compras_factura_leer$$
CREATE PROCEDURE sp_nh_compras_factura_leer(IN `actor` INT UNSIGNED, IN `key` CHAR(36) CHARACTER SET ascii COLLATE ascii_bin)
SQL SECURITY DEFINER
BEGIN
    SELECT contenido FROM factura WHERE id_usuario=`actor` AND clave_operacion=`key`;
END$$

DROP PROCEDURE IF EXISTS sp_nh_compras_factura_nombre$$
CREATE PROCEDURE sp_nh_compras_factura_nombre(IN `actor` INT UNSIGNED)
SQL SECURITY DEFINER
BEGIN
    SELECT CONCAT_WS(' ',nombre,apellidos) FROM persona WHERE id_usuario=`actor`;
END$$

DROP PROCEDURE IF EXISTS sp_nh_compras_facturacion_guardar$$
CREATE PROCEDURE sp_nh_compras_facturacion_guardar(IN `actor` INT UNSIGNED, IN `key` CHAR(36) CHARACTER SET ascii COLLATE ascii_bin, IN `json` LONGTEXT)
SQL SECURITY DEFINER
BEGIN
    INSERT INTO compra_facturacion(id_usuario,clave_operacion,contenido) VALUES(`actor`,`key`,`json`) ON DUPLICATE KEY UPDATE contenido=`json`;
END$$

DROP PROCEDURE IF EXISTS sp_nh_compras_facturacion_leer$$
CREATE PROCEDURE sp_nh_compras_facturacion_leer(IN `actor` INT UNSIGNED, IN `key` CHAR(36) CHARACTER SET ascii COLLATE ascii_bin)
SQL SECURITY DEFINER
BEGIN
    SELECT contenido FROM compra_facturacion WHERE id_usuario=`actor` AND clave_operacion=`key`;
END$$

DROP PROCEDURE IF EXISTS sp_nh_compras_facturacion_persona$$
CREATE PROCEDURE sp_nh_compras_facturacion_persona(IN `actor` INT UNSIGNED)
SQL SECURITY DEFINER
BEGIN
    SELECT p.nombre,p.apellidos FROM usuario u JOIN persona p ON p.id_usuario=u.id_usuario WHERE u.id_usuario=`actor` AND u.estado='ACTIVO';
END$$

DROP PROCEDURE IF EXISTS sp_nh_compras_facturacion_ubicacion$$
CREATE PROCEDURE sp_nh_compras_facturacion_ubicacion(IN `country` INT, IN `province` INT, IN `canton` INT, IN `district` INT)
SQL SECURITY DEFINER
BEGIN
    SELECT CONCAT_WS(', ',pa.descripcion,pr.descripcion,c.descripcion,d.descripcion)
    FROM distritos d JOIN cantones c ON c.id_canton=d.id_canton
    JOIN provincias pr ON pr.id_provincia=c.id_provincia JOIN pais pa ON pa.id_pais=pr.id_pais
    WHERE pa.id_pais=`country` AND pr.id_provincia=`province` AND c.id_canton=`canton` AND d.id_distrito=`district`;
END$$

DROP PROCEDURE IF EXISTS sp_nh_compras_facturas_listar$$
CREATE PROCEDURE sp_nh_compras_facturas_listar(IN `actor` INT UNSIGNED)
SQL SECURITY DEFINER
BEGIN
    SELECT numero,clave_operacion,DATE_FORMAT(fecha_utc,'%Y-%m-%dT%H:%i:%sZ') AS fecha_utc,total_usd,total_crc,metodo FROM factura WHERE id_usuario=`actor` ORDER BY id_factura DESC LIMIT 100;
END$$

DROP PROCEDURE IF EXISTS sp_nh_compras_filas_pedido$$
CREATE PROCEDURE sp_nh_compras_filas_pedido(IN `actor` INT UNSIGNED, IN `reference` VARCHAR(192) CHARACTER SET ascii)
SQL SECURITY DEFINER
BEGIN
    SELECT id_compra,id_licencia,precio_pagado,estado FROM compra WHERE id_usuario=`actor` AND referencia_pago LIKE `reference` ORDER BY id_compra;
END$$

DROP PROCEDURE IF EXISTS sp_nh_compras_filas_pedido_bloqueadas$$
CREATE PROCEDURE sp_nh_compras_filas_pedido_bloqueadas(IN `actor` INT UNSIGNED, IN `reference` VARCHAR(192) CHARACTER SET ascii)
SQL SECURITY DEFINER
BEGIN
    SELECT id_compra,id_licencia,precio_pagado,estado FROM compra WHERE id_usuario=`actor` AND referencia_pago LIKE `reference` ORDER BY id_compra FOR UPDATE;
END$$

DROP PROCEDURE IF EXISTS sp_nh_compras_insertar_compra$$
CREATE PROCEDURE sp_nh_compras_insertar_compra(IN `actor` INT UNSIGNED, IN `id` BIGINT UNSIGNED, IN `price` DECIMAL(18,4), IN `months` INT UNSIGNED, IN `games` INT UNSIGNED, IN `reference` VARCHAR(192) CHARACTER SET ascii)
SQL SECURITY DEFINER
BEGIN
    INSERT INTO compra(id_usuario,id_licencia,precio_pagado,duracion_meses_compra,max_juegos_compra,fecha_vencimiento,estado,referencia_pago)
    VALUES(`actor`,`id`,`price`,`months`,`games`,DATE_ADD(NOW(),INTERVAL `months` MONTH),'PENDIENTE',`reference`);
    SELECT LAST_INSERT_ID();
END$$

DROP PROCEDURE IF EXISTS sp_nh_compras_liberar_bloqueo$$
CREATE PROCEDURE sp_nh_compras_liberar_bloqueo(IN `lockName` VARCHAR(64) CHARACTER SET ascii)
SQL SECURITY DEFINER
BEGIN
    SELECT RELEASE_LOCK(`lockName`);
END$$

DROP PROCEDURE IF EXISTS sp_nh_compras_licencias$$
CREATE PROCEDURE sp_nh_compras_licencias(IN `actor` INT UNSIGNED)
SQL SECURITY DEFINER
BEGIN
    SELECT CAST(c.id_compra AS CHAR) AS IdCompra, l.nombre AS Nombre, l.descripcion AS Descripcion,
    c.precio_pagado AS Precio, c.fecha_compra AS FechaCompra,
    c.fecha_vencimiento AS FechaVencimiento, c.duracion_meses_compra AS DuracionMeses,
    c.max_juegos_compra AS MaxJuegos, f.numero AS NumeroFactura
    FROM compra c
    JOIN licencia l ON l.id_licencia = c.id_licencia
    LEFT JOIN factura f ON f.id_usuario = c.id_usuario
    AND c.referencia_pago LIKE CONCAT('cart:', c.id_usuario, ':', REPLACE(f.clave_operacion, '-', ''), ':%')
    WHERE c.id_usuario = `actor` AND (f.id_factura IS NOT NULL OR c.estado IN ('ACTIVA', 'VENCIDA', 'EXPIRADA'))
    ORDER BY c.fecha_compra DESC, c.id_compra DESC;
END$$

DROP PROCEDURE IF EXISTS sp_nh_compras_licencias_activas$$
CREATE PROCEDURE sp_nh_compras_licencias_activas(IN `ids` LONGTEXT)
SQL SECURITY DEFINER
BEGIN
    SELECT l.id_licencia, l.precio, l.duracion_meses, l.max_juegos
    FROM licencia AS l
    WHERE l.activo = 1 AND JSON_CONTAINS(`ids`, CAST(l.id_licencia AS CHAR)) = 1
    ORDER BY l.id_licencia LOCK IN SHARE MODE;
END$$

DROP PROCEDURE IF EXISTS sp_nh_compras_licencias_nombres$$
CREATE PROCEDURE sp_nh_compras_licencias_nombres(IN `ids` LONGTEXT)
SQL SECURITY DEFINER
BEGIN
    SELECT l.id_licencia, l.nombre
    FROM licencia AS l
    WHERE JSON_CONTAINS(`ids`, CAST(l.id_licencia AS CHAR)) = 1;
END$$

DROP PROCEDURE IF EXISTS sp_nh_compras_licencias_pagina$$
CREATE PROCEDURE sp_nh_compras_licencias_pagina(IN `actor` INT UNSIGNED, IN `idLicencia` INT, IN `desde` DATETIME, IN `before` DATETIME, IN `limite` INT, IN `salto` BIGINT)
SQL SECURITY DEFINER
BEGIN
    SELECT CAST(c.id_compra AS CHAR) AS IdCompra, l.nombre AS Nombre, l.descripcion AS Descripcion,
    c.precio_pagado AS Precio, c.fecha_compra AS FechaCompra,
    c.fecha_vencimiento AS FechaVencimiento, c.duracion_meses_compra AS DuracionMeses,
    c.max_juegos_compra AS MaxJuegos, f.numero AS NumeroFactura
    FROM compra c
    JOIN licencia l ON l.id_licencia = c.id_licencia
    LEFT JOIN factura f ON f.id_usuario = c.id_usuario
    AND c.referencia_pago LIKE CONCAT('cart:', c.id_usuario, ':', REPLACE(f.clave_operacion, '-', ''), ':%')
    WHERE c.id_usuario = `actor` AND (f.id_factura IS NOT NULL OR c.estado IN ('ACTIVA', 'VENCIDA', 'EXPIRADA'))
    AND (`idLicencia` IS NULL OR c.id_licencia = `idLicencia`)
    AND (`desde` IS NULL OR c.fecha_compra >= `desde`)
    AND (`before` IS NULL OR c.fecha_compra < `before`)
    ORDER BY c.fecha_compra DESC, c.id_compra DESC
    LIMIT `limite` OFFSET `salto`;
END$$

DROP PROCEDURE IF EXISTS sp_nh_compras_licencias_tipos$$
CREATE PROCEDURE sp_nh_compras_licencias_tipos(IN `actor` INT UNSIGNED)
SQL SECURITY DEFINER
BEGIN
    SELECT DISTINCT l.id_licencia AS IdLicencia, l.nombre AS Nombre
    FROM compra c
    JOIN licencia l ON l.id_licencia = c.id_licencia
    LEFT JOIN factura f ON f.id_usuario = c.id_usuario
    AND c.referencia_pago LIKE CONCAT('cart:', c.id_usuario, ':', REPLACE(f.clave_operacion, '-', ''), ':%')
    WHERE c.id_usuario = `actor` AND (f.id_factura IS NOT NULL OR c.estado IN ('ACTIVA', 'VENCIDA', 'EXPIRADA'))
    ORDER BY Nombre, IdLicencia;
END$$

DROP PROCEDURE IF EXISTS sp_nh_compras_paypal_control_iniciar$$
CREATE PROCEDURE sp_nh_compras_paypal_control_iniciar(IN `actor` INT UNSIGNED, IN `key` CHAR(36) CHARACTER SET ascii COLLATE ascii_bin)
SQL SECURITY DEFINER
BEGIN
    UPDATE pedido_pago_control SET estado='EN_CURSO',metodo='paypal',intento=NULL,codigo=NULL,respuesta=NULL WHERE id_usuario=`actor` AND clave_operacion=`key`;
END$$

DROP PROCEDURE IF EXISTS sp_nh_compras_paypal_existe$$
CREATE PROCEDURE sp_nh_compras_paypal_existe(IN `actor` INT UNSIGNED, IN `key` CHAR(36) CHARACTER SET ascii COLLATE ascii_bin)
SQL SECURITY DEFINER
BEGIN
    SELECT COUNT(*) FROM checkout_paypal WHERE id_usuario=`actor` AND clave_operacion=`key`;
END$$

DROP PROCEDURE IF EXISTS sp_nh_compras_paypal_guardar_captura$$
CREATE PROCEDURE sp_nh_compras_paypal_guardar_captura(IN `captureId` VARCHAR(32) CHARACTER SET ascii, IN `actor` INT UNSIGNED, IN `key` CHAR(36) CHARACTER SET ascii COLLATE ascii_bin)
SQL SECURITY DEFINER
BEGIN
    UPDATE checkout_paypal SET capture_id=`captureId` WHERE id_usuario=`actor` AND clave_operacion=`key`;
END$$

DROP PROCEDURE IF EXISTS sp_nh_compras_paypal_guardar_orden$$
CREATE PROCEDURE sp_nh_compras_paypal_guardar_orden(IN `orderId` VARCHAR(32) CHARACTER SET ascii, IN `actor` INT UNSIGNED, IN `key` CHAR(36) CHARACTER SET ascii COLLATE ascii_bin)
SQL SECURITY DEFINER
BEGIN
    UPDATE checkout_paypal SET paypal_order_id=`orderId` WHERE id_usuario=`actor` AND clave_operacion=`key`;
END$$

DROP PROCEDURE IF EXISTS sp_nh_compras_paypal_insertar$$
CREATE PROCEDURE sp_nh_compras_paypal_insertar(IN `actor` INT UNSIGNED, IN `key` CHAR(36) CHARACTER SET ascii COLLATE ascii_bin, IN `amount` DECIMAL(15,2), IN `currency` CHAR(3), IN `environment` VARCHAR(10))
SQL SECURITY DEFINER
BEGIN
    INSERT INTO checkout_paypal(id_usuario,clave_operacion,monto,moneda,entorno,creado_utc) VALUES(`actor`,`key`,`amount`,`currency`,`environment`,UTC_TIMESTAMP());
END$$

DROP PROCEDURE IF EXISTS sp_nh_compras_paypal_leer$$
CREATE PROCEDURE sp_nh_compras_paypal_leer(IN `actor` INT UNSIGNED, IN `key` CHAR(36) CHARACTER SET ascii COLLATE ascii_bin)
SQL SECURITY DEFINER
BEGIN
    SELECT monto, moneda, entorno, paypal_order_id, capture_id, creado_utc FROM checkout_paypal WHERE id_usuario=`actor` AND clave_operacion=`key`;
END$$

DROP PROCEDURE IF EXISTS sp_nh_compras_referencia_pago$$
CREATE PROCEDURE sp_nh_compras_referencia_pago(IN `reference` VARCHAR(192) CHARACTER SET ascii)
SQL SECURITY DEFINER
BEGIN
    SELECT id_compra FROM compra WHERE referencia_pago LIKE `reference`;
END$$

DROP PROCEDURE IF EXISTS sp_nh_compras_resumen_insertar$$
CREATE PROCEDURE sp_nh_compras_resumen_insertar(IN `actor` INT UNSIGNED, IN `key` CHAR(36) CHARACTER SET ascii COLLATE ascii_bin, IN `json` LONGTEXT)
SQL SECURITY DEFINER
BEGIN
    INSERT INTO pedido_resumen(id_usuario,clave_operacion,contenido) VALUES(`actor`,`key`,`json`);
END$$

DROP PROCEDURE IF EXISTS sp_nh_compras_resumen_leer$$
CREATE PROCEDURE sp_nh_compras_resumen_leer(IN `actor` INT UNSIGNED, IN `key` CHAR(36) CHARACTER SET ascii COLLATE ascii_bin)
SQL SECURITY DEFINER
BEGIN
    SELECT contenido FROM pedido_resumen WHERE id_usuario=`actor` AND clave_operacion=`key`;
END$$

DROP PROCEDURE IF EXISTS sp_nh_compras_tomar_bloqueo$$
CREATE PROCEDURE sp_nh_compras_tomar_bloqueo(IN `lockName` VARCHAR(64) CHARACTER SET ascii)
SQL SECURITY DEFINER
BEGIN
    SELECT GET_LOCK(`lockName`,10);
END$$

DROP PROCEDURE IF EXISTS sp_nh_compras_usuario_activo$$
CREATE PROCEDURE sp_nh_compras_usuario_activo(IN `actor` INT UNSIGNED)
SQL SECURITY DEFINER
BEGIN
    SELECT COUNT(*) FROM usuario WHERE id_usuario=`actor` AND estado='ACTIVO';
END$$

DELIMITER ;

-- Paso 1: ejecuta solo este SELECT en la base que usa APIUsuarios.
SELECT DATABASE() AS base_actual;

SELECT u.id_usuario, u.estado, t.id_vinculacion, t.habilitado
FROM usuario AS u
LEFT JOIN usuario_totp AS t ON t.id_usuario = u.id_usuario
WHERE u.correo = 'antonny22c.c@gmail.com';

-- Paso 2: tras verificar la titularidad y coordinar el cambio de contraseña,
-- sustituye ambos NULL por los valores del paso 1. Pon el id_vinculacion
-- entre comillas simples. Envía desde este SET hasta el SELECT final en una
-- sola ejecución en phpMyAdmin. Registra el cambio en el caso de soporte.
SET @usuario_objetivo = NULL;
SET @vinculacion_confirmada = NULL;

START TRANSACTION;

DELETE t
FROM usuario_totp AS t
JOIN usuario AS u ON u.id_usuario = t.id_usuario
WHERE u.correo = 'antonny22c.c@gmail.com'
  AND u.id_usuario = @usuario_objetivo
  AND t.id_vinculacion = @vinculacion_confirmada
  AND t.habilitado = 1;

SET @filas_afectadas = ROW_COUNT();
COMMIT;

SELECT @filas_afectadas AS filas_afectadas, t.habilitado
FROM usuario AS u
LEFT JOIN usuario_totp AS t ON t.id_usuario = u.id_usuario
WHERE u.correo = 'antonny22c.c@gmail.com';

-- Para volver a activar: inicia sesión en NineHalo, escanea el QR nuevo
-- y confirma el código de seis dígitos en la aplicación.

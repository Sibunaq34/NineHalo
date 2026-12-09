# Inicio de sesión con Google Authenticator

El registro crea una cuenta `ACTIVO` con `correo_verificado=0`. El correo sigue siendo el identificador único para iniciar sesión. En el flujo anterior, la confirmación de correo exigía una cuenta `ACTIVO`. Esas cuentas pueden continuar con su contraseña actual aunque el correo siga sin verificar. Si una instalación usó otro estado para altas pendientes, revisa el historial de cada cuenta con soporte y activa exclusivamente los IDs que quedaron pendientes por correo. Conserva el valor de `correo_verificado` y los bloqueos administrativos.

## Contrato HTTP

- `POST /api/registro` devuelve 201 con `id_usuario` y `correo_verificado`.
- `POST /api/login` valida correo y contraseña. Devuelve `pre_auth_token`, `expires_in` de 300 segundos y `authenticator_enabled`.
- Si `authenticator_enabled` es falso, envía `pre_auth_token` a `POST /api/login/autenticador/vincular`. Recibirás `id_vinculacion`, `qr_png` en Base64 y la clave manual `secreto`. Envía `pre_auth_token`, `id_vinculacion` y `codigo` a `POST /api/login/autenticador/confirmar`.
- Si `authenticator_enabled` es verdadero, envía `pre_auth_token` y `codigo` a `POST /api/login/autenticador/verificar`.
- Solo la confirmación o verificación correcta devuelve `access_token` con los roles activos. La autorización temporal se liga a la cuenta, la versión de la contraseña y, si existe, la vinculación activa. Los cinco intentos fallidos activan un bloqueo de cinco minutos por cuenta. Regenerar el QR conserva el contador. Una transacción impide aceptar dos veces el mismo paso TOTP.
- El perfil conserva la administración de la app. Para desvincular una app activa, el usuario debe tener sesión, confirmar la contraseña e ingresar un código nuevo de la app. El próximo inicio de sesión requerirá volver a vincularla.

La recuperación de contraseña existente usa datos de identidad o TOTP. No usa SMTP y conserva su requisito de correo previamente verificado. Las compras requieren una cuenta activa.

## MonsterASP

Cuando publicas **APIUsuarios** en `wwwroot`, la API detecta la carpeta `private` que está a su lado y guarda las claves en `private/ninehalo-apiusuarios-keys`, fuera de la raíz pública y del destino de Web Deploy. Si el sitio usa otra estructura, abre **Scripting → Environment variables** en el sitio de **APIUsuarios** y define `DataProtection__KeysPath` con una ruta **física absoluta, privada, persistente y escribible**. Si la variable ya estaba configurada, conserva su valor y el conjunto de claves existente. La ruta explícita tiene prioridad.

Conserva los archivos `key-*.xml` entre publicaciones y reinicios, e inclúyelos en las copias de seguridad. Restringe el acceso al sitio y a los administradores autorizados. En MonsterASP, el aviso `No XML encryptor configured` puede aparecer porque las claves se guardan como XML en la carpeta privada. Confirma que el log dejó de indicar un repositorio en memoria y que los archivos existen. [Guía de claves de MonsterASP](https://help.monsterasp.net/websites/configuration/data-protection-keys) · [Variables de entorno de MonsterASP](https://help.monsterasp.net/websites/configuration/environment-variables)

### Vinculaciones cifradas con una clave perdida

1. Busca primero una copia del conjunto de claves original. Si existe, restáurala en el almacén privado del mismo servicio y prueba con el usuario.
2. Si la clave se perdió definitivamente, soporte debe verificar la identidad por un canal aprobado, registrar el caso y confirmar el ID exacto. Coordina una rotación autorizada de la contraseña antes del restablecimiento para invalidar desafíos previos por cuenta.
3. Un DBA autorizado puede eliminar únicamente la vinculación afectada. Usa el identificador de la cuenta y el identificador exacto de la vinculación comprobada. Consulta el número de filas afectadas antes del `COMMIT` y audita la operación con el ID del operador. El siguiente inicio de sesión pedirá escanear un QR nuevo.

```sql
START TRANSACTION;
SELECT id_usuario, id_vinculacion, habilitado
FROM usuario_totp WHERE id_usuario = @usuario_objetivo FOR UPDATE;
DELETE FROM usuario_totp
WHERE id_usuario = @usuario_objetivo
  AND id_vinculacion = @vinculacion_confirmada
  AND habilitado = 1;
SELECT ROW_COUNT() AS filas_afectadas;
-- Tras verificar que solo se afectó una fila:
-- CALL sp_registrar_bitacora(@operador_autorizado, 'TOTP_RESTABLECIDO', 'usuario_totp');
-- COMMIT;
-- Si la comprobación falla: ROLLBACK;
```

## Orden de despliegue

1. Confirma que se aplicaron las migraciones de ubicación y `20261027_usuario_totp.sql`. Pausa el registro durante el reemplazo de `sp_registrar_usuario_ubicacion` y aplica `20261201_registro_sin_correo.sql` en la base de NineHalo. Si la cuenta de la aplicación usa permisos explícitos por procedimiento, vuelve a concederle `EXECUTE` después del reemplazo.
2. Confirma que la carpeta `private` existe junto a `wwwroot` o configura la ruta explícita de claves. Publica **APIUsuarios**. Mantén `ConnectionStrings__DefaultConnection`, `Jwt__SecretKey`, `Jwt__Issuer`, `Jwt__Audience` y `Jwt__ExpirationMinutes`. Las claves de SMTP y `VerificationCode__SecretKey` ya no son necesarias en este servicio.
3. Publica el **Gateway** con su destino de APIUsuarios y sus orígenes CORS de producción. Los endpoints antiguos de código por correo deben devolver 404.
4. Compila y publica la **PWA** con `VITE_API_BASE_URL` en la URL HTTPS del Gateway. Actualiza el service worker con el resto de la compilación.
5. Vincula una cuenta de prueba. Confirma que aparecen archivos `key-*.xml` en la carpeta privada, reinicia APIUsuarios desde MonsterASP y vuelve a iniciar sesión con un código nuevo sin volver a vincular la app.

## Prueba local

Desde la raíz de la solución, compila `API_NineHalo.slnx`. Configura `NINEHALO_TEST_CONNECTION` con una instancia local desechable de MariaDB o MySQL con permiso para crear y eliminar una base de prueba. Ejecuta `dotnet run --project login-verification/LoginVerification.csproj -- "$PWD"`. Ejecuta APIUsuarios y Gateway en loopback, prueba registro, vinculación, JWT, rechazos y persistencia al reiniciar.

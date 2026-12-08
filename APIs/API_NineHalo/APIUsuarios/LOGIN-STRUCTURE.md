# Componentes del inicio de sesión

- `LoginService` valida la contraseña y las condiciones de acceso, obtiene los roles activos y emite el JWT al completar TOTP.
- `PreAuthenticationService` emite una autorización temporal de cinco minutos con un propósito de Data Protection dedicado.
- `AuthenticatorService` y `TotpRepository` administran la vinculación, el cifrado, los límites de intentos y el consumo de cada paso TOTP.
- `UsuarioEndpoints` publica el registro y el primer paso del login. `AuthenticatorEndpoints` publica la vinculación y verificación TOTP.

Consulta [AUTHENTICATOR.md](AUTHENTICATOR.md) para el contrato HTTP, la migración y la prueba local.

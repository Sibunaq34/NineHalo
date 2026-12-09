# Despliegue de NineHalo en IIS

El paquete contiene las seis APIs ASP.NET Core y el Gateway, compilados en Release para .NET 10. Requiere un hosting Windows con IIS, el [Hosting Bundle de .NET 10](https://learn.microsoft.com/aspnet/core/host-and-deploy/iis/?view=aspnetcore-10.0#install-the-net-core-hosting-bundle) y soporte para siete aplicaciones con pools independientes.

1. Extrae el ZIP y copia el contenido de cada carpeta de servicio a una aplicación de IIS distinta. Conserva el `web.config` generado. Usa un pool por aplicación con **No Managed Code** y expón el Gateway por HTTPS. Mantén las APIs internas accesibles desde el Gateway.
2. Configura las variables de entorno por aplicación en el panel del hosting. Si el proveedor solo permite configurar archivos, usa las claves equivalentes en `appsettings.Production.json` de cada servicio mediante el mecanismo privado del proveedor.
3. Conecta las seis APIs a la base MySQL de NineHalo. Antes de activar el tráfico, verifica que la base existente tenga el esquema y las migraciones de `APIUsuarios/Migrations`, `API_NineHalo/Migrations` y `APICompras/Migrations`. Aplica únicamente las pendientes, siguiendo el orden de dependencias. Para Salesforce también se requiere `APISoporte/Migrations/20261124_socios.sql`.
4. Configura los destinos del Gateway. Arranca las APIs y luego el Gateway. Configura el frontend con `VITE_API_BASE_URL` apuntando a la URL pública del Gateway antes de compilarlo y registra su origen HTTPS en el Gateway.

## Configuración por aplicación

| Aplicación | Variables |
|---|---|
| Las seis APIs | `ConnectionStrings__DefaultConnection`, `Jwt__SecretKey`, `Jwt__Issuer`, `Jwt__Audience`. Usa los mismos valores JWT en las seis APIs. La clave es Base64 y debe representar al menos 32 bytes. |
| APIUsuarios | `Jwt__ExpirationMinutes`. Define `DataProtection__KeysPath` con la ruta absoluta a una carpeta privada, persistente y escribible. En la estructura habitual de MonsterASP, la API detecta esa carpeta automáticamente. Consulta [los pasos de autenticación](APIUsuarios/AUTHENTICATOR.md). |
| APICompras | `Bccr__Token` para consultar el tipo de cambio. Para pagos de Banco, configura `Banco__GatewayUrl` con la URL HTTPS del Gateway y el mismo `PAYMENT_SIGNING_KEY` en APICompras y API_Banco. Para PayPal en producción, configura `PayPal__Environment=Live`, `PayPal__ClientId` y `PayPal__ClientSecret`. |
| APISoporte | Si usas Salesforce, configura `Partners__Salesforce__Url` con la URL completa del endpoint de casos, `Partners__Salesforce__Key` y `Partners__Salesforce__AgentId`. |
| Gateway | `Cors__AllowedOrigins__0` con el origen HTTPS del frontend sin barra final. Añade más orígenes con índices consecutivos si corresponde. |

## Destinos del Gateway

Sustituye los valores `.invalid` por las URL base reales, con barra final. Si el backend es una aplicación de IIS bajo un subdirectorio, incluye ese subdirectorio en la URL.

| Destino | Variable |
|---|---|
| APIUsuarios | `ReverseProxy__Clusters__usuario-cluster__Destinations__usuario__Address` |
| API_Persona | `ReverseProxy__Clusters__persona-cluster__Destinations__persona__Address` |
| APILicencias | `ReverseProxy__Clusters__licencias-cluster__Destinations__licencias__Address` |
| APICompras | `ReverseProxy__Clusters__compras-cluster__Destinations__compras__Address` |
| APIEstadisticas | `ReverseProxy__Clusters__estadisticas-cluster__Destinations__estadisticas__Address` |
| APISoporte | `ReverseProxy__Clusters__soporte-cluster__Destinations__soporte__Address` |
| API_Banco | `ReverseProxy__Clusters__banco__Destinations__banco__Address` |
| API_Salesforce | `ReverseProxy__Clusters__salesforce__Destinations__local__Address` |

Banco y Salesforce se despliegan por separado cuando se usan. Para comprobar el despliegue, prueba el inicio de sesión, el catálogo y una solicitud autenticada desde el frontend por medio del Gateway. Verifica el correo y realiza un pago de prueba si habilitaste esos servicios.

## Regenerar el ZIP

Desde la carpeta de la solución, ejecuta `.Publish-Hosting.ps1` con el SDK de .NET 10 o superior. El script guarda un ZIP nuevo en `dist` y prepara la configuración base de cada aplicación sin las credenciales ni los archivos locales de desarrollo.

## Notificaciones de soporte en la PWA

1. Importa `APISoporte/Migrations/20261208_push_soporte.sql` en la base de NineHalo. Crea dos tablas, un trigger de mensajes y cinco procedimientos. La cuenta que importa el SQL debe poder crear el trigger. Si la cuenta de APISoporte tiene permisos por procedimiento, concede `EXECUTE` sobre los cinco procedimientos `sp_soporte_push_*`.
2. Genera una clave privada VAPID en un equipo de confianza con Node.js. Conserva el valor de forma privada y reutilízalo en despliegues siguientes.

   ```powershell
   node -e "console.log(require('node:crypto').generateKeyPairSync('ec',{namedCurve:'prime256v1'}).privateKey.export({type:'pkcs8',format:'der'}).toString('base64'))"
   ```

3. En APISoporte define `Push__PrivateKey` con esa clave y `Push__Subject` con una dirección de contacto en formato `mailto:soporte@example.com`. La API deriva la clave pública. Publica APISoporte y el frontend, incluido `sw.js` y `support-push.js`. El Gateway ya enruta `/api/tickets/push/*` a APISoporte.
4. Desde **Mis tickets**, pulsa **Activar notificaciones** y acepta el permiso. Cierra la PWA y envía una respuesta de soporte a una conversación de esa cuenta. El aviso debe abrir **Mis tickets**. En iPhone o iPad, realiza la prueba desde la PWA instalada en la pantalla de inicio.

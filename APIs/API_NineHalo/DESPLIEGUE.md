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
| APIUsuarios | `Jwt__ExpirationMinutes` y `DataProtection__KeysPath` con la ruta absoluta a una carpeta privada, persistente y escribible. Para MonsterASP, sigue [los pasos de autenticación](APIUsuarios/AUTHENTICATOR.md). |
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

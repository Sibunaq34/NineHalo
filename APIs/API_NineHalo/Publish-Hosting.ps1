$ErrorActionPreference = 'Stop'
$env:DOTNET_CLI_TELEMETRY_OPTOUT = '1'

$projects = [ordered]@{
    APICompras      = 'APICompras/APICompras.csproj'
    APIEstadisticas = 'APIEstadisticas/APIEstadisticas.csproj'
    APILicencias    = 'APILicencias/APILicencias.csproj'
    APISoporte      = 'APISoporte/APISoporte.csproj'
    APIUsuarios     = 'APIUsuarios/APIUsuarios.csproj'
    API_Persona     = 'API_NineHalo/API_Persona.csproj'
    Gateway         = 'Gateway/Gateway.csproj'
}
$output = (New-Item -ItemType Directory -Path (Join-Path $PSScriptRoot 'dist') -Force).FullName
$id = [Guid]::NewGuid().ToString('N')
$staging = (New-Item -ItemType Directory -Path (Join-Path $output ".staging-$id")).FullName
$archive = Join-Path $output "NineHalo-ASPNet10-$id.zip"

try {
    foreach ($entry in $projects.GetEnumerator()) {
        $name = $entry.Key
        $project = Join-Path $PSScriptRoot $entry.Value
        $publish = Join-Path $staging $name
        dotnet publish $project --configuration Release --no-self-contained --disable-build-servers -m:1 -p:UseSharedCompilation=false -p:UseAppHost=false -p:EnvironmentName=Production --output $publish
        if ($LASTEXITCODE -ne 0) {
            throw "Falló la publicación de $name."
        }

        $settingsPath = Join-Path $publish 'appsettings.json'
        $original = Get-Content -LiteralPath $settingsPath -Raw | ConvertFrom-Json
        $settings = [ordered]@{
            Logging = $original.Logging
            AllowedHosts = '*'
            Cors = @{ AllowedOrigins = @() }
        }
        if ($name -eq 'Gateway') {
            foreach ($cluster in $original.ReverseProxy.Clusters.PSObject.Properties) {
                foreach ($destination in $cluster.Value.Destinations.PSObject.Properties) {
                    $destination.Value.Address = "https://$($cluster.Name).invalid/"
                }
            }
            $settings.ReverseProxy = $original.ReverseProxy
        } else {
            $settings.Jwt = @{
                Issuer = $original.Jwt.Issuer
                Audience = $original.Jwt.Audience
            }
            if ($name -eq 'APIUsuarios') {
                $settings.Jwt.ExpirationMinutes = $original.Jwt.ExpirationMinutes
            }
        }
        $settings | ConvertTo-Json -Depth 30 | Set-Content -LiteralPath $settingsPath -Encoding UTF8

        Get-ChildItem -LiteralPath $publish -File -Recurse -Force |
            Where-Object {
                $_.Name -like 'appsettings.*.json' -or $_.Name -like '.env*' -or
                $_.Name -like '*.key' -or $_.Name -like '*.pem' -or
                $_.Name -like '*.pfx' -or $_.Name -eq '.payment-signing-key'
            } |
            Remove-Item -Force

        foreach ($file in @("$name.dll", "$name.deps.json", "$name.runtimeconfig.json", 'web.config')) {
            if (-not (Test-Path -LiteralPath (Join-Path $publish $file) -PathType Leaf)) {
                throw "Falta $file en la publicación de $name."
            }
        }
    }
    Copy-Item -LiteralPath (Join-Path $PSScriptRoot 'DESPLIEGUE.md') -Destination $staging
    Add-Type -AssemblyName System.IO.Compression.FileSystem
    [IO.Compression.ZipFile]::CreateFromDirectory($staging, $archive, [IO.Compression.CompressionLevel]::Optimal, $false)
    Write-Output $archive
}
finally {
    $resolved = (Resolve-Path -LiteralPath $staging).ProviderPath
    if ([IO.Path]::GetDirectoryName($resolved) -eq $output -and [IO.Path]::GetFileName($resolved) -eq ".staging-$id") {
        Remove-Item -LiteralPath $resolved -Recurse -Force
    }
}

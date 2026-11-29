param([switch]$SoloFrontend)
$ErrorActionPreference = 'Stop'
$frontRoot = $PSScriptRoot
$apiRoot = Join-Path (Split-Path $frontRoot) 'APIs/API_NineHalo'
$logRoot = Join-Path $frontRoot '.local-logs'
New-Item -ItemType Directory -Force -Path $logRoot | Out-Null
function Test-LocalPort([int]$Port) {
 $probe = [System.Net.Sockets.TcpClient]::new()
 try { return $probe.ConnectAsync('127.0.0.1', $Port).Wait(250) -and $probe.Connected }
 catch { return $false }
 finally { $probe.Dispose() }
}
if (-not $SoloFrontend) {
 $services = @(
  @{Folder='APIUsuarios';Project='APIUsuarios';Port=5145},
  @{Folder='API_NineHalo';Project='API_Persona';Port=5090},
  @{Folder='APILicencias';Project='APILicencias';Port=5233},
  @{Folder='APICompras';Project='APICompras';Port=5072},
  @{Folder='APIEstadisticas';Project='APIEstadisticas';Port=5128},
  @{Folder='APISoporte';Project='APISoporte';Port=5206},
  @{Folder='Gateway';Project='Gateway';Port=5253}
 )
 foreach ($service in $services) {
  if (Test-LocalPort $service.Port) { Write-Host "$($service.Project): ya esta activo en $($service.Port)."; continue }
  $directory = Join-Path $apiRoot $service.Folder
  $binary = Join-Path $directory "bin/Debug/net10.0/$($service.Project).dll"
  if (-not (Test-Path -LiteralPath $binary)) {
   & dotnet build (Join-Path $directory "$($service.Project).csproj")
   if ($LASTEXITCODE -ne 0) { throw "No se pudo compilar $($service.Project)." }
  }
  $arguments = @('run','--no-build','--project',"$($service.Project).csproj",'--launch-profile','http')
  $process = Start-Process -FilePath dotnet -ArgumentList $arguments -WorkingDirectory $directory -WindowStyle Hidden -RedirectStandardOutput (Join-Path $logRoot "$($service.Project).log") -RedirectStandardError (Join-Path $logRoot "$($service.Project)-error.log") -PassThru
  $process.Id | Set-Content (Join-Path $logRoot "$($service.Project).pid")
  $ready=$false
  for ($attempt=0; $attempt -lt 40; $attempt++) {
   if (Test-LocalPort $service.Port) { $ready=$true; break }
   if ($process.HasExited) { break }
   Start-Sleep -Milliseconds 150
  }
  if (-not $ready) { throw "No arranco $($service.Project). Revisa $logRoot." }
  Write-Host "$($service.Project): listo."
 }
}
if (-not (Test-LocalPort 5173)) {
 if (-not (Test-Path -LiteralPath (Join-Path $frontRoot 'node_modules/vite/bin/vite.js'))) { throw 'Faltan dependencias del frontend. Ejecuta pnpm install en esta carpeta.' }
 $process = Start-Process -FilePath node -ArgumentList @('node_modules/vite/bin/vite.js','--host','127.0.0.1','--port','5173','--strictPort') -WorkingDirectory $frontRoot -WindowStyle Hidden -RedirectStandardOutput (Join-Path $logRoot 'frontend.log') -RedirectStandardError (Join-Path $logRoot 'frontend-error.log') -PassThru
 $process.Id | Set-Content (Join-Path $logRoot 'frontend.pid')
 for ($attempt=0; $attempt -lt 40; $attempt++) { if (Test-LocalPort 5173) { break }; Start-Sleep -Milliseconds 150 }
 if (-not (Test-LocalPort 5173)) { throw "No arranco el frontend. Revisa $logRoot." }
}
Write-Host 'NineHalo disponible en http://localhost:5173'

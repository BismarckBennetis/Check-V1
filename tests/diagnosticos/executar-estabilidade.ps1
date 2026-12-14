# Coleta avulsa: nao executa a suite regular nem altera seus criterios.
$ErrorActionPreference = 'Stop'
$jsonAnterior = $env:PLAYWRIGHT_JSON_OUTPUT_FILE
$raiz = [IO.Path]::GetFullPath((Join-Path $PSScriptRoot '../..'))
$destino = Join-Path $raiz ('test-evidence/test-11-3D-1-' + (Get-Date -Format 'yyyyMMdd-HHmmss') + '-' + [guid]::NewGuid().ToString('N'))
Push-Location $raiz
try {
    if (Test-Path -LiteralPath $destino) { throw 'Diretorio de evidencias ja existe.' }
    New-Item -ItemType Directory -Path $destino | Out-Null
    $env:PLAYWRIGHT_JSON_OUTPUT_FILE = [IO.Path]::GetFullPath((Join-Path $destino 'resultado.json'))
    & npx.cmd playwright test "--config=$(Join-Path $PSScriptRoot 'estabilidade.config.cjs')" --project=Mobile-360 --reporter=line,json --update-snapshots=none "--output=$destino/artefatos"
    if ($LASTEXITCODE -ne 0) { throw "Coleta reprovada ou inconclusiva. Evidencias preservadas em $destino" }
} finally {
    $env:PLAYWRIGHT_JSON_OUTPUT_FILE = $jsonAnterior
    Pop-Location
}

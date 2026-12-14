# Executar somente apos autorizacao. Preserva traces definidos no Playwright.
$ErrorActionPreference = 'Stop'
$cpuAnterior = $env:CHECK_CPU_RATE
$jsonAnterior = $env:PLAYWRIGHT_JSON_OUTPUT_FILE
$raiz = [IO.Path]::GetFullPath((Join-Path $PSScriptRoot '../..'))
$execucao = Join-Path $raiz ('test-evidence/test-11-2-' + (Get-Date -Format 'yyyyMMdd-HHmmss') + '-' + [guid]::NewGuid().ToString('N'))
Push-Location $raiz
try {
    if (Test-Path -LiteralPath $execucao) { throw 'Diretorio de evidencias ja existe.' }
    New-Item -ItemType Directory -Path $execucao | Out-Null
    $falhou = $false
    foreach ($etapa in @('cpu-900', 'estabilidade')) {
        $destino = Join-Path $execucao $etapa
        New-Item -ItemType Directory -Path $destino | Out-Null
        $env:PLAYWRIGHT_JSON_OUTPUT_FILE = Join-Path $destino 'resultado.json'
        $argumentos = @('playwright', 'test')
        if ($etapa -eq 'cpu-900') {
            $env:CHECK_CPU_RATE = '4'
            $argumentos += @('volume.spec.cjs', '--grep', 'Volume: 900 registros')
        } else {
            $env:CHECK_CPU_RATE = '1'
            $argumentos += @('estresse-sessao.spec.cjs', 'memoria.spec.cjs', 'renderizacao.spec.cjs')
        }
        $argumentos += @('--project=Mobile-360', '--project=Mobile-390', '--reporter=line,json',
            '--update-snapshots=none', ('--output=' + (Join-Path $destino 'artefatos')))
        & npx.cmd @argumentos
        if ($LASTEXITCODE -ne 0) { $falhou = $true }
    }
    if ($falhou) { throw ('Ha reprovacoes ou execucao inconclusiva. Evidencias preservadas em ' + $execucao) }
} finally {
    $env:CHECK_CPU_RATE = $cpuAnterior
    $env:PLAYWRIGHT_JSON_OUTPUT_FILE = $jsonAnterior
    Pop-Location
}

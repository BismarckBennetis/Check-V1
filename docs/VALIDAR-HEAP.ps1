# Execucao pelo operador. Cada chamada preserva listagem, JSON, logs e artefatos.
$ErrorActionPreference = 'Stop'
$raiz = Split-Path $PSScriptRoot -Parent
$saida = Join-Path $raiz ('test-evidence/test-13-3-19-' + [guid]::NewGuid().ToString('N'))
New-Item -ItemType Directory -Path $saida -ErrorAction Stop | Out-Null
$anterior = $env:PLAYWRIGHT_JSON_OUTPUT_NAME
$projetos = @('Mobile-360', 'Mobile-390')
$arquivos = @('memoria.spec.cjs', 'estresse-sessao.spec.cjs')
$esperados = foreach ($nome in $arquivos) {
    foreach ($projeto in $projetos) { "$projeto|$nome" }
}
function Get-HeapCases($suites) {
    foreach ($suite in $suites) {
        foreach ($spec in $suite.specs) {
            foreach ($teste in $spec.tests) {
                "$($teste.projectName)|$(Split-Path $spec.file -Leaf)"
            }
        }
        if ($suite.suites) { Get-HeapCases $suite.suites }
    }
}
function Assert-HeapSelection($relatorio) {
    $casos = @(Get-HeapCases $relatorio.suites)
    if ($casos.Count -ne 4 -or @(Compare-Object $esperados $casos).Count) {
        throw 'Selecao divergente: exigido exatamente um caso por arquivo e projeto.'
    }
}
Push-Location $raiz
try {
    $selecao = @('playwright', 'test', 'memoria[.]spec[.]cjs$', 'estresse-sessao[.]spec[.]cjs$',
        '--project=Mobile-360', '--project=Mobile-390', '--workers=1', '--retries=0', '--update-snapshots=none')
    $env:PLAYWRIGHT_JSON_OUTPUT_NAME = Join-Path $saida 'listagem.json'
    & npx.cmd @selecao --list --reporter=json "--output=$saida/listagem-artefatos" *> (Join-Path $saida 'listagem.log')
    if ($LASTEXITCODE -ne 0) { throw 'Falha na listagem. Consulte listagem.log.' }
    Assert-HeapSelection (Get-Content $env:PLAYWRIGHT_JSON_OUTPUT_NAME -Raw -Encoding UTF8 | ConvertFrom-Json)

    $env:PLAYWRIGHT_JSON_OUTPUT_NAME = Join-Path $saida 'resultado.json'
    & npx.cmd @selecao --reporter=list,json "--output=$saida/artefatos" | Tee-Object -FilePath (Join-Path $saida 'execucao.log')
    $codigo = $LASTEXITCODE
    $resultado = Get-Content $env:PLAYWRIGHT_JSON_OUTPUT_NAME -Raw -Encoding UTF8 | ConvertFrom-Json
    Assert-HeapSelection $resultado
    $resultado.stats | Format-List
    if ($codigo -ne 0 -or $resultado.stats.expected -ne 4 -or $resultado.stats.skipped -or
        $resultado.stats.flaky -or $resultado.stats.unexpected -or $resultado.errors.Count) {
        throw 'Homologacao nao confirmada. Verifique o JSON e os anexos.'
    }
} finally {
    $env:PLAYWRIGHT_JSON_OUTPUT_NAME = $anterior
    Pop-Location
    Write-Host "Evidencias: $saida"
}

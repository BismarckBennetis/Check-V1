param([switch]$Executar)
$ErrorActionPreference = 'Stop'
$raiz = Split-Path $PSScriptRoot -Parent
$saida = Join-Path $raiz ('test-evidence/test-13-2-7-operador-' + (Get-Date -Format 'yyyyMMdd-HHmmss') + '-' + [guid]::NewGuid().ToString('N'))
New-Item -ItemType Directory -Path $saida -ErrorAction Stop | Out-Null
$anterior = $env:PLAYWRIGHT_JSON_OUTPUT_NAME
$lotes = @(
    @{nome='01-checklist';arquivos=@('checklist-mobile');excluir='ampliacao de texto';esperado=20},
    @{nome='02-visual';arquivos=@('visual');esperado=42},
    @{nome='03-navegacao-responsividade';arquivos=@('navegacao','responsividade');esperado=38},
    @{nome='04-acessibilidade';arquivos=@('acessibilidade');esperado=34},
    @{nome='05-fluxos-financeiro-estudo-rotina';arquivos=@('financeiro','estudo','rotina');esperado=56},
    @{nome='06-fluxos-compromisso-lembrete';arquivos=@('compromisso','lembrete');esperado=34}
)
function Contar-Testes($suites) {
    $total = 0
    foreach ($suite in $suites) {
        foreach ($spec in $suite.specs) { $total += @($spec.tests).Count }
        if ($suite.suites) { $total += Contar-Testes $suite.suites }
    }
    return $total
}
Push-Location $raiz
try {
    # Inventario global: somente --list, jamais executa heap ou outros testes fora dos lotes.
    $base = Join-Path $saida 'base-oficial'
    New-Item -ItemType Directory -Path $base | Out-Null
    $env:PLAYWRIGHT_JSON_OUTPUT_NAME = Join-Path $base 'listagem.json'
    & npx.cmd playwright test --list --workers=1 --retries=0 --update-snapshots=none "--output=$base/artefatos" --reporter=json > (Join-Path $base 'listagem.log') 2>&1
    if ($LASTEXITCODE -ne 0) { throw "Falha na listagem global; conferir $base" }
    $json = Get-Content (Join-Path $base 'listagem.json') -Raw -Encoding UTF8 | ConvertFrom-Json
    $totalE2E = Contar-Testes $json.suites
    if ($totalE2E -le 0) { throw 'Inventario global vazio' }
    $inventario = @()
    foreach ($lote in $lotes) {
        $dir = Join-Path $saida $lote.nome
        New-Item -ItemType Directory -Path $dir | Out-Null
        $arquivos = @($lote.arquivos | ForEach-Object { $_ + '[.]spec[.]cjs$' })
        $selecao = @('playwright','test') + $arquivos + @('--project=Mobile-360','--project=Mobile-390')
        if ($lote.excluir) { $selecao += @('--grep-invert', $lote.excluir) }
        $lote.selecao = $selecao
        $lote.dir = $dir
        $env:PLAYWRIGHT_JSON_OUTPUT_NAME = Join-Path $dir 'listagem.json'
        & npx.cmd @selecao --list --workers=1 --retries=0 --update-snapshots=none "--output=$dir/listagem-artefatos" --reporter=json > (Join-Path $dir 'listagem.log') 2>&1
        if ($LASTEXITCODE -ne 0) { throw "Filtro/listagem falhou: $($lote.nome)" }
        $json = Get-Content (Join-Path $dir 'listagem.json') -Raw -Encoding UTF8 | ConvertFrom-Json
        $total = Contar-Testes $json.suites
        $inventario += [pscustomobject]@{lote=$lote.nome;listados=$total;esperadoEstatico=$lote.esperado}
        if ($total -ne $lote.esperado) { throw "Contagem divergente no lote $($lote.nome): $total; esperado estatico $($lote.esperado). Nao executar antes de revisar." }
    }
    [pscustomobject]@{baseE2EListada=$totalE2E;lotes=$inventario;reaproveitados='6 ampliacoes 150/175/200 da TEST-13.2.6.1, conforme operador';limite='Base global E2E nao inclui testes unitarios nem equivale a aprovacao'} |
        ConvertTo-Json -Depth 6 | Set-Content (Join-Path $saida 'inventario.json') -Encoding UTF8
    $inventario | Format-Table -AutoSize
    if ($Executar) {
        foreach ($lote in $lotes) {
            $dir = Join-Path $lote.dir 'execucao'
            New-Item -ItemType Directory -Path $dir | Out-Null
            $env:PLAYWRIGHT_JSON_OUTPUT_NAME = Join-Path $dir 'resultado.json'
            $argsExecucao = $lote.selecao
            & npx.cmd @argsExecucao --workers=1 --retries=0 --update-snapshots=none "--output=$dir/artefatos" --reporter=list,json > (Join-Path $dir 'execucao.log') 2>&1
            if ($LASTEXITCODE -ne 0) { throw "Lote $($lote.nome) falhou; evidencias preservadas. Lotes posteriores nao executados." }
            Write-Host "$($lote.nome): concluido"
        }
    }
} finally {
    $env:PLAYWRIGHT_JSON_OUTPUT_NAME = $anterior
    Pop-Location
    Write-Host "Evidencias: $saida"
}

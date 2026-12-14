$ErrorActionPreference = 'Stop'
$raizProjeto = [IO.Path]::GetFullPath((Join-Path $PSScriptRoot '../..'))
$pastaExecucao = Join-Path $raizProjeto ('test-evidence/test-10-5-4-2-' +
    (Get-Date -Format 'yyyyMMdd-HHmmss') + '-' + [guid]::NewGuid().ToString('N'))
if (Test-Path -LiteralPath $pastaExecucao) { throw 'Diretorio de evidencias ja existe.' }
New-Item -ItemType Directory -Path $pastaExecucao -ErrorAction Stop | Out-Null
$jsonAnterior = $env:PLAYWRIGHT_JSON_OUTPUT_FILE
Push-Location $raizProjeto
try {
    $env:PLAYWRIGHT_JSON_OUTPUT_FILE = Join-Path $pastaExecucao 'resultado.json'
    $pastaArtefatos = Join-Path $pastaExecucao 'artefatos'
    $arquivos = @('checklist-mobile.spec.cjs', 'financeiro.spec.cjs', 'estudo.spec.cjs',
        'rotina.spec.cjs', 'compromisso.spec.cjs', 'lembrete.spec.cjs')
    $filtro = '(Checklist mobile:|Financeiro: cadastrar despesa$|Estudo: cadastrar atividade$|Rotina: cadastrar atividade$|Compromisso: cadastrar registro$|Lembrete: cadastrar registro$)'
    # Sem --trace: preservar retain-on-failure da configuracao homologada.
    & npx.cmd playwright test @arquivos --grep $filtro `
        --project=Mobile-360 --project=Mobile-390 `
        --output="$pastaArtefatos" `
        --reporter=line,json --update-snapshots=none
    if ($LASTEXITCODE -ne 0) { throw "Testes reprovados/inconclusivos operacionalmente. Evidencias: $pastaExecucao" }
    Write-Output "Evidencias: $pastaExecucao"
}
finally {
    $env:PLAYWRIGHT_JSON_OUTPUT_FILE = $jsonAnterior
    Pop-Location
}

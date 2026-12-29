param([string]$Acao='Status',[string]$Dados='{}')
$ErrorActionPreference='Stop'
$Anterior=$env:PROT_GUARD_DADOS
try {
    $env:PROT_GUARD_DADOS=$Dados
    if ($Acao -eq 'Monitorar') {
        while ($true) {
            $Saida = & node (Join-Path $PSScriptRoot 'prot-guard.cjs') Status
            if ($LASTEXITCODE -ne 0) { throw 'Verificador bloqueado' }
            $S = ($Saida -join [Environment]::NewLine) | ConvertFrom-Json
            if ($S.status -ne 'Ativa') { break }
            if ($S.checkpointVencido) {
                Write-Warning 'CHECKPOINT OBRIGATORIO'
                break
            }
            Write-Progress -Activity 'PROT-CKP-01' -Status "Checkpoint em $(300-$S.segundos)s" -PercentComplete ([Math]::Max(0,[Math]::Min(99,[Math]::Floor($S.segundos/3))))
            Start-Sleep -Seconds 1
        }
        Write-Progress -Activity 'PROT-CKP-01' -Completed
    } else {
        & node (Join-Path $PSScriptRoot 'prot-guard.cjs') $Acao
        if ($LASTEXITCODE -ne 0) { throw 'PROT-GUARD-01 BLOQUEADO' }
    }
} finally { $env:PROT_GUARD_DADOS=$Anterior }

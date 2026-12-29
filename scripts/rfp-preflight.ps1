param(
    [string]$Path,
    [switch]$SelfTest
)

$ErrorActionPreference = 'Stop'

function Test-RfpSource([string]$Source) {
    $tokens = $null
    $errors = $null

    $ast = [System.Management.Automation.Language.Parser]::ParseInput(
        $Source,
        [ref]$tokens,
        [ref]$errors
    )

    $findings = New-Object 'System.Collections.Generic.List[object]'

    foreach ($err in $errors) {
        $findings.Add(@{
            id = 'SINTAXE'
            linha = $err.Extent.StartLineNumber
            motivo = $err.Message
        })
    }

    $functions = $ast.FindAll({
        param($item)

        $item -is [System.Management.Automation.Language.FunctionDefinitionAst]
    }, $true)

    foreach ($fn in $functions) {
        if ($fn.Name -match '^(git|node|npm|adb)(\.exe)?$') {
            $findings.Add(@{
                id = 'RFP-005'
                linha = $fn.Extent.StartLineNumber
                motivo = 'Colisao com nome de executavel.'
            })
        }
    }

    $commands = $ast.FindAll({
        param($item)

        $item -is [System.Management.Automation.Language.CommandAst]
    }, $true)

    foreach ($cmd in $commands) {
        $name = $cmd.GetCommandName()

        $isGit = (
            $name -match '^(git(\.exe)?|Invoke-RepoGit)$' -or
            $cmd.CommandElements[0].Extent.Text -eq '$gitExe'
        )

        if (!$isGit) {
            continue
        }

        $elements = @($cmd.CommandElements)

        foreach ($element in $elements) {
            if (
                $element -is [System.Management.Automation.Language.ArrayLiteralAst] -and
                $element.Extent.Text -match 'core\.whitespace='
            ) {
                $findings.Add(@{
                    id = 'RFP-009'
                    linha = $element.Extent.StartLineNumber
                    motivo = 'Configuracao Git interpretada como array.'
                })
            }
        }

        for ($i = 1; $i -lt $elements.Count; $i++) {
            if ($elements[$i].Extent.Text -eq 'add') {
                for ($j = $i + 1; $j -lt $elements.Count; $j++) {
                    $arg = $elements[$j].Extent.Text

                    if ($arg -match '^[''"]?(\.|-A|--all)[''"]?$') {
                        $findings.Add(@{
                            id = 'STAGING-AMPLO'
                            linha = $elements[$j].Extent.StartLineNumber
                            motivo = 'Staging indiscriminado.'
                        })
                    }
                }
            }
        }
    }

    return $findings.ToArray()
}

if ($SelfTest) {
    $cases = @(
        @{name='Recursao'; source='function Git { git }'; expected='RFP-005'}
        @{name='Nome distinto'; source='function Invoke-RepoGit { & $gitExe @args }'; expected=''}
        @{name='Argumento array'; source='Invoke-RepoGit -c core.whitespace=blank-at-eol,cr-at-eol diff'; expected='RFP-009'}
        @{name='Argumento delimitado'; source='Invoke-RepoGit -c "core.whitespace=blank-at-eol,cr-at-eol" diff'; expected=''}
        @{name='Staging global'; source='git add .'; expected='STAGING-AMPLO'}
        @{name='Staging seletivo'; source='git add -- docs/RFP-01.md'; expected=''}
        @{name='Wrapper global'; source='Invoke-RepoGit add -A'; expected='STAGING-AMPLO'}
        @{name='Executavel variavel'; source='& $gitExe add .'; expected='STAGING-AMPLO'}
        @{name='Comentario'; source='# git add .'; expected=''}
        @{name='Texto literal'; source='Write-Host "git add ."'; expected=''}
        @{name='Sintaxe invalida'; source='if ('; expected='SINTAXE'}
        @{name='Comando valido'; source='Write-Host "OK"'; expected=''}
    )

    $passed = 0

    foreach ($case in $cases) {
        $result = @(Test-RfpSource $case.source)
        $actual = (@($result | ForEach-Object { $_.id }) -join ',')

        if ($actual -cne $case.expected) {
            throw "FALHA $($case.name): esperado=$($case.expected); obtido=$actual"
        }

        $passed++

        Write-Host "[OK] $($case.name)" -ForegroundColor Green
    }

    Write-Host "TESTES: $passed/$($cases.Count)"
    exit 0
}

if (!$Path) {
    throw 'Informe o caminho do script.'
}

$resolved = (Resolve-Path -LiteralPath $Path).Path
$source = [IO.File]::ReadAllText($resolved)
$result = @(Test-RfpSource $source)

@{
    protocolo = 'RFP-PRE-01'
    tipo = 'analise-estrutural-parcial'
    script = $resolved
    sha256 = (Get-FileHash -LiteralPath $resolved).Hash
    falhas = $result
    aprovado = ($result.Count -eq 0)
} | ConvertTo-Json -Depth 10

if ($result.Count -gt 0) {
    exit 1
}

exit 0

param(
    [Parameter(Mandatory=$true)][string]$SessionId,
    [string]$Servidor='http://127.0.0.1:4723',
    [string]$RecuperarPasta
)
$OutputEncoding=[Console]::OutputEncoding=[Text.UTF8Encoding]::new($false)
$ErrorActionPreference='Stop'
if($SessionId -notmatch '^[A-Za-z0-9-]+$' -or $Servidor -notmatch '^http://127\.0\.0\.1:\d+/?$') { throw 'Sessao ou servidor invalido' }
$root=Split-Path (Split-Path $PSScriptRoot -Parent) -Parent
$utf8=[Text.UTF8Encoding]::new($false)
$js=[IO.File]::ReadAllText((Join-Path $PSScriptRoot 'extrato-homologacao.js'),$utf8)
$base=$Servidor.TrimEnd('/')+'/session/'+$SessionId
function Requisitar([string]$Metodo,[string]$Rota,$Dados) {
    $p=@{Uri=$base+$Rota;Method=$Metodo;TimeoutSec=30}
    if($null -ne $Dados) { $p.Body=$utf8.GetBytes(($Dados|ConvertTo-Json -Depth 30 -Compress));$p.ContentType='application/json; charset=utf-8' }
    try {
        $res=Invoke-RestMethod @p
    } catch {
        $falhaHttp=$_
        $statusHttp='INDISPONIVEL'
        $codigoW3C='INDISPONIVEL'
        $acao='NAO_APLICAVEL'

        if($falhaHttp.Exception.Response) {
            $statusHttp=[int]$falhaHttp.Exception.Response.StatusCode
        }

        try {
            $respostaErro=$falhaHttp.ErrorDetails.Message |
                ConvertFrom-Json -ErrorAction Stop

            $candidato=[string]$respostaErro.value.error

            if($candidato -match '^[a-zA-Z ]{1,80}$') {
                $codigoW3C=$candidato
            }
        } catch {}

        $rotaSegura=$Rota -replace '^/element/[^/]+/click$','/element/{id}/click'

        if($rotaSegura -notmatch '^/(contexts|context|refresh|execute/sync|element|element/\{id\}/click)$') {
            $rotaSegura='ROTA_NAO_CATALOGADA'
        }

        if($Rota -eq '/execute/sync' -and
            $null -ne $Dados.args -and
            $Dados.args.Count -gt 0) {

            $candidato=[string]$Dados.args[0]

            if($candidato -match '^[a-zA-Z][a-zA-Z0-9]{0,40}$') {
                $acao=$candidato
            }
        }

        $diagnostico=[ordered]@{
            metodo=$Metodo
            rota=$rotaSegura
            acao=$acao
            statusHTTP=$statusHttp
            codigoW3C=$codigoW3C
            tipo=$falhaHttp.Exception.GetType().Name
        }

        $jsonDiagnostico=$diagnostico |
            ConvertTo-Json -Compress

        Write-Host "[ERRO HTTP] $jsonDiagnostico" -ForegroundColor Red

        if($pasta -and (Test-Path -LiteralPath $pasta)) {
            [IO.File]::AppendAllText(
                (Join-Path $pasta 'erros-http.jsonl'),
                $jsonDiagnostico+"`n",
                $utf8
            )
        }

        throw
    }
    if($null -ne $res.value -and $res.value -is [pscustomobject] -and $null -ne $res.value.PSObject.Properties['error'] -and $res.value.error -is [string] -and -not [string]::IsNullOrWhiteSpace($res.value.error)) { throw 'Comando Appium rejeitado' }
    return $res.value
}
function Avaliar([string]$Acao,$Dados) {
    $tempo=[Diagnostics.Stopwatch]::StartNew()
    try { Requisitar POST '/execute/sync' @{script=('return '+$js+'(arguments[0],arguments[1]);');args=@($Acao,$Dados)} }
    finally { $script:UltimaDuracaoMs=$tempo.Elapsed.TotalMilliseconds }
}
function Clicar([string]$Seletor) {
    $el=Requisitar POST '/element' @{using='css selector';value=$Seletor}
    $id=$el.'element-6066-11e4-a52e-4f735466cecf'
    if(!$id) { throw 'Controle nao encontrado' }
    $null=Requisitar POST ('/element/'+$id+'/click') @{}
}
function ClicarXPath([string]$Seletor) {
    $el=Requisitar POST '/element' @{using='xpath';value=$Seletor}
    $id=$el.'element-6066-11e4-a52e-4f735466cecf'
    if(!$id) { throw 'Controle nao encontrado' }
    $null=Requisitar POST ('/element/'+$id+'/click') @{}
}
function Gravar([string]$Nome,$Objeto) {
    [IO.File]::WriteAllText((Join-Path $pasta $Nome),($Objeto|ConvertTo-Json -Depth 40),$utf8)
}
$criterios=[Collections.Generic.List[object]]::new()
function Registrar([string]$Id,[string]$Estado,$Detalhes,[double]$Ms=$script:UltimaDuracaoMs) {
    $registro=[pscustomobject]@{id=$Id;estado=$Estado;duracaoMedicaoMs=$Ms;detalhes=$Detalhes}
    $anterior=@($criterios|Where-Object id -eq $Id)
    if($anterior.Count) { $null=$criterios.Remove($anterior[0]) }
    $criterios.Add($registro)
    Gravar 'resultado.json' @{criterios=@($criterios.ToArray());homologacaoIntegral=$false}
    Write-Host ('['+$Estado+'] '+$Id+' '+[Math]::Round($Ms)+' ms')
}
function Conferir([string]$Id,[scriptblock]$Acao) {
    $tempo=[Diagnostics.Stopwatch]::StartNew()
    try { $ok=& $Acao; Registrar $Id $(if($ok){'Aprovado'}else{'Reprovado'}) @{conforme=[bool]$ok} $tempo.Elapsed.TotalMilliseconds }
    catch { Registrar $Id 'Bloqueado' @{motivo='Falha de controle ou precondicao; sem dados pessoais no log'} $tempo.Elapsed.TotalMilliseconds; throw }
}
$pasta=if($RecuperarPasta){(Resolve-Path -LiteralPath $RecuperarPasta).Path}else{Join-Path $root ('test-evidence/NEO-EXTRATO-01.8.4-'+[guid]::NewGuid().ToString('N'))}
if(!$RecuperarPasta) { $null=New-Item -ItemType Directory -Path $pasta -ErrorAction Stop }
$script:UltimaDuracaoMs=0
foreach($tipo in @('receita','despesa')) { foreach($estado in @('valido','ausente','incompativel')) {
    foreach($campo in @('id','alinhamento','valor','integralidade','semOverflow','titulo','cores','status','comprovante','download','parcela','alvos','posicao','gradientes','icones','semSobreposicao','editorAberto','cancelamento','200css.integralidade','200css.semOverflow','200css.semSobreposicao','200css.alvos')) {
        $criterios.Add([pscustomobject]@{id="$tipo.$estado.$campo";estado='Pendente';duracaoMedicaoMs=0;detalhes=$null})
    }
}}
foreach($id in @('painel.abertura','painel.fechamento','ordenacao.antigos','ordenacao.maior-valor','ordenacao.menor-valor','ordenacao.recentes','periodo.selecaoAtual','rolagem.vertical','integridade.final','download.nativo','acessibilidade.nativa200')) {
    $criterios.Add([pscustomobject]@{id=$id;estado='Pendente';duracaoMedicaoMs=0;detalhes=$null})
}
$backup=$null
try {
    $dispositivos=@(adb devices | Select-Object -Skip 1 | Where-Object {$_ -match '\s+device\s*$'})
    if($LASTEXITCODE -ne 0 -or $dispositivos.Count -ne 1) { throw 'Dispositivo ADB unico nao confirmado' }
    $serial=($dispositivos[0] -split '\s+')[0]
    $atividade=@(adb -s $serial shell dumpsys activity activities | Select-String 'mResumedActivity|topResumedActivity')
    if($LASTEXITCODE -ne 0 -or ($atividade -join "`n") -notmatch 'com\.checking\.app\.test/') { throw 'Pacote Android de testes nao confirmado em primeiro plano' }
    Write-Host '[OK] Pacote Android confirmado via ADB'
    $contextos=Requisitar GET '/contexts' $null
    if(@($contextos|Where-Object {$_ -eq 'WEBVIEW_com.checking.app.test'}).Count -ne 1) { throw 'WebView exclusiva ausente' }
    $null=Requisitar POST '/context' @{name='WEBVIEW_com.checking.app.test'}
    if($RecuperarPasta) {
        $backup=[IO.File]::ReadAllText((Join-Path $pasta 'backup-privado.json'),$utf8)|ConvertFrom-Json
        # Recuperacao escreve um novo relatorio, sem sobrescrever a evidencia interrompida.
        $pasta=Join-Path $pasta ('recuperacao-'+[guid]::NewGuid().ToString('N'))
        $null=New-Item -ItemType Directory -Path $pasta
    } else {
        $b= Avaliar backup $null
        if(($b.viewport -join 'x') -ne '384x776') { throw 'Resolucao diferente da homologada' }
        $backup=@{raw=$b.raw;prefixo=('NEO84-'+[guid]::NewGuid().ToString('N'))}
        if(!(ConvertFrom-Json $backup.raw).registros) { throw 'Backup financeiro indisponivel' }
        Gravar 'backup-privado.json' $backup
        $confirmado=[IO.File]::ReadAllText((Join-Path $pasta 'backup-privado.json'),$utf8)|ConvertFrom-Json
        if($confirmado.raw -cne $backup.raw) { throw 'Backup local nao confirmado' }
        $casos=Avaliar inserir $backup
        Gravar 'massa.json' $casos
        $null=Requisitar POST '/refresh' @{}
        for($i=0;$i -lt 20;$i++) {
            try { $null=Avaliar backup $null; break } catch { if($i -eq 19){throw}; Start-Sleep -Milliseconds 250 }
        }
        # NEO-EXTRATO-01.8.9.6 - Preparacao da navegacao
$jsNavegacao = @"
const el = document.querySelector(
    '.card-financeiro .botao-comprovantes:not(.botao-extrato)'
);
const r = el ? el.getBoundingClientRect() : null;
const x = r ? r.left + r.width / 2 : -1;
const y = r ? r.top + r.height / 2 : -1;
const alvo = document.elementFromPoint(x,y);
return {
    largura: innerWidth,
    altura: innerHeight,
    scrollY: window.scrollY,
    centroY: y,
    paginaMeusPlanos: document.body.classList.contains(
        'pagina-meus-planos-ativa'
    ),
    interativo: !!el && !!r &&
        r.width > 0 && r.height > 0 &&
        !el.disabled &&
        !!alvo && (alvo === el || el.contains(alvo))
};
"@

$estadoNav = Requisitar POST '/execute/sync' @{
    script = $jsNavegacao
    args = @()
}

if ($estadoNav.paginaMeusPlanos) {
    Clicar 'a.logo[aria-label]'

    for ($nav = 0; $nav -lt 20; $nav++) {
        Start-Sleep -Milliseconds 250

        $estadoNav = Requisitar POST '/execute/sync' @{
            script = $jsNavegacao
            args = @()
        }

        if (!$estadoNav.paginaMeusPlanos) {
            break
        }
    }
}

if ($estadoNav.paginaMeusPlanos) {
    throw 'Retorno a pagina inicial nao confirmado.'
}

for ($nav = 0; $nav -lt 3; $nav++) {
    if ($estadoNav.interativo) {
        break
    }

    $navX = [int]($estadoNav.largura * 0.5)
    $navY1 = [int]($estadoNav.altura * 0.85)
    $navY2 = [int]($estadoNav.altura * 0.40)

    $navGesto = @{
        actions = @(
            @{
                type = 'pointer'
                id = 'dedo'
                parameters = @{pointerType = 'touch'}
                actions = @(
                    @{
                        type = 'pointerMove'
                        duration = 0
                        origin = 'viewport'
                        x = $navX
                        y = $navY1
                    },
                    @{type = 'pointerDown'; button = 0},
                    @{type = 'pause'; duration = 100},
                    @{
                        type = 'pointerMove'
                        duration = 500
                        origin = 'viewport'
                        x = $navX
                        y = $navY2
                    },
                    @{type = 'pointerUp'; button = 0}
                )
            }
        )
    }

    try {
        $null = Requisitar POST '/actions' $navGesto
    }
    finally {
        $null = Requisitar DELETE '/actions' $null
    }

    Start-Sleep -Milliseconds 500

    $estadoNav = Requisitar POST '/execute/sync' @{
        script = $jsNavegacao
        args = @()
    }

    Write-Host (
        '[NAVEGACAO] ScrollY: ' +
        $estadoNav.scrollY +
        ' | CentroY: ' +
        $estadoNav.centroY
    )
}

if (!$estadoNav.interativo) {
    throw 'Botao de comprovantes nao interativo.'
}

Write-Host '[OK] Navegacao e interatividade confirmadas'
# Fim da preparacao da navegacao

Clicar '.card-financeiro .botao-comprovantes:not(.botao-extrato)'
        Conferir 'painel.abertura' { Avaliar painel $null }
        foreach($ordem in @('antigos','maior-valor','menor-valor','recentes')) {
            Clicar '.comprovantes-dialog .comprovantes-seletor-gatilho'
            Clicar ('#comprovantes-opcao-'+$ordem)
            Conferir ('ordenacao.'+$ordem) { Avaliar ordenacao @{valor=$ordem} }
        }
        Clicar '.comprovantes-dialog .comprovantes-data button'
        Clicar '.extrato-periodo-dialog .financeiro-periodo-meses [aria-pressed="true"]'
        Conferir 'periodo.selecaoAtual' { Avaliar periodo $casos[0] }
        foreach($caso in $casos) {
            Clicar ('.comprovantes-dialog [data-extrato-tipo="'+$caso.tipo+'"]')
            $medidas=Avaliar cartao $caso
            foreach($campo in $medidas.PSObject.Properties) {
                Registrar ($caso.tipo+'.'+$caso.estado+'.'+$campo.Name) $(if($campo.Value){'Aprovado'}else{'Reprovado'}) @{conforme=[bool]$campo.Value}
            }
            $antes=Avaliar registro $caso
            Clicar ('.comprovantes-dialog [data-record-id="'+$caso.id+'"] [data-extrato-editar]')
            $editorConfirmado=$false
            for($espera=0;$espera -lt 20;$espera++) {
                if((Avaliar editor $caso) -eq $true) {
                    $editorConfirmado=$true
                    break
                }
                Start-Sleep -Milliseconds 250
            }
            Conferir ($caso.tipo+'.'+$caso.estado+'.editorAberto') {
                $editorConfirmado
            }
            if(!$editorConfirmado) {
                throw 'Editor nao confirmado apos espera limitada.'
            }
            if($caso.tipo -eq 'receita') {
                ClicarXPath '//dialog[@open]//form[@aria-labelledby="check-titulo-formulario-financeiro"]//button[normalize-space()="Cancelar"]'
            } else { Clicar '.financeiro-novo-dialog .financeiro-layout-novo__cancel' }
            $editorFechado=$false
            for($espera=0;$espera -lt 20;$espera++) {
                $estadoFechamento=Requisitar POST '/execute/sync' @{
                    script='const f=document.querySelector("form[aria-labelledby=check-titulo-formulario-financeiro]"); return {receitaAberta:!!f&&!f.hidden&&!!f.closest("dialog[open]"),despesaAberta:!!document.querySelector(".financeiro-novo-dialog[open]"),extratoAberto:!!document.querySelector(".comprovantes-dialog[open]")};'
                    args=@()
                }
                if(!$estadoFechamento.receitaAberta -and
                   !$estadoFechamento.despesaAberta -and
                   $estadoFechamento.extratoAberto) {
                    $editorFechado=$true
                    break
                }
                Start-Sleep -Milliseconds 250
            }
            Conferir ($caso.tipo+'.'+$caso.estado+'.cancelamento') {
                $editorFechado -and
                (Avaliar preservacao @{id=$caso.id;registro=$antes})
            }
            if(!$editorFechado) {
                throw 'Fechamento do editor nao confirmado.'
            }
            $null=Avaliar ampliar $null
            try {
                $zoom=Avaliar cartao $caso
                foreach($campo in @('integralidade','semOverflow','semSobreposicao','alvos')) {
                    Registrar ($caso.tipo+'.'+$caso.estado+'.200css.'+$campo) $(if($zoom.$campo){'Aprovado'}else{'Reprovado'}) @{simulacaoCSS=$true;acessibilidadeNativa=$false}
                }
            } finally { $null=Avaliar restaurarTexto $null }
        }
        $rolagem=Avaliar rolagem $null
        Registrar 'rolagem.vertical' $(if(!$rolagem.executavel){'Pendente'}elseif($rolagem.moveu){'Aprovado'}else{'Reprovado'}) @{simulacaoDOM=$true;gestoNativo=$false}
        Clicar '.comprovantes-dialog [data-voltar]'
        Conferir 'painel.fechamento' { !(Avaliar painel $null) }
    }
} catch {
    $linhaErro=$_.InvocationInfo.ScriptLineNumber
    $tipoErro=$_.Exception.GetType().Name
    $codigoErro=$_.FullyQualifiedErrorId
    Write-Host "[ERRO] Execucao interrompida. Linha: $linhaErro; tipo: $tipoErro; codigo: $codigoErro" -ForegroundColor Red
    Registrar 'execucao' 'Bloqueado' @{motivo='Execucao interrompida';linha=$linhaErro;tipo=$tipoErro;codigo=$codigoErro}
} finally {
    if($backup) {
        try {
            $null=Avaliar restaurarTexto $null
            $limpeza=Avaliar limpar $backup
            $verificacaoFinal=Avaliar backup $null
            if(!$verificacaoFinal.raw -or !$backup.raw) {
                throw 'INTEGRIDADE_FINAL_SEM_REFERENCIA'
            }
            if($verificacaoFinal.raw -cne $backup.raw) {
                throw 'INTEGRIDADE_FINAL_ENVELOPE_DIVERGENTE'
            }
            Registrar 'integridade.final' 'Aprovado' @{envelopeIdentico=$true;limpeza=$limpeza}
        } catch {
            $linhaErro=$_.InvocationInfo.ScriptLineNumber
            $tipoErro=$_.Exception.GetType().Name
            Write-Host "[ERRO] Integridade final bloqueada. Linha: $linhaErro; tipo: $tipoErro" -ForegroundColor Red
            Registrar 'integridade.final' 'Bloqueado' @{recuperacaoNecessaria=$true;pastaBackup=$pasta;linha=$linhaErro;tipo=$tipoErro}
        }
    }
    foreach($id in @('download.nativo','acessibilidade.nativa200')) {
        Registrar $id 'Pendente' @{motivo='Bloco nao executado nem homologado por esta automacao'}
    }
    Write-Host ('Evidencias privadas: '+$pasta)
}
if(@($criterios | Where-Object { $_.estado -in @('Reprovado','Bloqueado') }).Count) {
    throw 'Homologacao nao aprovada; consultar resultado.json. Backup e evidencias preservados.'
}

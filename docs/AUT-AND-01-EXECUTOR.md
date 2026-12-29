# AUT-AND-01.5.2 — Executor técnico híbrido

## Estado e contexto confirmado

Implementação local, **sem execução nesta etapa**. Não equivale à homologação do executor.

- AUT-AND-01.4: matriz de 24 grupos A7/B6/C8/D2/E1 e oito cenários futuros; DF3 48/25 → 56/26, +8/+1pp, informado pelo operador.
- AUT-AND-01.5.1: operador homologou 9/9 no Samsung SM-M556B, Android16/API36, 1080×2400, 450dpi; Appium4.1.0, UiAutomator2 10.8.8, WebView159.0.8154.107, Chromedriver159.0.8154.112.
- Sessão manual em 127.0.0.1:4723 confirmou NATIVE_APP e WEBVIEW_com.checking.app.test, troca bidirecional, título Check.ing e origem https://localhost. Os 96 buttons/52 inputs são somente evidência histórica, não critérios do smoke.
- Timeout inicial DevTools foi superado após reinício exclusivo do processo de homologação; causa original indeterminada. Chromedriver foi baixado mediante autorização específica anterior `uiautomator2:chromedriver_autodownload`. O executor não repete instalação/download nem reinicia processos para contornar falhas.
- Nenhuma intervenção Codex naquela sessão manual; percentuais não foram medidos novamente. Caminhos de arquivos de evidência dessa sessão não foram fornecidos: os resultados acima têm como fonte o relato do operador, não arquivos inspecionados.
- CHECK anterior 495/495, CPD08 aberto. AUT-AND-01.5.2: PRÉ de referência56/26, previsão+6–10pp/+1–2pp, triagem7,05; GPT6.1 Médio solicitado, configuração efetiva não confirmada. PÓS/consumo/contexto/capacidade/INPUT/OUTPUT/proporção/logs bytes/retrabalho indisponíveis com método confiável.

## Arquitetura

| Arquivo | Responsabilidade |
|---|---|
| [pacote-homologacao.cjs](../scripts/android/pacote-homologacao.cjs) | Guarda existente de igualdade estrita; pacote.test e Activity original |
| [appium-client.cjs](../scripts/android/appium-client.cjs) | Capabilities fechadas, transporte fetch privado, validação W3C, sessão/contextos e operações HTML |
| [appium-runner.cjs](../scripts/android/appium-runner.cjs) | CLI restrita, etapas, classificação, evidências e teardown em finally |
| [smoke.cjs](../scripts/android/cenarios/smoke.cjs) | SMOKE-ANDROID-01: nativo → WebView → título/origem/body → nativo |
| [fixture compartilhada](../tests/support/android-appium-environment.cjs) | Servidor/fetch simulado; não cria testes adicionais ao importar |
| [testes do cliente](../tests/android-appium-client.test.cjs) / [runner](../tests/android-appium-runner.test.cjs) | 18 +10 casos, incluindo expansões dos grupos parametrizados, sem servidor/dispositivo real |

Nenhuma dependência nova. Usa fetch, AbortSignal.timeout, assert/strict, node:test e módulos internos. `android:smoke` é comando separado em [package.json](../package.json). Importar o runner em testes não executa sua CLI; `npm run check` não inicia execução física. Scripts do runner não integram a lista pública copiada para www, portanto não mudam o aplicativo funcional.

## Segurança e interface

- Pacote obrigatório e único: `com.checking.app.test`; Activity fixa: `com.checking.app.MainActivity`. Não aceitar pacote ausente, pessoal ou variante. UDID explícito sem espaços/metacaracteres, até256 caracteres; não descobrir nem escolher dispositivo automaticamente.
- Servidor constante `http://127.0.0.1:4723`. Sem argumento de URL/porta, capacidades arbitrárias, redirects HTTP, comandos execute, shell, ADB, reset, limpeza ou desinstalação. Dependências de fetch/fs são injetadas apenas na interface programática dos testes; não pela CLI.
- Capabilities: Android/UiAutomator2, UDID/pacote explícitos, Activity fixa, noReset=true, fullReset=false, newCommandTimeout=600. A guarda é reaplicada antes da criação e das operações de sessão.
- Retorno precisa identificar pacote e UDID, em chaves usuais ou namespaced; valores duplicados conflitantes são recusados. Activity retornada, se presente, também deve coincidir. Identidade ausente ou divergente bloqueia o fluxo e só permite DELETE do ID retornado pelo POST de criação desta instância.
- Não enumerar/excluir sessões globais. Criação só é tentada uma vez por cliente. Timeout/falha de resposta à criação sem ID reconhecido deixa **estado remoto desconhecido**: não presumir que não houve sessão, não recriar automaticamente e não encerrar sessão adivinhada.
- Encerramento idempotente: uma tentativa DELETE por sessão própria, compartilhada entre chamadas concorrentes. Se falhar, marcar desconhecido e bloquear aprovação; não repetir indefinidamente.

### Métodos disponíveis

`verificarServidor`, `criarSessao` (inclui ready=true), `obterContextos`, `obterContextoAtual`, `selecionarContextoNativo`, `selecionarWebViewHomologacao`, `obterTitulo`, `obterUrl`, `localizarElemento`, `clicarElemento`, `obterTexto`, `capturarTela`, `encerrarSessao` e `estado`.

Elementos são localizados por CSS via protocolo WebDriver e reconhecidos pela chave W3C. Clique/texto aceitam somente IDs localizados por aquele cliente, exclusivamente na WebView autorizada. Não são ainda uma API de interação com controles nativos; esses cenários pertencem à próxima etapa.

A WebView é descoberta por GET contexts e selecionada por igualdade exata com `WEBVIEW_com.checking.app.test`. Não escolher o primeiro WEBVIEW nem contexto do aplicativo pessoal, nem aceitar sufixos presumidos. Cada POST context é confirmado por GET context. Ausência produz BLOQUEADO após deadline; não há espera permanente.

Timeouts em vigor após AUT-AND-01.5.4: `timeout` padrão30s, `timeoutCriacao`120s, `timeoutContexto`60s e `timeoutTrocaContexto`90s; cada opção aceita inteiro de1 a120000ms. Cada GET contexts usa **todo o restante** do deadline de descoberta, sem corte pelo HTTP genérico. Cadência de até200ms apenas entre respostas válidas sem WebView, descontada do mesmo deadline. POST context (inclusive nativo) usa90s; GET context de confirmação mantém30s. A descoberta e a troca têm orçamentos separados, não um timeout global somado. A CLI permanece com somente pacote/UDID, sem capacidades ou HTTP arbitrários.

## Smoke e resultados

O smoke valida configuração, ready do servidor e identidade da sessão. Confirma NATIVE_APP, descobre/troca para a WebView, exige título exato Check.ing, compara somente a origem da URL com https://localhost, localiza body sem ler seu HTML/texto e retorna a NATIVE_APP. Não registra contagens fixas, não clica, não cadastra nem altera dados, não injeta JavaScript e não chama APIs do Check.ing.

| Estado | Significado |
|---|---|
| APROVADO | Smoke e teardown terminaram com sucesso real |
| REPROVADO | Assertiva técnica do título/origem/body não foi satisfeita; não diagnostica automaticamente regressão financeira |
| BLOQUEADO | Configuração, conexão, ready, protocolo, identidade, contexto, timeout ou teardown impediram a execução confiável |
| PENDENTE | Etapa ainda não concluída; nunca interpretar como aprovação |

Exit code0 somente APROVADO; demais estados retornam1. Erro de infraestrutura não é classificado como regressão funcional. Nenhum método tenta “corrigir” resultados por injeção, reload ou alteração de regras.

## Evidências e privacidade

Cada execução cria `test-evidence/aut-and/<data-UUID>/` com mkdir exclusivo e `report.json` usando flag wx. Diretórios anteriores nunca são reutilizados. O JSON contém cenário, início/fim/duração, pacote, UDID informado, etapas/estados, capabilities técnicas filtradas, versões disponíveis, erro sanitizado, erros secundários, arquivos gerados e indicação de estado remoto desconhecido.

Versões observadas na sessão são distintas do inventário histórico: Appium é extraído de status quando disponível, WebView de browserVersion técnico quando retornado; driver/Chromedriver não consultáveis por esse contrato ficam null. Não preencher versões atuais com os valores históricos só para completar o relatório.

Mensagens/stacktraces W3C remotas, títulos divergentes, URLs completas, texto/HTML do DOM e conteúdo de arquivos não são copiados para relatórios. AssertionError não expõe actual/expected. Erros desconhecidos recebem texto genérico. Reportar falha de captura/teardown separadamente sem substituir o primeiro erro do smoke.

**Decisão conservadora de captura:** tentar screenshot somente com sessão/identidade confirmadas. Antes de capturar, inspecionar apenas a existência de elementos potencialmente sensíveis — registros, indicadores financeiros, inputs e textarea — sem obter seus valores. Se existirem, inclusive ocultos, ou se a inspeção falhar, suprimir imagem com código PRIVACIDADE no relatório. Isso pode suprimir capturas na tela normal do Check.ing; o JSON permanece como evidência. A regra prioriza a proibição de gravar dados financeiros/pessoais sobre a completude da captura. Não retirar essa proteção apenas para obter uma imagem.

Quando a superfície é técnica e aprovada nessa verificação, voltar ao contexto nativo, conferir que current_package é `.test` e só então pedir screenshot PNG. Não capturar aplicativo pessoal em primeiro plano. O operador deve manter uso exclusivo do aparelho de homologação durante o smoke, evitando notificações/interferência manual. A heurística não é certificação universal contra conteúdo arbitrário inserido fora dos componentes conhecidos; ambiente de teste não deve conter dados pessoais.

Relatório é escrito em finally mesmo quando falha sessão ou teardown. Se disco/permissão impedir até a criação da pasta ou escrita do próprio JSON, não é possível garantir persistência física: a CLI termina com erro genérico, não aprova e exige intervenção do operador. Morte abrupta do processo, energia ou SIGKILL também não oferece garantia de finally; não alegar recuperação automática. `.gitignore` já exclui test-evidence; nenhuma alteração foi necessária.

Os testes simulados que validam relatórios preservam suas pastas em `test-evidence/aut-and/unit/`. A fixture de imagem é artificial; não é validação de screenshot real. Nenhum artefato dessa etapa foi gerado por execução, porque os testes não foram executados.

## Comandos para o operador — não executados nesta intervenção

### 1. Servidor dedicado e local

Após conferir configuração Appium local sem relaxed-security e sem permissões inseguras herdadas, iniciar em outro terminal:

```powershell
appium --address 127.0.0.1 --port 4723 --base-path / --deny-insecure uiautomator2:chromedriver_autodownload
```

Não adicionar relaxed-security nem habilitar chromedriver_autodownload. O Chromedriver existente da sessão homologada deve ser reutilizado; caso não seja encontrado/compatível, BLOQUEAR e diagnosticar com autorização, sem instalar pelo runner. O executor não inicia nem encerra o servidor. Não compartilhar esse servidor com sessões alheias.

### 2. CHECK e smoke

```powershell
npm.cmd run check
$udidHom = Read-Host 'Informe o UDID atual explicitamente'
npm.cmd run android:smoke -- --udid $udidHom --package com.checking.app.test
```

O UDID pode ser USB ou endereço ADB Wi-Fi já conectado pelo operador; o runner não conecta nem descobre ADB. Não usar endereço fixado no código. Sem flags de pacote/UDID o resultado é BLOQUEADO sem HTTP, com relatório quando o filesystem permitir.

### 3. Encerramento e interpretação

O runner encerra somente a sessão criada em finally. Após sua conclusão, o operador pode encerrar com Ctrl+C **apenas o servidor dedicado iniciado para esta etapa**, nunca um servidor que contenha sessões de terceiros. Se houver timeout de criação ou falha no DELETE, revisar o estado remoto com autorização específica antes de uma nova tentativa; não limpar/resetar/desinstalar apps como resposta automática.

## Testes adicionados e aceite AUT-AND-01.5.3

28 testes unitários adicionados por contagem estática das declarações e expansões: cliente18, runner10. Cobrem configuração sem HTTP, status/conexão, erros HTTP/W3C/JSON/envelope/timeout, identidade, contexto pessoal/ausente, confirmação da troca, métodos HTML, encerramento idempotente, privacidade de captura, classificação, relatórios, preservação do erro original e teardown. Não executados; previsão CHECK523 se a base495 permanecer inalterada, não coleta do runner nem resultado aprovado.

AUT-AND-01.5.3 deve validar pelo operador: CHECK, criação com as capabilities reais retornadas, descoberta/troca, título/origem/body, JSON/exit codes, encerramento exclusivo e falhas controladas sem dados pessoais. Confirmar tratamento de capturas suprimidas e ausência de downloads. Os oito cenários funcionais continuam futuros; não estão implementados nem homologados aqui.


## AUT-AND-01.5.4 - Timeouts e diagnostico - 21/12/2026
Operador: CHECK523/523 aprovado. Smoke fisico no Samsung: validacao/ready/sessao aprovados(3.744s), NATIVE_APP aprovado, descoberta/selecao BLOQUEADA por TIMEOUT em10.014s, captura secundaria~10s, teardown aprovado, identidadeConfirmada=true, estadoRemotoDesconhecido=false, total24.548s. WebView159.0.8154.107 e Chromedriver159.0.8154.112 previamente homologados em01.5.1(9/9). Causa real da demora indeterminada; aumento do limite nao e prova de resolucao.
AUT01.5.2 POS14/29 informado, semanal+3pp; delta5h indeterminado por possivel reset, nao calcular56 para14 como consumo. AUT01.5.4 PRE referencia14/29, previsao2-4pp/0-1pp, Baixo solicitado nao confirmado, triagem3.3; POS indisponivel.
Metodos adicionais: descobrirWebViewHomologacao retorna a literal autorizada; selecionarWebViewHomologacao(contexto) usa descoberta anterior comprovada, sem redescoberta. Sem argumento conserva comportamento composto antigo. Smoke agora tem etapas separadas Descobrir,Selecionar,Confirmar; confirmacao adicional valida o contexto retornado, nao reexecuta descoberta. Nenhuma selecao de contexto arbitrario ou WEBVIEW pessoal.
Relatorio inclui operacoes(method em campo metodo, endpoint sanitizado,duracaoMs,timeoutMs,resultado/codigo), timeouts efetivos e timeoutObservado. TIMEOUT de GETcontexts e POSTcontext distinguidos por esses campos; WEBVIEW_AUSENTE nao significa erro HTTP; CHROMEDRIVER indica somente mencao explicita na resposta de erro, sem causa confirmada ou mensagem privada armazenada.
Captura apos falha de contexto/timeout fica suprimida com CAPTURA_SUPRIMIDA e motivo, sem novoGETcontexts/POSTcontext para recuperar imagem. Em outras falhas, capturarTela exige WebView atual ja autorizada e preserva toda inspecao de privacidade; nao a descobre novamente. Comando que sofreu timeout pode continuar no servidor: nenhum retry ou recuperacao concorrente, apenas teardown da propria sessao em finally.
10 novos testes simulados,38 do executor no total (24cliente/14runner), CHECK533 previsto se base523 preservada; nao executado. Os comandos do operador permanecem os da secao anterior. Antes de novo smoke, verificar manualmente estado do servidor/dispositivo autorizado quando execucao anterior houver ficado indeterminada; nenhum comando ADB/cleanup e executado pelo runner. Limites maiores nao resolvem comprovadamente a causa da demora.


## AUT-AND-01.5.7 - AND01
Operador confirmou CHECK533/533 e cinco smokes fisicos consecutivos aprovados; Appium4.1.0/UiAutomator2 10.8.8, executor e isolamento homologados. Causa inicial da demora WebView permanece indeterminada. AND01 ainda nao homologado. PRE22/30, SOL GPT6.1 Baixo solicitado sem confirmacao efetiva; POS/previsao nao informados nesta etapa, sem inferencia.
Selecao explicita: --cenario AND01; --cenario SMOKE-ANDROID-01 ou ausencia mantem smoke tecnico. Outro valor/duplicado/incompleto bloqueia antes de HTTP.
```powershell
$udidHom = Read-Host "Informe o UDID atual"
npm.cmd run android:smoke -- --udid $udidHom --package com.checking.app.test --cenario AND01
```
Servidor seguro e demais comandos permanecem anteriores. AND01 usa Back keycode4 e app_state pelo protocolo nativo; ativacao e mobile: activateApp fixo via execute/sync (suportado no mapa instalado). Nao e script DOM nem permissao de executar scripts arbitrarios. Guardas cenario/pacote/UDID obrigatorias; current_package/current_activity verificados. Cancelar e Fechar usam atributos reais data-saida-cancelar/data-saida-confirmar. Relatorio cicloVida registra estado nativo1(nao executando) ou3(background), sem confundir perda de foreground com processo morto/activity destruida.
Pre-condicoes: aplicativo test instalado, dispositivo explicito e uso exclusivo durante execucao, sem dados pessoais. Navegacao a raiz pode cancelar rascunhos sem persistir; nao salva/altera registros. Limite12 camadas e esperas condicionais podem bloquear se houver superficie inesperada ou dialogo nativo externo. Falha W3C na conexao apos Fechar somente e aceita se saida for comprovada por estado1/3; timeout permanece BLOQUEADO, sem recuperacao concorrente. Reativacao/contexto limitados nao limpam dados nem repetem sessao. Timeouts preservados integralmente; forceAppLaunch nao implementado.
Novos testes4, CHECK537 previsto sobre base533 do operador; nenhum executado pelo agente. Cinco smokes aprovados sao historicos, nao homologam AND01. Aguardar CHECK e execucao fisica pelo operador antes de aprovar este cenario.


## AUT-AND-01.5.8 - Inicializacao e reconexao - 21/12/2026
Referencia operador CHECK537/537, cinco smokes anteriores aprovados, CPD08 aberto. PRE30/31, SOL GPT6.1 Medio solicitado sem confirmacao efetiva; POS aguardando operador, previsao nao fornecida.
Esta etapa SUBSTITUI a restricao anterior contra forceAppLaunch: agora autorizado true somente no construtor fechado de homologacao, mantendo noReset=true/fullReset=false. Tambem recreateChromeDriverSessions=true, GLOBAL em saidas WebView->nativo. Driver instalado confirma parada/reinicio na inicializacao sem comando de limpeza do executor e descarte do cache Chromedriver ao sair do WebView; reconexao usa androidUseRunningApp, nao relanca o app. Custo adicional por troca e esperado, nao medido. Nao ha segunda estrategia ou sessao Appium extra.
AND01 apos activateApp chama validarInterfaceReativada central, que revalida pacote/Activity e reaproveita as mesmas verificacoes reais de titulo/origem/body do smoke, exigindo ausencia do dialogo. IDs anteriores nao servem na nova interface. Uma recuperacao somente para erro conhecido de janela encerrada durante leitura apos reativacao; timeout/identidade/sessao invalida nao sao recuperados. Cada recuperacao, estrategia e resultado aparecem no relatorio, mesmo se ao final aprovados. POSTcontext200 sozinho nao e aceite. Estados1/3 de saida nao foram reinterpretados como destruicao da activity.
Novos codigos seguros: WEBVIEW_JANELA_ENCERRADA,SESSAO_INVALIDA,REFERENCIA_DOM_OBSOLETA,SESSAO_NAO_CRIADA, fallbackHTTP_W3C. StatusHttp/fase/metodo/endpoint/duracao na operacao, sem mensagem remota. Captura com janela/sessao invalida suprimida ate revalidacao real; politica de privacidade anterior intacta. Nenhum aumento de timeout(30/120/60/90s). Comandos existentes preservados, UDID sempre explicito e atual.
```powershell
npm.cmd run check
$udidHom = Read-Host "UDID atual"
npm.cmd run android:smoke -- --udid $udidHom --package com.checking.app.test
npm.cmd run android:smoke -- --udid $udidHom --package com.checking.app.test --cenario AND01
```
Comandos apenas preparados. Operador devera executar AND01 tres vezes consecutivas com aprovacao integral e novamente apos reiniciar o servidor seguro, sem force-stop manual. Relatorios em pastas exclusivas; nao apagar evidencias anteriores.9 novos unitarios,546 CHECK previsto, nao executado. AND01/estabilizacao ainda nao homologados; causa inicial e duas evidencias individuais faltantes permanecem ressalvas.


## AUT-AND-01.5.9 — AND02 — 21/12/2026
AUT-AND01.5.8/AND01 homologados pelo proprietário21/12: CHECK546/546,smoke sem reinício manual,três AND01 consecutivos e quarto após reiniciar servidor,preservação de dados e reconexão confirmadas,sem intervenção manual no app. DF330/31→42/33,+12/+2pp,previsão anterior5-9/1-2pp. Causa raiz da indisponibilidade inicial WebView continua indeterminada; solução homologada nas condições testadas. Referência publicada e05d3b5aa537a489497ecbf9d97e7bafa5b33cfe; alterações locais preservadas, CPD08 aberto.
AND02 PRE42/33,previsão5-8pp/1-2pp,complexidade7/transversalidade6/abrangência6/triagem6.4,N2 isolado/N3 acumulado. Baixo solicitado sem confirmação efetiva de modelo; POS aguardando operador.
## AND02 — operação
```powershell
npm.cmd run check
$udidHom = Read-Host "Informe o UDID atual"
npm.cmd run android:smoke -- --udid $udidHom --package com.checking.app.test --cenario AND02
```
Smoke continua padrão; AND01 continua selecionável. Registro fechado rejeita desconhecidos antes de HTTP. AND02 não sai/reativa o app: confirma saída somente na raiz e clica Cancelar. Usa Smoke técnico,não AND01 completo como preparação. Capabilities/timeouts homologados preservados.
A execução cria somente um registro financeiro sintético pela UI para testar edição; demais cadastros são não salvos. Marcador deriva de execucao do relatório: AUT-AND02-IDEXEC-edicao. Ficha prévia aberta BLOQUEIA a preparação; não salvar/excluir registros alheios. Back IME pode preceder Back do teste,contado separadamente com pré-condição e ficha preservada. Cada Back do caso ocorre uma vez e comprova camada específica/inferior/ausência de saída antecipada.
Relatório and02 inclui verificacoes,etapas e duração,backs/backsIME/backsTotal,limpeza e marcadorLimpeza (somente dado sintético). Limpeza CONCLUIDA exige identidade única/ID,pacote eActivity test e exclusão com alerta real,pela UI; PENDENTE exige resolução explícita pelo operador,nunca usar pm clear/localStorage.clear ou excluir por índice. Sem acesso a registro TESTE-ISOLAMENTO. Se um timeout acontecer,não fazer limpeza/retry automático. Consulta auxiliar é fixa e somente leitura,com contagens do marcador atual,sem retornar registros.
Novos helpers cliente de XPath/input/atributos/contagens/limpeza são fechados por contexto e execução; nenhuma opção de script ou comando arbitrary foi aberta pela CLI. A única confirmação de exclusão aceita o texto real do fluxo existente e alvo comprovado. Se Android/WebView não expuser esse alerta conforme protocolo,registrar BLOQUEADO e limpeza PENDENTE,não substituir por clique genérico.
Aceite: CHECK integral,AND02 no Samsung,hierarquia/descarte comprovados,registro próprio removido ou pendência resolvida,teardown aprovado e duas execuções consecutivas completas.10 testes novos preparados,556 CHECK previsto,nenhum executado. AND02 implementado aguardando homologação; AND03–08 permanecem futuros.


## AUT-AND-01.5.10 — Retorno após exclusão
Operador confirmou CHECK556/556. Primeiro AND02 físico:00–06 aprovados,descarte comprovado,limpeza concluída,falha posterior BACK_HIERARQUIA_INVALIDA,etapa agregada70112ms,sem timeoutHTTP,teardown aprovado,07–09 bloqueados. PRE59/36,previsão3–6pp/1–2pp,Baixo solicitado sem confirmação efetiva,triagem3.4,N2 isolado/N3 acumulado. POS aguardando operador.
Limpeza e Retorno apos limpeza são etapas independentes. Limpeza comprovada CONCLUIDA permanece assim se Back posterior reprovar. relatorio.and02.retornoPosLimpeza traz antes/depois booleanos; depois pode ser null se leitura não for segura/disponível. Camada residual/IME ou painel não ativo bloqueiam antes do Back,sem tentativa automática de fechar a camada. Contexto nativo reconfere IME após a inspeção WebView. Não aumentar limites nem repetir Back para obter sucesso.4 testes novos,560 CHECK previsto,não executado; aguardar operador.


### AUT-AND-01.5.10 - Sequencia refinada pelo operador
Aplicado pseudocodigo fornecido: exigir limpeza CONCLUIDA, capturar DOM sem troca de contexto, validar camadas, confirmar identidade em nativo, consultar IME/foreground, enviar um Back, verificar foreground/IME, reconectar WebView e comprovar transicao DOM. Removida a consulta nativo-WebView inicial redundante do snapshot, que podia invalidar a observacao de foco antes da acao. Teclado null no snapshot significa nao consultado, nunca falso inferido; valores nativos reais sao acrescentados no checkpoint e aposBack. Sem retry ou aumento de limites. Testes existentes adaptados e ordem DOM-identidade-IME-Back-WebView explicitamente verificada; quantidade560 prevista mantida, sem execucao. Causa fisica anterior continua indeterminada. Sem nova medicao DF3 fornecida para esta continuacao; referencia anterior59/36 nao tratada como nova leitura.

## AUT-AND-01.5.13 - Coleta isolada pelo operador
Causa indeterminada; sem correcao permanente. Ver diagnosticos fisicos e limitacoes em [DECISOES_TECNICAS](DECISOES_TECNICAS.md#aut-and-01513---diagnostico-dirigido---21122026). .11 regulariza a continuacao anteriormente identificada .10; .12 sem Codex. CHECK560/560 informado, nao reexecutado.
Pre-condicao: servidor Appium seguro existente e exclusivo, ADB no PATH, dispositivo autorizado desbloqueado, pacote com.checking.app.test instalado, tela inicial sem dialogos/rascunhos/menu. O diagnostico cria um registro sintetico1,00, exclui pela UI e tenta um Back pelo contrato existente. Capabilities atuais podem relancar o app na criacao da sessao; isso nao e uma correcao nem reinicio apos falha. Nao executar no aplicativo pessoal.
```powershell
$udidHom = Read-Host 'UDID atual do dispositivo de homologacao'
node scripts/android/diagnostico-confirmacao.cjs --udid $udidHom --package com.checking.app.test --cenario AND02
```
Comando preparado, NAO executado. Evidencias exclusivas em test-evidence/aut-and-diagnostico/<timestamp-UUID>/report.json e foco.json; preservar mesmo resultado inconclusivo. Enviar os dois JSON. Limpeza CONCLUIDA e retorno sao independentes; se PENDENTE, preservar marcador para resolucao pelo operador, nao repetir exclusao. Nenhuma captura ou dumpsys bruto armazenado. Coleta pode alterar timing/consumir deadline; foco HOMOLOGACAO nao prova ausencia de confirmacao nem evento no Capacitor. Resultado positivo isolado nao homologa correcao permanente. Sem testes novos ou alteracoes no executor operacional.

## AUT-AND-01.5.15 — DIAG-AND02-06
Implementado, não executado. A CLI anterior permanece disponível. Usar terminal PowerShell interativo, servidor Appium existente e dispositivo ADB identificado, com APK de homologação instalado e sem camadas ou IME. Não executar sem autorização física específica.

```powershell
$udidHom = Read-Host 'UDID atual confirmado do Galaxy M55 de homologação'
node scripts/android/diagnostico-confirmacao.cjs --udid $udidHom --package com.checking.app.test --cenario AND02 --experimento DIAG-AND02-06
```

Quando solicitado no braço A, verificar que a confirmação é do sintético no aplicativo de teste, tocar somente **OK** uma vez e pressionar **Enter no terminal**. Não pressionar Voltar nem tocar no aparelho no braço B. Se o diálogo esperado não aparecer ou for ambíguo, não confirmar; o prazo existente encerra a tentativa. Não repetir uma exclusão ou Back. O mesmo fluxo medido começa em Financeiro; se a sessão nasce na raiz, acessa pela UI oficial, sem Back preparatório. A origem inicial é registrada por braço para avaliar qualquer diferença de preparação.
Bloqueios: APK/identidade divergente ou indisponível, estado inicial inseguro, janela nativa não distinguível, alerta inesperado, IME/camada residual ou foco inseguro impedem avançar. A bloqueado ou teardown incerto impede B. Limpeza incerta permanece PENDENTE com marcador; não retentar automaticamente. Encerramento individual em finally; listeners são removidos no contexto seguro ou expiram localmente por prazo finito.
Evidências exclusivas: diretório UUID em test-evidence/aut-and-diagnostico, A/report.json e A/foco.json, B equivalentes se iniciado e comparacao.json. Hashes de APKs e tokens de janelas só em memória. Foco por janela visível/Activity, estado do documento, contexto, timestamps de HTTP, constantes de eventos e mudanças das classes previstas. Formato não reconhecido bloqueia de modo seguro. Sonda síncrona não é interposta no HTTP; ADB assíncrono em checkpoints ainda altera a cadência. Enter informa o toque manual, não mede seu instante físico. Evento DOM backbutton é sinal indireto do plugin, não prova do handler; sem captura de logs brutos ou dados pessoais. Não equivale a homologação nem prova completa de causa raiz.


## AUT-AND-01.5.17 — Consulta de foco do DIAG-AND02-06
No Galaxy M55/Android 16, a consulta restrita não retornou os campos de foco; o experimento passa a usar `adb -s <UDID> shell dumpsys window`, com os mesmos limites. O parser correlaciona componente exato, token, usuário Android, visibilidade e display ativo; divergência ou dados insuficientes mantêm o bloqueio. Não usa `dumpsys input` nem grava conteúdo bruto. A CLI antiga permanece inalterada. Seis testes preparados; 570 esperados, não executados. Causa original do Back indeterminada; retomada física só com autorização, pelo comando da seção .5.15.


## AUT-AND-01.5.19 — Confirmação nativa não implementada
O [bloqueio técnico](DECISOES_TECNICAS.md#aut-and-01519--confirmação-nativa-bloqueio-de-implementação) é a falta de comprovação da mesma janela com o alerta pendente após WebView → NATIVE_APP e de um seletor positivo vinculado à mensagem exata. `android:id/message` e `android:id/button1` não estão homologados. AND02 operacional e DIAG-AND02-06 permanecem inalterados; não executar AND02 como homologação de uma correção ainda inexistente. Após comprovação, implementação e autorização física, o ponto de entrada continua: `npm.cmd run android:smoke -- --udid $udidHom --package com.checking.app.test --cenario AND02`, usando o UDID de homologação confirmado.


## AUT-AND-01.5.21 — Homologação do AND02 com aceite nativo
Após autorização física específica, confirmar Appium, ADB e UDID de homologação. O caminho operacional usa o botão positivo nativo comprovado na .20 e nunca cai no W3C. Nenhum Back após confirmação não comprovada ou marcador persistente. DIAG-AND02-06 permanece inalterado em significado (A manual, B W3C). Não tocar ou excluir o sintético da .20 como parte desta rodada.
```powershell
$udidHom = Read-Host 'UDID atual confirmado da homologação'
npm.cmd run android:smoke -- --udid $udidHom --package com.checking.app.test --cenario AND02
```
Validar no relatório: clique positivo único, sem `/alert/accept`, limpeza concluída com marcador ausente, permanência em Meus Planos até um Back pós-limpeza e sessão encerrada. Se bloquear, preservar relatório e marcador; não repetir confirmação ou Back. Seletores e sobrevivência do alerta foram observados fisicamente na .20; o clique automatizado e as respostas dos endpoints nesta cadeia ainda aguardam validação no dispositivo.

## AUT-AND-01.5.25 — Evidências homologadas do AND02

Consolidação documental de 22/12/2026, com dados conferidos e homologados pelo operador, sem nova execução nem modificação das evidências. **AND02 formalmente homologado; confirmação nativa operacional aprovada.** As pendências de execução das seções anteriores são históricas; não são instrução para repetir rodadas aprovadas.

Diretório-base: `test-evidence/aut-and/`. Cada linha referencia seu relatório exclusivo preservado:

| Execução / relatório | Etapas | Descartes | Backs navegação | Backs IME | Backs totais | Retorno pós-limpeza |
|---|---:|---:|---:|---:|---:|---:|
| [1 — 2026-12-22T04-32-42-480Z-326d00bf-e762-45bb-aed4-80b0a66cb068](../test-evidence/aut-and/2026-12-22T04-32-42-480Z-326d00bf-e762-45bb-aed4-80b0a66cb068/report.json) | 23/23 | 14/14 | 19 | 10 | 29 | 7068 ms |
| [2 — 2026-12-22T06-27-09-518Z-4c586adf-d4f8-4a3c-aaf9-31c579291365](../test-evidence/aut-and/2026-12-22T06-27-09-518Z-4c586adf-d4f8-4a3c-aaf9-31c579291365/report.json) | 23/23 | 14/14 | 18 | 10 | 28 | 6591 ms |
| [3 — 2026-12-22T06-31-21-156Z-a279e817-75fd-4a65-9e58-087b32a28b03](../test-evidence/aut-and/2026-12-22T06-31-21-156Z-a279e817-75fd-4a65-9e58-087b32a28b03/report.json) | 23/23 | 14/14 | 18 | 10 | 28 | 6389 ms |
| [4 — 2026-12-22T06-35-54-905Z-c89d9995-1ee3-4c8c-894e-87d71ca15ca7](../test-evidence/aut-and/2026-12-22T06-35-54-905Z-c89d9995-1ee3-4c8c-894e-87d71ca15ca7/report.json) | 23/23 | 14/14 | 18 | 10 | 28 | 6461 ms |
| **Total** | **92/92** | **56/56** | **73** | **40** | **113** | — |

A execução 4 ocorreu após reinicialização do Appium. Resultado físico: **4/4 execuções aprovadas, 4/4 limpezas concluídas e 4/4 retornos ao painel principal confirmados**; zero timeouts, erros secundários ou estados remotos desconhecidos. Retorno pós-limpeza: média **6626,75 ms**, mínimo **6389 ms**, máximo **7068 ms**, amplitude **679 ms**.

CHECK consolidado do operador: **574/574 aprovados**, zero falhas, cancelamentos, skips ou TODO; duração **12885,5942 ms**. Não executado novamente nesta intervenção. Não repetir diagnósticos ou execuções aprovadas sem nova evidência concreta. [Decisão e limites do aceite](DECISOES_TECNICAS.md#aut-and-01525--homologação-formal-do-and02); [continuidade condicionada à autorização](AUT-AND-01-MATRIZ.md#aut-and-01525--estado-consolidado-e-próxima-etapa).

## Continuidade operacional - AUD-01.4.29
Neste ambiente a conexao fisica usa ADB via Wi-Fi, restabelecida por novo pareamento quando necessario. O operador informa o serial ativo; endereco e porta nao sao constantes nem devem ser persistidos em configuracao. Confirmar estado device, modelo SM-M556B e pacote exclusivo de homologacao antes de iniciar. Registrar etapas, bloqueios, resolucoes e evidencias; confirmar cada gravacao local por releitura.

## AUD-01.4.30 - Atualizacao do APK de homologacao
Reutilizado android:sync e :app:assembleHomologacaoDebug, sem repetir web. APK e validacao em test-evidence/AUD-01.4.30-e863dac3a6d74926ab14f4234c169b83. A instalacao por atualizacao e exclusiva do operador apos GUARD Instalar; confirmar serial Wi-Fi ativo, modelo e SHA-256 do base.apk instalado. Nunca tentar desinstalar/limpar se Android rejeitar a atualizacao. A coleta fisica da .29 segue pendente.

## AUD-01.4.30 - Instalacao confirmada
APK test atualizado por adb install -r, SHA-256 confirmado, GUARD 58. Sem desinstalacao ou limpeza. Evidencia: test-evidence/AUD-01.4.30-install-dfeb528d-502c-4690-a751-fc256983c120. Retomada da AUD-01.4.29 pelo Shell; aceite fisico pendente.

## VIS-02 - Encerramento definitivo
Android fisico homologado no pacote com.checking.app.test. ADB TotalTime 922 ms, CDP aprovado e MP4 recuperado; amostra visual aprovada pelo operador com ressalva temporal. Evidencias: test-evidence/AUD-01.4.29-aa5f22b76e2c4c6e8d2f1058ca1a85f0 e test-evidence/AUD-01.4.30-install-dfeb528d-502c-4690-a751-fc256983c120. Encerramentos GUARD 72 e 76; fila livre. Sem nova execucao.

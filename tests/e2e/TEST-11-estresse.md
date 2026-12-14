# TEST-11 — homologacao de estresse COM RESSALVA

## TEST-11.4 — consolidacao definitiva

Encerramento documental **COM RESSALVA**, aguardando autorizacao do responsavel para o encerramento oficial. Resultados consolidados informados pelo responsavel; esta intervencao nao executou testes. As secoes posteriores preservam o planejamento e a evolucao metodologica historicos, nao representam solicitacao de novas execucoes.

| Cobertura | Resultado definitivo |
| --- | --- |
| Inventario e cobertura anterior reaproveitados | 70/70 aprovadas |
| CPU limitada a 4x, 900 registros | 2/2 aprovadas |
| Renderizacao | 2/2 aprovadas |
| Memoria curta apos adequacao metodologica | 2/2 aprovadas |
| Sessao integrada prolongada apos revalidacao | 0/2 aprovadas; duas reprovacoes preservadas |
| Complementacao regular consolidada | **6/8 aprovadas** |
| Diagnostico avulso | 1/1; fora do inventario regular e do denominador 6/8 |

Os 70 resultados anteriores constituem cobertura reaproveitada, nao uma nova bateria executada nesta intervencao. Nao somar indiscriminadamente repeticoes historicas aos testes unicos do inventario.

### Sessao integrada: comprovado e inconclusivo

Cada resolucao realizou vinte ciclos e trinta operacoes registradas, com zero excecoes. Integridade de IDs, contagens e conteudo, persistencia apos recarga e arquitetura temporal AT-01 sem reprovacoes reportadas nessas sessoes. Monitoramento registrou um timer temporal, pico de um e seis assinaturas; tres documentos e listeners constantes dentro de cada fase (371 antes e 373 apos a virada).

As duas reprovacoes finais permanecem relacionadas ao crescimento prolongado do heap: Mobile-360 apos a virada (dispersao de 104 bytes; incrementos minimos de 100944, 4860 e 8764 bytes) e Mobile-390 antes da virada (dispersao de 612 bytes; incrementos de 32288, 12784 e 19980 bytes). Nao foram reclassificadas como aprovadas. [Evidencia final TEST-11.3F.2](../../test-evidence/test-11-3F-2-20261214-085725-d8126dec18c64de6a6902f1bcf1c9e90/resultado.json).

O diagnostico avulso registrou treze coletas, DOM conectado e nos globais constantes em cada fase e os mesmos quinze grupos de raizes destacadas, sem acumulo demonstrado. Esses grupos constantes nao comprovam que cada referencia seja necessaria. [Evidencia TEST-11.3D.2](../diagnosticos/test-evidence/test-11-3D-2-20261214-084049-8058f6dd12cb4296b8461da0048ae083/resultado.json).

A inspecao TEST-11.3G.1 nao identificou historico crescente explicito no monitor do navegador: eventos/gravacoes usam contadores, timers sao removidos e assinaturas permaneceram constantes. Arrays de amostras, operacoes e analises pertencem ao executor Node.js, nao ao heap do navegador medido via CDP. Instrumentacao gera alocacoes, mas sua contribuicao residual nao foi isolada ou quantificada. **Ausencia de defeito funcional ou vazamento de memoria comprovado; origem do crescimento prolongado do heap inconclusiva.**

**Ressalva de homologacao:** nao ha homologacao integral da estabilidade prolongada do heap. Dispersoes de controle e crescimento repetido sao sinais metodologicos, nao prova automatica de vazamento nem garantia estatistica. Os testes exercitam dez minutos reais e virada civil simulada, nao horas de uso, suspensao real do sistema ou aparelhos fisicos. CPU limitada e coleta CDP restringem-se a emulacao Chromium mobile. Nenhum criterio foi alterado neste encerramento para acomodar reprovacoes.

### Inventario e consolidacao global

- Inventario global previsto: **356 unitarios + 432 E2E = 788 execucoes regulares**.
- Consolidacao de evidencias: **776/788 aprovadas (98,48%)**, com doze reprovacoes/ressalvas preservadas; **nao corresponde a uma unica execucao integral** nem a nova regressao realizada nesta etapa.
- Diagnostico avulso 1/1 nao incrementa o inventario regular. Resultados historicos, inclusive todas as reprovacoes anteriores e respectivos JSON, anexos e traces, permanecem preservados; resultados posteriores nao apagam os originais.
- Evidencias historicas pertinentes: [regressao reaproveitada](../../test-evidence/test-10-6-5-20261214-070652-39464344bc8e48649c2a73c87f04974b/), [TEST-11.3B](../../test-evidence/test-11-3B-20261214-080244-4ee7dcdda066498a87ff482b187261e2/), [TEST-11.3C](../../test-evidence/test-11-3C-20261214-080516-65c7ea483641479e9e3e4a7b597a345c/) e evidencia final acima. Esta consolidacao nao exige novas investigacoes, alteracoes de testes ou execucoes.

## Historico — TEST-11.2: complementacao minima

Escopo exclusivo: Chromium Mobile-360 (360x800) e Mobile-390 (390x844).
Nenhuma alteracao no produto, referencias visuais ou evidencias anteriores.

## Reutilizacao e inventario

- [Volume](./volume.spec.cjs): os mesmos quatro volumes existentes; somente o de 900 sera reexecutado com `CHECK_CPU_RATE=4` (duas execucoes).
- [Fixture compartilhada](./support/volume.cjs): extraida do teste original, sem duplicar a geracao dos registros.
- [Sessao integrada](./estresse-sessao.spec.cjs): um novo cenario, duas execucoes; 900 registros iniciais, 180 por modulo, e um registro temporario por operacao.
- [Memoria](./memoria.spec.cjs) e [renderizacao](./renderizacao.spec.cjs): novas assercoes nos cenarios existentes, sem aumentar o inventario.
- Inventario conhecido: 356 unitarios + 432 execucoes E2E em 29 arquivos spec = 788 execucoes totais. Acrescimo: um cenario / duas execucoes Chromium. Nao foi executada coleta dinamica nesta intervencao.
- Selecao proposta: oito execucoes (duas CPU, duas sessao, duas memoria e duas renderizacao); nao repetir os demais 70 casos historicos.

## Sessao e criterios

Dez minutos **reais**, medidos no runner, permitem observar varios disparos reais do scheduler de minuto e crescimento residual entre ciclos. Cadencia de 30 segundos representa pausas de uso, nao espera para fazer assercoes passar. Acoes aguardam sinais de conclusao; espera restante nunca substitui verificacoes. Navegacao por toque percorre os cinco paineis; CRUD usa a API CheckData real e seu caminho de persistencia/renderizacao, nao repete a homologacao dos formularios.

A data civil fica controlada por CheckClock/page.clock: 12/12/2026 23:58 para 13/12/2026 00:01, aproximadamente no quinto minuto real. Esse salto nao equivale a horas de uso real. Retomadas sinteticas exercitam pageshow/visibilitychange; nao homologam suspensao fisica do sistema.

- IDs unicos e contagens exatas; cadastro, edicao e exclusao com conteudo verificado, tres gravacoes e tres eventos de dados por tripla; navegacao e retomadas sem gravacoes extras. Base integral preservada, inclusive apos recarga.
- AT-01: um timer pendente e pico de um; assinaturas temporais constantes; uma notificacao pela mudanca civil, nenhuma duplicacao por retomadas consecutivas no mesmo minuto. Monitor identifica especificamente o callback atual do scheduler; mudancas nesse contrato exigem revisar a instrumentacao, nao dispensar a assercao.
- Heap/DOM/documentos/listeners medidos apos dois frames e GC explicito, no mesmo painel, dados e data civil. Nova referencia aquecida apos a virada evita tratar mudancas legitimas de dia como vazamento. Amostras periodicas e final comparadas com referencia da respectiva fase; metricas e operacoes anexadas mesmo em falha dentro da sessao.
- Criterio historico substituido na TEST-11.3E (nao mais aplicado): referencia da regressao TEST-10.6.5: memoria residual maxima +0,088 MiB; resolucao historica 0,001 MiB; DOM/documentos/listeners sem crescimento. Envelope **proposto previamente**: heap residual ate +0,089 MiB e crescimento estrutural residual <=0. Nao e estimativa estatistica, nem limite universal de dispositivo fisico. A extrapolacao para a sessao com 900 registros ainda precisa ser validada; excedentes exigem diagnostico, nao provam isoladamente vazamento e nao autorizam aumentar o limite retrospectivamente.
- Renderizacao: edicao somente do titulo conserva cardinalidade; reconstrucao legitima admite nos adicionados desde que balanceados pelos removidos; zero mutacoes nos demais modulos, conforme referencia historica. Preservadas as assercoes anteriores.
- Excecoes nao tratadas e rejeicoes de promises: zero. Instrumentacao fica somente no contexto sintetico do teste; nenhum dado real e utilizado.

## Execucao direcionada, somente apos aprovacao

```powershell
powershell.exe -NoProfile -File .\tests\e2e\executar-estresse.ps1
```

O [executor](./executar-estresse.ps1) cria um diretorio exclusivo com timestamp e GUID em `test-evidence/`, com JSON e artefatos separados para CPU e estabilidade. Nao reutiliza diretorios e nao sobrescreve evidencias; restaura as variaveis de ambiente e preserva `trace: retain-on-failure` da configuracao. Duracao esperada: pelo menos vinte minutos reais para as duas sessoes sequenciais, alem da preparacao e dos seis testes curtos. CPU limitada e CDP sao emulacao Chromium, nao homologacao de aparelhos fisicos nem de estabilidade por horas.


## Historico — TEST-11.3E: criterios revisados antes da revalidacao

Fundamentacao: TEST-11.3D e [13 coletas TEST-11.3D.2](../diagnosticos/test-evidence/test-11-3D-2-20261214-084049-8058f6dd12cb4296b8461da0048ae083/resultado.json). CDP 32323/31732 e light-DOM 14655/14305 constantes dentro das respectivas datas; 371/373 listeners; tres documentos, um timer e seis assinaturas. Crescimentos entre blocos de aproximadamente 42,50 e 10,05 KiB nao estabelecem sozinhos vazamento ou margem estatistica. Os 15 grupos destacados mantem os mesmos IDs de raiz (BASE, cartoes/listas, status oculto e SVGs); nao ha evidencia de acumulo nas 13 coletas. Retencao constante nao significa que cada referencia foi individualmente homologada como necessaria; nao foi aberta nova investigacao de produto.

**Antes:** qualquer delta de heap acima de 0,089 MiB ou um unico pico de nos reprovava. O maximo de uma regressao mais precisao de arredondamento nao constitui intervalo estatistico. Constante preservada apenas como metadado historico para compatibilidade com o diagnostico avulso.

**Agora:** tres leituras consecutivas apos estabilizacao e GC por ponto, mantendo todas no anexo. O controle da fase e coletado depois de aquecimento explicito; memoria usa tres navegacoes de aquecimento e cinco blocos de dois ciclos, com data fixa. A sessao conserva dez minutos e controles independentes antes/depois da virada. Nao se compara heap ou DOM de dias distintos. A leitura do coletor tambem aloca memoria: a dispersao do controle registra esse efeito, mas nao o elimina.

- Heap: cada bloco produz faixa minimo/maximo. Dispersao de controle = maximo - minimo das tres leituras iniciais sem trabalho. Incremento minimo entre blocos = minimo atual - maximo anterior. Os tres ultimos incrementos devem nao ser todos superiores a dispersao inicial: se forem, reprovar como **sinal persistente a diagnosticar**, nao como vazamento automaticamente comprovado. Sao tres oportunidades sucessivas de recuperacao apos GC e trabalho repetido, nao um novo teto de bytes ajustado aos valores reprovados. O criterio detecta deslocamentos acumulativos maiores que a variacao de controle; nao usa apenas monotonicidade, nao estima significancia estatistica e pode exigir diagnostico de caches legitimos. Crescimentos menores que o ruido ou vazamentos muito lentos permanecem limite da cobertura.
- Nos: somente reprovar excesso que persiste nas tres leituras consecutivas do ponto. Pico que retorna ao patamar de referencia fica registrado como transitorio, sem aumentar tolerancia numerica. Documentos e listeners permanecem exatos em cada leitura, assim como timer unico, pico unico, assinaturas constantes e ausencia de rejeicoes. Listeners antes/depois da virada sao controles separados; integridade e eventos de persistencia permanecem inalterados.
- Nenhuma regra estatistica universal pode ser inferida desta unica coleta avulsa. Aprovacao futura significa ausencia do sinal definido no horizonte exercitado, nao prova de ausencia de vazamentos. Resultados antigos e reprovacoes nao sao reclassificados. Inventario regular inalterado.

Revalidar somente memoria e sessao (quatro execucoes), sem CPU/renderizacao ja aprovados:

```powershell
$destino = Join-Path (Get-Location).Path ('test-evidence/test-11-3E-' + (Get-Date -Format 'yyyyMMdd-HHmmss') + '-' + [guid]::NewGuid().ToString('N'))
if (Test-Path -LiteralPath $destino) { throw 'Diretorio ja existe' }
New-Item -ItemType Directory -Path $destino | Out-Null
$jsonAnterior = $env:PLAYWRIGHT_JSON_OUTPUT_FILE
try {
    $env:PLAYWRIGHT_JSON_OUTPUT_FILE = Join-Path $destino 'resultado.json'
    npx.cmd playwright test memoria.spec.cjs estresse-sessao.spec.cjs --project=Mobile-360 --project=Mobile-390 --reporter=line,json --update-snapshots=none "--output=$destino/artefatos"
    if ($LASTEXITCODE -ne 0) { throw 'Revalidacao reprovada ou inconclusiva; preservar evidencias' }
} finally { $env:PLAYWRIGHT_JSON_OUTPUT_FILE = $jsonAnterior }
```

Executar o bloco na raiz do projeto; traces retain-on-failure preservados. O executor avulso passa configuracao, JSON e artefatos por caminhos absolutos no diretorio principal test-evidence; evidencia antiga sob tests/diagnosticos permanece intocada. Nenhuma execucao dinamica realizada nesta revisao.

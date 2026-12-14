# TEST-10 — Relatorio consolidado de acessibilidade e cobertura mobile

Escopo: Mobile-360 (360x800) e Mobile-390
(390x844). Preservados testes, assercoes e snapshots existentes.
Cada linha abaixo representa duas referencias: 41 itens / 82 verificacoes.
Data e horario foram separados para preservar a numeracao de 41 itens.

## TEST-10.7 — Encerramento documental submetido a aprovacao

Resultados finais informados pelo responsavel, consolidados sem nova execucao
ou auditoria nesta intervencao. O historico das subetapas abaixo permanece valido
como registro temporal; os totais atuais sao os desta secao.

| Resultado | Aprovados / inventario | Falhas | Duracao | Natureza |
|---|---:|---:|---|---|
| Unitarios finais | 356/356 | 0 | 6,51 s | Rodada integral; zero ignorados e TODOs |
| E2E, regressao integral final | 419/430 | 11 | 29,5 min | Resultado da rodada integral, sem substituir falhas por revalidacoes |
| CSP meta Mobile-360, revalidacao isolada | 1/1 | 0 | 12,6 s | Rodada independente, sem alteracoes no produto |
| E2E consolidado | 420/430 (97,67%) | 10 pendencias remanescentes | Nao se aplica | Integra a revalidacao CSP ao resultado integral; nao e uma rodada unica |
| Global consolidado | 776/786 (98,73%) | 10 pendencias remanescentes | Nao se aplica | 356 unitarios + 420 E2E aprovados; inventario 356 + 430 |

O resultado integral continua sendo 419 aprovados e 11 reprovados. A aprovacao
consolidada de 420 E2E incorpora a revalidacao isolada da CSP meta, sem apagar
a falha original ou declarar uma regressao integral 420/430. Nao somar a
revalidacao ao inventario: permanecem 430 E2E e 786 testes globais.

Os 24/24 novos testes funcionais por toque foram aprovados nos tres motores
(Chromium, WebKit e Firefox), nas resolucoes 360x800 e 390x844. Comprovam o ciclo
automatizado de abertura, preenchimento, cancelamento pelo botao, fechamento,
reabertura sem residuos, salvamento unico e persistencia apos recarregar, nos
quatro modulos. Nao substituem os testes de teclado nem homologam toque fisico.

### Ressalvas de encerramento e UPD-01

- Oito reprovacoes do ciclo de foco por teclado no Firefox permanecem registradas
  como ressalvas, sem causa definitiva comprovada e sem alteracao artificial do
  resultado. Investigacao aprofundada suspensa por decisao do responsavel.
- Duas reprovacoes de ampliacao efetiva de texto a 200% permanecem pendentes.
  Limitacoes reais de acomodacao/quebra de texto nao se confundem com limitacoes
  da simulacao CSS. Permanecem na UPD-01, junto da navegacao assistida por teclado,
  conforme decisao do responsavel; nao impeditivas da homologacao funcional.
- CSP meta: instabilidade observada na rodada integral; nao reproduzida na
  revalidacao isolada Mobile-360 (1/1, 12,6 s), sem mudanca no produto. Causa
  original nao comprovada; manter evidencia e ressalva, nao afirmar correcao causal.
- WebKit: timeout anterior recuperado em revalidacao e nao reproduzido na
  regressao final. Registrar como ocorrencia historica, nao como falha atual
  adicional nem prova de eliminacao definitiva de instabilidade.

### Axe-core e limites de homologacao

O resultado axe anteriormente consolidado foi 32/32 auditorias aprovadas, zero
violacoes automatizadas e 56 ocorrencias inconclusivas: color-contrast, 32
ocorrencias / 1.418 elementos; label-content-name-mismatch, 14 / 78;
aria-required-children, 10 / 10. aria-prohibited-attr deixou de aparecer apos as
correcoes semanticas. Sao resultados existentes, nao uma nova auditoria final.

Comprovados no escopo automatizado: ausencia de violacoes nas regras axe
executadas naquela rodada, contratos semanticos testados, regressoes unitarias
aprovadas e funcionamento dos 24 ciclos por toque. A inspecao do codigo esclareceu
nomes descritivos de botoes simbolicos e listas vazias/preenchidas com listitem,
mas nao converteu os respectivos resultados inconclusivos em aprovacoes axe.

Permanecem inconclusivos ou sem homologacao integral:

- Contraste efetivo em gradientes, pseudoelementos, imagens, sobreposicoes,
  textos curtos e estados sem valor; calculos de pares de cores isolados nao
  comprovam a composicao renderizada inteira nem todos os estados de animacao.
- Interpretacao/anuncio dos nomes simbolicos, listas vazias e mensagens por
  leitores reais; arvore de acessibilidade e atributos ARIA nao comprovam a fala.
- Android/iOS fisicos, TalkBack, VoiceOver, teclado virtual e seletores nativos,
  ergonomia/gestos reais e preferencias nativas de tamanho de texto.
- Navegacao assistida por teclado no Firefox, ampliacao efetiva a 200% e demais
  verificacoes parciais da matriz; a avaliacao futura de 150%/175% nao substitui 200%.

Nao se declara conformidade integral com WCAG. Nao ha impedimento documental
adicional identificado para submeter o encerramento com as ressalvas aceitas pelo
responsavel; nao e encerramento sem ressalvas nem aprovacao de todos os testes.
TEST-10 aguarda aprovacao do responsavel. TEST-11 nao iniciada.

## Resultado consolidado — TEST-10.5.5

Evidencia final da bateria complementar:
[relatorio JSON](../../test-evidence/test-10-5-5-20261214-052006-30c5e1652bf646bab93ce3ac63cd5088/resultado.json)
e [artefatos preservados](../../test-evidence/test-10-5-5-20261214-052006-30c5e1652bf646bab93ce3ac63cd5088/artefatos/).

| Rodada | Execucoes | Aprovadas | Reprovadas |
|---|---:|---:|---:|
| Inicial — TEST-10.5.4.3 | 32 | 21 | 11 |
| Conjunta final — TEST-10.5.5 | 32 | 30 | 2 |

Nove reprovacoes solucionadas e nenhuma nova regressao nessa bateria.
Duracao da rodada final: 275,48 s. Permanecem reprovadas, sem reclassificacao,
as execucoes de "Checklist mobile: ampliacao de texto a 200 por cento" em
Mobile-360 e Mobile-390. Os dez cadastros complementados foram preservados.
Isso nao equivale a uma nova execucao integral de todos os 406 E2E.

Conforme decisao expressa do responsavel pelo projeto, as duas reprovacoes
de ampliacao sao pendencia conhecida, nao impeditiva da homologacao funcional.
A decisao nao aprova esses testes, nao elimina a pendencia de acessibilidade
visual e nao constitui declaracao de conformidade integral com WCAG.

### Correcoes funcionais e metodologicas

- Calendario: [editor de ano](../../calendario/painel.js) restringe o keydown do
  conteiner a eventos originados nele, evitando reabertura por Enter do campo.
  Regressao [unitaria](../calendario-painel.test.cjs) cobre propagacao, fechamento,
  selecao visual/ARIA e conteudo da agenda, preservando AT-01 e CheckClock.
- Financeiro: [formulario](../../financeiro/formulario.js) reutiliza manager.status
  e atribuirStatus dentro do dialog aberto, restaura feedback ao fechar e torna
  erros alcancaveis por rolagem. Regressao [unitaria](../financeiro-formulario.test.cjs)
  verifica campos preservados, falha sem gravacao, semantica, limpeza e nao duplicacao.
- Testes: fixture do Estudo recebeu prioritaria booleana; executor perdeu a ancora
  inicial do filtro; nomes simbolicos passaram a ser consultados no painel ativo,
  distinguindo existencia no DOM de exposicao acessivel.
- Geometria: diferenciar overflow permitido, recorte real e alcance por rolagem
  interna; no textarea financeiro, verificar area util editavel, foco e obstrucao,
  sem exigir integralidade da borda nem ampliar tolerancias arbitrariamente.
- Ampliacao: referencia de tamanhos capturada antes das mutacoes, texto exposto
  ampliado a 200%, medidas posteriores anexadas antes das assercoes, preservacao
  dos diagnosticos e restauracao dos estilos temporarios. Nao houve reducao do
  percentual nem conversao de falhas em aprovacoes.
- TEST-10.5.1–10.5.3: inconclusivos agrupados sem tratá-los como violacoes;
  semantica generica/rotulos estaticos corrigidos e texto do dia atual ajustado
  preservando os efeitos esmeralda. A rodada axe anteriormente registrada teve
  32/32 auditorias aprovadas, zero violacoes e 56 ocorrencias inconclusivas;
  esse resultado historico nao resolve os contrastes ainda indeterminaveis.

## Inventario

- Base informada: 384 execucoes E2E em 27 arquivos spec.
- Novo [checklist-mobile.spec.cjs](./checklist-mobile.spec.cjs): 11 cenarios,
  22 execucoes adicionais nos dois projetos Chromium autorizados.
- Cinco cenarios de cadastro existentes recebem uma verificacao adicional de
  lista preenchida; nao se duplicam cadastro, persistencia ou snapshots.
- Inventario na consolidacao TEST-10.5.5: 406 execucoes E2E / 28 arquivos spec, preservados.
- Resultado unitario registrado naquela consolidacao: 353/353 aprovados, incluindo as duas regressoes
  funcionais de calendario e feedback financeiro. Inventario total: 759 testes
  (353 unitarios + 406 E2E); nao confundir inventario com uma rodada integral aprovada.
- Execucao direcionada: 22 novas + 10 de cadastros complementados = 32.

## Referencias

- N: [navegacao](./navegacao.spec.cjs); R: [responsividade](./responsividade.spec.cjs).
- F: [Financeiro](./financeiro.spec.cjs), [Estudo](./estudo.spec.cjs),
  [Rotina](./rotina.spec.cjs), [Compromisso](./compromisso.spec.cjs),
  [Lembrete](./lembrete.spec.cjs).
- A: [axe/teclado](./acessibilidade.spec.cjs), [helper de foco](./support/acessibilidade.cjs).
- V: [visual](./visual.spec.cjs); G: [grafico financeiro](./financeiro-graficos.spec.cjs).
- C: novos cenarios em [checklist-mobile](./checklist-mobile.spec.cjs):
  C1 = campos/viewport/rolagem (5 cenarios); C2 = erro financeiro;
  C3 = toque/alvos/menu; C4 = calendario; C5 = listas/rolagem;
  C6 = contraste/animacao; C7 = ampliacao textual.

## Matriz atualizada

"A" significa verificacao automatizada implementada;
"P" significa parcial por amostragem ou limitacao tecnica. Nao significa aprovado.
O resultado efetivamente executado consta na consolidacao acima; os codigos de
cobertura nao substituem o status de cada teste nem aprovam os dois casos a 200%.
O estado de cobertura e o mesmo nas duas resolucoes. Validacoes anteriores nao
foram descartadas; os testes originais continuam sendo parte do checklist.

| ID | Item | Base + complemento | Cobertura 360/390 e limite residual |
|---|---|---|---|
| 01 | Abrir cinco paineis | N + C3 | A/A: destino, alinhamento, toque |
| 02 | Navegar entre paineis | N + C3 | A/A |
| 03 | Abrir/fechar menu | N/A/V + C3 | A/A: visibilidade e retorno da interacao |
| 04 | Navegar calendario | C4 | A/A: mes, ano, selecao; seletor de ano real da pagina |
| 05 | Resposta ao toque | F + C1/C3/C4 | P/P: tap emulado; hardware nao homologado |
| 06 | Espacamento/toques acidentais | R + C1/C3 | P/P: geometria, hit-testing e distancias superiores; erro humano manual |
| 07 | Abrir cinco formularios | F/A/V + C1 | A/A |
| 08 | Preencher campos | F + C1 | A/A para campos visiveis; tipos condicionais tambem tem cobertura funcional existente |
| 09 | Seletores de data | F + C1/C4 | P/P: foco, tipo e valor; picker nativo manual |
| 10 | Seletores de horario | F + C1 | P/P: foco, tipo e valor; picker nativo manual |
| 11 | Salvar registros | F preservado | A/A: nao duplicado nos novos cenarios |
| 12 | Cancelar cadastro | F + C1 | A/A: armazenamento inalterado |
| 13 | Fechar formularios | F/A + C1 | A/A: cancelar, Escape e foco no acionador |
| 14 | Mensagens de validacao | F + C1/C2 | P/P: obrigatorios, mensagem nativa, erro de persistencia e exposicao; anuncio real manual |
| 15 | Foco mediante toque | C1 | A/A para campos editaveis visiveis |
| 16 | Teclado solicitado | C1 | P/P: contratos type/inputmode; teclado efetivo manual |
| 17 | Campo em edicao visivel | C1 | P/P: geometria/hit-testing com altura reduzida; teclado nativo manual |
| 18 | Botoes em viewport reduzido | C1 | A/A na simulacao: Salvar/Cancelar integralmente alcancaveis |
| 19 | Restauracao da viewport | C1 | A/A: geometria, valores e reabertura |
| 20 | Rolagem vertical da pagina | C5 | P/P: extremos do documento quando houver overflow; ausencia registrada, nao aprovada como gesto |
| 21 | Listas internas verticais | F + C5 | P/P: dados sinteticos, extremos e ultimo item; gesto de dedo nao homologado |
| 22 | Listas horizontais | G + C5 | P/P: grafico existente e recipientes rolaveis; carrosseis por navegacao C3; swipe nativo manual |
| 23 | Rolagem dos formularios | F + C1 | A/A na simulacao: extremos, campos e rodape |
| 24 | Bloqueios de rolagem | C1/C5 | P/P: fundo parado, recipientes e pagina apos fechar; gestos nativos manuais |
| 25 | Texto sobre gradientes | A/V + C4/C6 | P/P: evidencias computadas; composicoes complexas inconclusivas |
| 26 | Imagens/efeitos | A/V + C6 | P/P: anexos e motivos; intersecao/pintura real exige revisao visual |
| 27 | Animacoes | inicializacao + C6 | P/P: tres fases deterministicas, nao garantia de todos os instantes |
| 28 | Campos preenchidos | F + C1 | P/P: contraste determinavel e inconclusivos anexados |
| 29 | Placeholders | C1 | P/P: contraste/opacidade; ausencia anotada; composicao complexa manual |
| 30 | Estados do calendario | C4 | P/P: normal/passado/hoje/feriado, hover/foco/selecao e feriado hoje/passado; gradientes inconclusivos preservados |
| 31 | Ampliacao textual | C7 | P/P: duas execucoes reprovadas; pendencia conhecida UPD-01, nao impeditiva funcional por decisao do responsavel; preferencia nativa manual |
| 32 | Estrutura assistiva | A + C1/C5 | P/P: papeis/nomes/listas; arvore nao equivale a leitor real |
| 33 | Botoes simbolicos | A + C3 | A/A para nomes esperados, incluindo duvidas desabilitadas; compreensao humana manual |
| 34 | Campos/rotulos | A + C1 | A/A: nome nao vazio e associacao por label ou ARIA; sem enfraquecer axe |
| 35 | Listas vazias/preenchidas | F complementado + C5 | A/A: role, nome, filhos listitem e estado vazio |
| 36 | Anuncio de mensagens | F + C2 | P/P: role/live e contencao no dialog; anuncio sonoro manual |
| 37 | Sobreposicoes | R/V + C1/C3/C7 | P/P: limites, geometria e centro atingivel; toda a pintura nao comprovada |
| 38 | Textos cortados | V/G + C1/C3/C7 | P/P: ranges dos textos diretos em controles/rotulos/titulos; demais textos via referencias visuais |
| 39 | Campos fora da tela | V + C1/C7 | A/A: alcance individual e limites horizontais; rolagem vertical permitida |
| 40 | Identidade visual | V preservado + C6 | P/P: snapshots homologados sem atualizacao e capturas das fases; julgamento visual manual |
| 41 | Retorno apos formulario | F/A + C1 | A/A: painel, foco, reabertura e navegacao |

## Politica dos contrastes

O helper utiliza cores computadas e fundo opaco determinavel, com luminancia
relativa sRGB e limites 4,5:1 ou 3:1 conforme tamanho/peso. Casos determinaveis
insuficientes reprovam com assercao soft (a execucao continua para guardar evidencias,
mas o teste falha). Gradientes, imagens, pseudoelementos, transparencias, sombras,
opacidade, sobreposicoes ou texto fora da viewport sao anexados como inconclusivos,
sem aprovar por inspecao isolada de CSS. Controles desabilitados sao identificados
como sem requisito aplicavel, sem concluir a conformidade do componente.
Nenhuma regra axe foi removida ou desabilitada. Nenhum snapshot novo foi criado.

## Limites e execucao

- Nao e validacao de aparelho fisico, teclado virtual nativo, TalkBack ou VoiceOver.
- Resize, tap, foco e ARIA sao proxies, nao substitutos dessas verificacoes.
- Rolagem programatica testa deslocamento e conservacao dos dados; nao prova
  ergonomia, inercia ou reconhecimento de gestos pelo sistema operacional.
- Amostragem visual nao garante todas as fases/estados de todas as animacoes.
- O cenario C2 preserva a exigencia de feedback acessivel no modal; a correcao
  funcional e seu resultado final estao registrados acima.
- Novos testes ainda podem revelar defeitos ou ajustes necessarios na automacao.
- Executar manualmente o [script PowerShell](./executar-checklist-mobile.ps1).
  Ele cria diretorio exclusivo em test-evidence/, preserva politica existente de
  traces retain-on-failure e nao atualiza snapshots. Nunca reutilizar a pasta.
- Para revisar todo o checklist, combinar essas evidencias com os testes originais
  N/R/F/A/V/G e demais referencias financeiras. A rodada direcionada de 32
  execucoes nao e, isoladamente, homologacao integral dos 82 itens.

## Pendencia conhecida — UPD-01

**UPD-01 — Acessibilidade visual e tipografia responsiva.** Atualizacao futura,
dependente de autorizacao; nao iniciada nesta consolidacao documental.

- Limitacoes reais observadas sob ampliacao: sobreposicao de rotulos financeiros,
  corte de titulo em 360px e acomodacao insuficiente de textos/controles em caixas
  rigidas. As evidencias normais consultadas nao demonstram os mesmos cortes;
  isso nao homologa todos os estados de uso normal.
- Limitacoes metodologicas: alteracao CSS de font-size nao reproduz integralmente
  zoom do navegador ou preferencia do sistema; elementos decorativos, heranca,
  placeholders/pseudoelementos com fonte propria e medidas nao determinaveis
  exigem tratamento explicito. Essas limitacoes nao anulam cortes reais.
- Escopo futuro: dimensionamento flexivel, quebra de texto, adaptacao dos
  componentes, avaliacao progressiva de 150%, 175% e 200% e preservacao da
  identidade visual, incluindo acabamento esmeralda, sombras e efeitos metalicos.
- Incorporar a investigacao futura da navegacao assistida por teclado e do ciclo
  de foco entre motores, incluindo as ressalvas Firefox da TEST-10.6.3D. A
  ampliacao a 200% continua pendente; nenhuma dessas frentes esta homologada.
- Priorizar ajustes localizados de quebra/acomodacao; reformulacoes estruturais
  somente quando justificadas pela usabilidade e autorizadas. Os patamares de
  150% e 175% sao diagnosticos progressivos, nao substitutos da meta de 200%.
- Permanecem sem homologacao integral: aparelhos fisicos Android/iOS, teclado e
  seletores nativos, TalkBack/VoiceOver e anuncio efetivamente ouvido, ergonomia
  e gestos reais, contrastes inconclusivos de composicoes/gradientes/imagens,
  todas as fases de animacao e verificacoes visuais/manuais residuais da matriz.
- Nao declarar conformidade integral WCAG a partir de axe sem violacoes,
  arvore de acessibilidade, emulacao ou aceite funcional com pendencia conhecida.

Esta consolidacao apenas registra evidencias e decisoes existentes: nao executa
testes, nao altera codigo ou snapshots e nao modifica/exclui evidencias anteriores.

## TEST-10.6.3D — Ressalva Firefox e validacao funcional independente

Por decisao do responsavel, suspensa a investigacao aprofundada do ciclo de foco
por teclado no Firefox. As oito reprovacoes (Estudo, Rotina, Compromisso e Lembrete,
Firefox-Narrow-360/390) permanecem ressalvas de homologacao, com causa definitiva
nao comprovada. Nao foram excluidas, ignoradas, enfraquecidas ou aprovadas.
Preservar [evidencias originais](../../test-evidence/test-10-6-2-20261214-052828-1597ee8ef1b54b42869ca6e171559bf7/)
e quaisquer resultados posteriores 0/8, inclusive os da tentativa C.1.

Revertida somente a intervencao C.1: [helper](./support/acessibilidade.cjs) recuperou
o estado anterior com as correcoes precedentes; removido o arquivo de oito testes
unitarios exclusivo daquela tentativa. Preservada a restauracao explicita do
acionador implementada na B.1 em script.js e suas tres regressoes unitarias.

A cobertura funcional de cadastro ja existia, mas os ciclos completos de
cancelamento/reabertura estavam acoplados ao helper de teclado. Acrescentados
quatro cenarios minimos aos arquivos existentes, usando
[um helper compartilhado](./support/formulario-toque.cjs): abertura, preenchimento,
cancelamento pelo botao, fechamento, reabertura com valores iniciais, salvamento
com uma unica notificacao e persistencia apos reload. Nao utilizam Escape ou o
helper de foco; nao substituem os testes originais. Dados sinteticos em contextos
Playwright isolados. Navegacao inicial reaproveita os beforeEach existentes;
abertura/cancelamento/salvamento usam tap. Nao e homologacao de aparelho fisico.

Inventario previsto na preparacao da TEST-10.6.3D (historico; resultado final na TEST-10.7):

- 356 unitarios existentes; ultimo resultado integral 356/356 na B.1.
  Os oito unitarios exclusivos de C.1 foram removidos por autorizacao expressa.
- 406 E2E anteriores preservados + quatro novos cenarios nos seis projetos
  existentes = 24 execucoes adicionais previstas, total 430 E2E / 28 arquivos spec.
  Os titulos respeitam os filtros existentes; configuracao nao modificada.
- Total previsto: 786 (356 unitarios + 430 E2E), nao uma nova rodada aprovada.
- Selecao funcional Firefox proposta: quatro cenarios x duas resolucoes = oito
  execucoes, pendentes de autorizacao naquele momento. Na consolidacao final,
  os 24/24 ciclos por toque nos tres motores foram aprovados; as oito falhas de
  teclado continuam separadas.

### PowerShell — executar somente apos autorizacao

```powershell
$execucao = Join-Path $PWD ("test-evidence/test-10-6-3D-" +
    (Get-Date -Format "yyyyMMdd-HHmmss") + "-" + [guid]::NewGuid().ToString("N"))
if (Test-Path -LiteralPath $execucao) { throw "Diretorio de evidencias ja existe." }
New-Item -ItemType Directory -Path $execucao -ErrorAction Stop | Out-Null
$jsonAnterior = $env:PLAYWRIGHT_JSON_OUTPUT_FILE
try {
    $env:PLAYWRIGHT_JSON_OUTPUT_FILE = Join-Path $execucao "resultado.json"
    $artefatos = Join-Path $execucao "artefatos"
    npx.cmd playwright test estudo.spec.cjs rotina.spec.cjs compromisso.spec.cjs lembrete.spec.cjs `
        --grep "por toque" --project=Firefox-Narrow-360 --project=Firefox-Narrow-390 `
        --output="$artefatos" --reporter=line,json --update-snapshots=none
    if ($LASTEXITCODE -ne 0) { throw "Validacao reprovada; preservar evidencias em $execucao" }
} finally {
    $env:PLAYWRIGHT_JSON_OUTPUT_FILE = $jsonAnterior
}
```

Mantida a politica de traces existente (retain-on-failure), sem sobrescrever
evidencias, alterar snapshots ou declarar conformidade integral WCAG.

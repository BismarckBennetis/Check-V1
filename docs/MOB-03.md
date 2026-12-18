# MOB-03 — Scroll Snap inteligente

Implementação autorizada em `feat/android-apk`, base conferida `5127008`, 17/12/2026. KISS / PROT-MOBILE-01: somente 360×800 e 390×844. Sem alterações de CSS, dimensões, ordem ou DOM; AND-01.2, MOB-02 e navegação dos seis botões mantidas. Nenhum teste, check, sincronização, compilação, commit, push, merge ou deploy executado.

## Decisão localizada e critérios

O carrossel existente usa snap horizontal obrigatório. Snap CSS vertical permanente não permite distinguir intenção, abertura ou retomada; por isso observadores passivos de toque decidem somente o destino e usam `window.scrollTo` nativo, sem cancelar gesto ou implementar animação própria. O destino compartilhado pelos cinco painéis é o início interno da faixa, descontando o deslocamento do visual viewport. Nenhuma rolagem é feita na inicialização/retomada.

Limites centralizados no bloco MOB-03 de [mobile.js](../mobile.js): forte ≥90px; menor ≥40px, dois consecutivos na mesma direção em até 1000ms; predominância vertical ≥1,6× horizontal; duração ≤900ms; deslocamento real da página ≥8px na direção do gesto. Aguardar 160ms sem scroll, desistindo após 1400ms; bloqueio de repetição por 900ms após encaixe. Movimento reduzido usa `instant`, caso contrário `smooth`. Posições intermediárias são livres abaixo desses critérios. Retorno intencional usa destino zero.

Listas que ainda podem consumir o gesto no início ou término têm prioridade, inclusive quando chegam ao limite durante o gesto; nesse caso o retorno exige novo gesto. Botões, links, seletores, formulários, barras, edição ativa, menus, diálogos e Meus Planos não iniciam encaixe. Horizontal, multitoque, cancelamento, clique, teclado, perda de foco, resize e ciclo de vida cancelam pendências. Rolagem programática isolada não inicia snap; toque durante rolagem ainda ativa é ignorado. Não corrigir para trás se a inércia já ultrapassou o painel. Listeners não alteram captura de ponteiro, persistência ou handlers existentes.

## Testes preparados — execução exclusiva pelo operador

- [Node](../tests/mobile-snap.test.cjs): estados, estabilização, limiares, sequência/expiração/inversão, horizontal, duração, prioridade de listas, controles, sobreposições, cancelamentos, multitoque, repetição, retomada e movimento reduzido.
- [Integração mobile](../tests/e2e/mobile-snap.spec.cjs): abertura, posição programática livre, dimensões preservadas, encaixe/retorno em cinco painéis e dois gestos menores. Eventos sintéticos verificam decisão/layout, não gesto físico ou inércia.
- Reaproveitar regressão AND-01.2 e [MOB-02](MOB-02.md), sem inferir aprovação dos resultados históricos após esta mudança.

Comandos preparados, **não executados**. A restrição expressa desta entrega adia inclusive `npm.cmd run check`; o operador deve executá-lo antes de homologar ou avançar. Cada execução cria diretório novo, preservando resultados inconclusivos. Incluir `test-evidence/` nos backups.

```powershell
$evidencia = Join-Path (Get-Location) ('test-evidence/mob-03-' + [guid]::NewGuid().ToString())
New-Item -ItemType Directory -Path $evidencia -ErrorAction Stop | Out-Null
npm.cmd run check *> (Join-Path $evidencia 'check.log')
if ($LASTEXITCODE -ne 0) { throw 'Check reprovado; preservar evidencias e interromper.' }
$env:PLAYWRIGHT_JSON_OUTPUT_FILE = Join-Path $evidencia 'resultado.json'
try {
    npx.cmd playwright test tests/e2e/mobile-snap.spec.cjs tests/e2e/mobile-scroll.spec.cjs --project=Mobile-360 --project=Mobile-390 --output=(Join-Path $evidencia 'artefatos') --reporter=list,json
    if ($LASTEXITCODE -ne 0) { throw 'Resultado reprovado/inconclusivo; preservar evidencias.' }
} finally {
    Remove-Item Env:PLAYWRIGHT_JSON_OUTPUT_FILE -ErrorAction SilentlyContinue
}
```

## Homologação Android pendente

Nas duas resoluções e cinco painéis: conferir abertura/retomada sem snap, calendário e posições intermediárias, gesto forte/dois menores, retorno com listas no meio e no topo, inércia longa e ausência de oscilação. Conferir seis botões, gestos horizontais/diagonais, barras, menus, formulários, seletores, teclado, reduced-motion e voltar nativo AND-01.2. Não homologar se houver regressão. Capturas exportadas pelo operador, se necessárias, em Downloads. Não avançar sem validação/autorização.

## DF3 v2.7 — nova linha de base

Pré/pós X/Y/Z, capacidade/ocupação e crescimento líquido de contexto, modelo/effort efetivamente confirmados, consumo observado 5h/semanal em p.p., logs medidos em bytes e retrabalho quantitativo: indisponíveis. Nenhuma troca de modelo presumida. INPUT estimado: ~9000 tokens; OUTPUT visível estimado incluindo comandos: ~6500 tokens; proporção ~0,72. Método: aproximação manual do texto desta atividade (ordem de grandeza), sem tokenizer/faturamento; logs de ferramentas separados, não somados ao OUTPUT. Um objetivo implementado, zero problemas homologados; execução e Android pendentes. Revisão estática localizada, sem diagnóstico amplo ou agentes paralelos.

## MOB-03.1 - Alcance do destino - 17/12/2026

Evidencias informadas pelo operador: Node 387/387; MOB-02 16/16; MOB-03 8/14. Mobile-360 aprovado; Mobile-390 com seis falhas e residuo comum de 33,890625px. Arquivos de evidencias brutas nao consultados nesta correcao; valores registrados como relato do operador, sem nova execucao.

Causa comum identificada por revisao estatica: o destino absoluto calculado em topoPainel nao era confrontado com o maximo nativo (scrollHeight - clientHeight). Os cinco paineis compartilham altura de 725px; aumentar a altura do viewport reduz o alcance disponivel, podendo tornar o destino inalcançavel. O navegador limita scrollTo ao fim do documento, deixando residuo no topo. O desvio identico e a aprovacao em 800px sao consistentes com essa limitacao; a diferenca exata entre destino e maximo devera ser confirmada pelas assercoes geometricas preparadas, nao foi medida pelo agente.

Correcao em mobile.js: somente depois da intencao aprovada e antes de scrollTo, calcular ceil(destino - maximo) e, se positivo, acrescentar apenas essa falta ao padding inferior computado do body. Nao alterar destino, tolerancia, dimensoes dos paineis, posicionamentos iniciais ou criterios de gesto. A reserva aumenta exclusivamente o fim rolavel; nao existe compensacao fixa para 390px. Manter a reserva durante o retorno suave e restaurar o valor inline/prioridade anteriores ao chegar ao inicio. Em resize, complementar o alcance apenas se ja houver reserva ativa, sem encaixe automatico. Sem alteracoes em AND-01.2, MOB-02, CSS ou DOM.

Testes preparados: mock Node passa a simular limite nativo, cobrindo falta de alcance em alturas 800/844, reserva somente quando necessaria, preservacao/restauracao de padding e resize; E2E dos cinco paineis acrescenta verificacao de destino <= maximo e restauracao do padding no retorno. Tolerancia original <3px mantida. Utilizar os comandos acima com diretorio de evidencias novo; nenhuma evidencia anterior foi alterada. Nenhum teste/check, sincronizacao ou compilacao executado; sem commit/push/merge/deploy. Correcao pendente de testes e homologacao pelo operador.

DF3: nova linha de base desta correcao. Pre/pos X/Y/Z, capacidade/contexto, crescimento liquido, modelo/effort efetivamente confirmados, consumo 5h/semanal em p.p. e logs em bytes indisponiveis. INPUT estimado ~6000 tokens; OUTPUT visivel incluindo comandos ~3300; proporcao ~0,55. Aproximacao manual por volume textual, nao tokenizer ou faturamento; logs separados, nao somados ao OUTPUT. Um objetivo corrigido estaticamente, zero novos problemas homologados; retrabalho MOB-03.1 por alcance insuficiente.

## MOB-03.2 - Tres estados estaveis - 17/12/2026

Esta secao substitui a estrategia de runtime e os testes direcionados das MOB-03/MOB-03.1 acima; o historico e as evidencias anteriores permanecem preservados. A estrategia anterior foi funcionalmente reprovada no Android, conforme operador. Branch feat/android-apk e HEAD/base publicada 5127008 conferidos; alteracoes pendentes preservadas.

### Estrategia vigente

Um unico controlador no inicio de mobile.js substitui integralmente o bloco anterior (inclusive a reserva no padding do body). Estados 0/1/2 correspondem a Visao geral/Area operacional/Area final. Os pontos sao zero, topo absoluto interno da faixa e maximo nativo scrollHeight - clientHeight. O estado de origem e capturado no touchstart, nunca inferido da posicao atingida pela inercia no fim do gesto. Cada decisao permite apenas -1/0/+1 estado, inclusive em gestos extremos ou nos limites fisicos. Nao ha gravacao em armazenamento ou alteracao de dados.

A geometria e calculada no primeiro deslizamento vertical elegivel, nao na abertura. Quando o fim natural nao comporta o estado operacional seguido de um estado terminal distinto, a extensao minima fica ANTES do rodape, via acrescimo dinamico a sua margem superior: ceil(topo operacional + altura real do rodape - maximo nativo), somente se positivo. Assim, o estado final continua sendo o fim fisico com o rodape visivel, sem padding vazio depois dele. Nao ha offsets por resolucao, novos elementos DOM, alteracao de alturas dos paineis ou estilos visuais/internos do rodape. A margem inline anterior e sua prioridade sao restauradas ao completar o retorno a Visao geral. Abertura original intacta; resume/navegacao nao iniciam encaixe. Resize com sessao de snap ativa recalcula o alcance e reencaixa o mesmo estado; fora dela nao dispara rolagem.

### Criterios centralizados

- Toque simples abaixo de 10px nao dispara. Deslizamento vertical de 10 a 39px retorna ao mesmo estado, assim como um moderado isolado ou gesto lento.
- Forte >=90px; moderado >=40px, dois na mesma direcao e estado em ate 1600ms; duracao maxima de intencao 900ms e predominancia vertical >=1,6x horizontal. A janela moderada inclui o retorno ao estado apos o primeiro gesto.
- Aguarda 160ms sem scroll, com prazo de inercia de 1200ms por fase. A decisao fica congelada enquanto a inercia termina; scrollTo nativo interrompe a inercia residual e executa smooth (instant com prefers-reduced-motion). Nova verificacao de assentamento corrige eventual residuo para o MESMO destino, sem avancar outro estado; precisao interna 2px, testes continuam exigindo <3px.
- Listas internas tem prioridade no inicio e no termino do gesto. Se a lista atingir o limite e transferir deslocamento ao documento no mesmo gesto, o controlador retorna ao estado original; so um novo gesto elegivel pode transicionar. Nenhum listener cancela touchmove/preventDefault ou captura o ponteiro.
- Horizontal, multitoque, cancelamento, botoes/links/barras, calendario interativo, campos, formularios, dialogos, menu e Meus Planos nao iniciam transicao. Navegacao/teclado/ciclo de vida interrompem pendencias; nao se aplica encaixe a scroll programatico isolado. AND-01.2 e os handlers homologados de MOB-02 nao foram modificados.

### Validacao preparada, nunca executada pelo agente

[Node](../tests/mobile-snap.test.cjs) foi atualizado para a nova maquina: 01-02-03-02-01, gestos extremos sem saltos, curto/toque, moderados/expiracao/inversao, limite interno, horizontal/controles/dialogo/edicao/Meus Planos/multitoque, cancelamentos, retomada, reduced-motion, resize e prazo de inercia. Mocks simulam limites fisicos; nao equivalem a teste de toque do navegador.

[E2E](../tests/e2e/mobile-snap.spec.cjs) foi substituido por Input.dispatchTouchEvent CDP real. Nao usa TouchEvent sintetico nem scrollTo para produzir o disparo. Cobre cinco paineis e as duas viewports aprovadas, ida/volta, gestos extremos, rodape completo e design/dimensoes preservados, curtos/dois moderados, reduced-motion, lista real com overflow de fixture temporaria e carrossel horizontal/seis botoes. Fixture acrescenta apenas conteudo para garantir overflow, nao desloca a pagina ou a lista por script. Os resultados anteriores nao homologam esta estrategia.

Execucao exclusivamente pelo operador em PowerShell: usar o bloco de comandos existente neste documento, criando NOVO diretorio mob-03-UUID em test-evidence, com npm.cmd run check e os dois arquivos E2E mobile-snap/mobile-scroll, somente projetos Mobile-360 e Mobile-390 e --output explicito. O comando check permanece obrigatorio antes de homologacao, mas NAO foi executado por restricao expressa desta entrega. Nao sobrescrever evidencias, inclusive inconclusivas; incluir test-evidence nos backups. Testar menus/formularios/seletores/calendario/AND-01.2 e superficies reais no Android, inclusive sequencias rapidas e inercia. Exportacoes de capturas pelo operador, se necessarias, em Downloads.

Nenhum teste, sincronizacao, compilacao, commit, push, merge ou deploy executado. Aguardar resultados do operador e homologacao funcional Android; nenhuma aprovacao inferida.

DF3 nova linha de base: pre/pos X/Y/Z, capacidade/ocupacao e crescimento liquido de contexto, modelo/effort efetivamente confirmados, consumo observado 5h/semanal em p.p., logs em bytes e retrabalho quantitativo indisponiveis. INPUT estimado ~14000 tokens; OUTPUT visivel incluindo comandos ~8000; proporcao ~0,57; aproximacao manual de ordem de grandeza por volume textual, sem tokenizer/faturamento. Logs separados, nao somados ao OUTPUT. Um objetivo implementado, zero problemas homologados nesta etapa; retrabalho explicito: substituicao funcional da estrategia anterior, nao acumulacao de patches. Sem agentes paralelos ou diagnostico amplo.

## MOB-03.3 - Cadencia real dos gestos CDP - 17/12/2026

Resultados informados pelo operador: Node 389/389, MOB-02 16/16, MOB-03.2 5/18, 13 falhas. Leitura direta, sem extracao ou alteracao dos ZIPs, dos traces Financeiro-Mobile-390 (pasta mobile-snap-MOB-03-2-tres--511f7-sos-sem-saltos---Financeiro-Mobile-390) e curtos-Mobile-390 (pasta mobile-snap-MOB-03-2-curto-b5b4e-do-e-dois-moderados-avancam-Mobile-390), ambos em test-results. Nenhum teste executado.

Evidencia geometrica do Financeiro: inicial y=0, operacional=555.890625, maximo=522; apos primeiro gesto y=556, operacional=555.890625, maximo=605, rodapeTopo=843.890625, rodapeBase=892.890625, viewport=844. Logo a margem dinamica criou alcance; o segundo gesto deixou y=556, exatamente 49px antes do final 605. Nao ha fundamento para compensar destino, aumentar tolerancia ou substituir geometria por CSS com base nesse caso.

Causa identificada no estimulo de integracao: os 12 round-trips CDP, esperas e hold nao garantiam o contrato temporal. test.trace registra inicio do envio touchStart/touchEnd do segundo gesto forte em 186891.654/187910.321ms (1018.667ms); limite do produto=900ms. No trace dos moderados: primeiro em 253940.454/254860.056ms (919.602ms), segundo em 255592.300/256469.029ms (876.729ms); terminos separados por 1608.973ms, janela=1600ms. Geometria nesse caso permaneceu y=0 e maximo=522: residuo 555.890625 corresponde a nao sair da Visao geral. Horarios sao do envio dos comandos no host, nao timestamps dos eventos DOM. Sao evidencia concreta de cadencia nao controlada; os traces nao registram alvo/hit-test nem touchcancel da pagina, portanto NAO comprovam recebimento/classificacao DOM, cancelamento indevido ou causa de todas as outras onze falhas.

Correcao fundamentada aplicada apenas ao gerador de gestos em tests/e2e/mobile-snap.spec.cjs: seis movimentos CDP em vez de doze, mesmos pontos inicial/final, deslocamentos, cenarios e assercoes. Sem scroll artificial. Adicionados observadores passivos temporarios de touchstart/touchend/touchcancel, removidos em finally, e anexo JSON por gesto com alvo, coordenadas e timestamps do navegador. Precondicoes exigem sequencia nativa start/end sem cancelamento e duracao <=900ms; host excessivamente lento falha explicitamente, nao aprova por tolerancia. Os anexos permitem conferir tambem intervalo entre moderados e superficies atingidas. Tolerancia de encaixe <3px e limites do produto mantidos.

Nao alterado mobile.js, CSS, AND-01.2, MOB-02, design ou dados: sem evidencia DOM nao seria fundamentado modificar cancelamentos, intencao, inercia ou o controle funcional. Os unitarios existentes foram reutilizados como evidencia informada, nao reexecutados nem considerados homologacao Android. A proxima execucao pelo operador deve usar os comandos existentes com diretorio exclusivo em test-evidence, preservar ZIPs/contextos/capturas atuais e anexos novos; incluir evidencias nos backups. Nenhuma sincronizacao, compilacao, commit, push, merge ou deploy. Aguardar operador e Android; nao declarar resolucao das 13 falhas antes dos novos resultados.

DF3 nova linha de base: X/Y/Z pre/pos, capacidade/contexto e crescimento liquido, modelo/effort confirmado, consumo observado 5h/semanal em p.p., logs em bytes indisponiveis. INPUT estimado ~11000 tokens, OUTPUT visivel incluindo comandos ~5000, proporcao ~0.45; aproximacao manual textual de ordem de grandeza, nao tokenizer/faturamento; logs separados nao somados. Zero novos problemas homologados; retrabalho: cadencia e observabilidade do teste nativo. Sem agentes ou diagnostico amplo. Uma tentativa de leitura com python indisponivel foi substituida por leitura ZIP nativa .NET, sem gravacao de evidencias.

## CKP-369 / MOB-03.4 - Dois estados e rodape natural - 17/12/2026

Revisao funcional autorizada pelo proprietario; substitui o fluxo de tres destinos das secoes anteriores. Branch feat/android-apk conferida. Alteracoes pendentes e todas as evidencias preservadas. Nenhum teste/check, sincronizacao, compilacao, commit, push, merge ou CPD executado.

Decisoes implementadas no controlador existente mobile.js:
- Dois destinos exclusivamente: zero e topo absoluto interno do carrossel menos visualViewport.offsetTop e margem de 10px. Sem destino automatico maximo/rodape. Inicializacao e retomada continuam sem encaixe automatico.
- Mantida extensao minima dinamica antes do rodape, calculada apos gesto elegivel usando a altura real dele, para garantir alcance do operacional e trecho final naturalmente rolavel nas duas viewports. Nao e um terceiro ponto de encaixe. Restaurar margem original ao concluir retorno ao inicio. Nenhuma dimensao de painel, conteudo ou estilo interno do rodape foi alterado.
- Gesto forte >=90px ou dois moderados >=40px na mesma direcao/estado em ate1600ms; predominancia vertical 1,6x; removido o veto por duracao total. No Estado01, geometria real do cabecalho (bottom <= topo do visual viewport) observada por scroll/move e conferida ao soltar: invisibilidade continua >=150ms tambem caracteriza intencao ascendente. Se reaparecer durante o gesto, contagem reinicia. Deslizamentos verticais menores retornam ao estado de origem; toque abaixo de10px permanece toque.
- Origem sobre painel determinada por retangulos reais dos filhos do carrossel, incluindo transformacoes visuais. Estado02 + gesto ascendente externo nao cria pendencia ou snap: navegador controla o acesso ao rodape. Gesto externo curto de retorno pode permanecer no trecho natural abaixo do operacional; reverso intencional retorna ao Estado01. Dentro do painel nao se avanca ao rodape: retorna ao operacional, respeitando consumo das listas internas.
- A faixa externa existente do layout mobile (gutter lateral) e reaproveitada sem alargar/redesenhar componentes nem criar botao/novo elemento DOM. E2E verifica hit-test em x=2 fora do carrossel antes de testar rodape por gesto CDP. Nao foi presumida homologacao fisica dessa area no Android; operador deve confirmar a acessibilidade nas duas resolucoes.
- Uma pendencia por vez: novos gestos enquanto ha assentamento nao criam outra decisao; assentamento aguarda soltura dos dedos antes de continuar. Mantidos prazo de inercia1200ms, quietude160ms, precisao interna2px, scrollTo nativo e reduced-motion. Nenhum mecanismo CSS snap vertical concorrente adicionado; CSS existente nao modificado.
- Listas internas, carrossel horizontal, controles, calendario, formularios, seis botoes e handlers AND-01.2/MOB-02 preservados. Nao altera persistencia ou dados. Interrupcoes de ciclo de vida/menus/controles continuam protegidas. Escopo somente mobile <=652px; validacao limitada a360x800 e390x844.

Testes adaptados, NAO EXECUTADOS: tests/mobile-snap.test.cjs cobre fluxo01-02-01, margem10px, gestos curtos/lentos3500ms, ocultacao150ms real do cabecalho (com controles abaixo do limite), moderados, repeticoes durante assentamento, rodape externo e retorno, listas, horizontal/controles/cancelamentos, resize e reduced-motion. tests/e2e/mobile-snap.spec.cjs usa apenas toque CDP nativo para disparo, conserva anexos por gesto, remove o teto900ms obsoleto conforme nova especificacao e acrescenta gesto prolongado >=1200ms, margem10px, hit-test externo, rodape natural, repeticao e reverso. Mantidas as assercoes de scrollLeft crescente e encaixe horizontal do cenario anteriormente falho Mobile-390, sem relaxamento de tolerancia <3px. Os cenarios do terceiro destino foram substituidos por verificacao do rodape natural, conforme nova especificacao, nao excluidos para obter aprovacao.

Execucao PowerShell exclusivamente pelo proprietario: comandos ja preparados neste documento (npm.cmd run check; E2E mobile-snap/mobile-scroll, projetos Mobile-360/Mobile-390), com novo diretorio UUID em test-evidence e --output exclusivo. Preservar resultados anteriores, inclusive test-results, traces e inconclusivos. Incluir evidencias nos backups; capturas exportadas, se necessarias, em Downloads. Nenhuma nova homologacao: validar Android real, especialmente gutter externo, cabecalho oculto durante gesto longo, rodape, listas nos limites e horizontal Mobile-390 antes de avancar.

DF3 nova linha de base: X/Y/Z pre/pos, capacidade/ocupacao e crescimento liquido do contexto, modelo/effort efetivamente confirmados, consumo5h/semanal em p.p., logs em bytes e retrabalho quantitativo indisponiveis. INPUT estimado ~10000 tokens, OUTPUT visivel incluindo comandos ~5600, proporcao ~0,56. Aproximacao manual textual de ordem de grandeza, nao tokenizer/faturamento; logs separados nao somados. Um objetivo implementado, zero problemas homologados; retrabalho: revisao funcional autorizada para dois estados, nao alegacao de correcao comprovada de toda a MOB-03.3. Historico nao reescrito, sem agentes ou diagnostico amplo.

## CKP-369 / MOB-03.5 - Limite geometrico dos gestos lentos - 17/12/2026

Correcao localizada autorizada para calendario parcialmente cortado na homologacao Android MOB-03.4. Revisao estatica identificou tres caminhos pertinentes: temporizacao150ms dependia de observacoes de scroll/move, botoes do calendario eram excluidos no touchstart, e touchcancel descartava toda a decisao. Nao foi executada reproducao Android pelo agente; estes sao caminhos concretos do codigo, nao uma atribuicao instrumentalizada da ocorrencia do operador.

Implementacao em mobile.js: substituida a regra temporal de ocultacao por limite calculado no instante de soltura, usando bottom real do cabecalho e bottom maximo dos botoes da PRIMEIRA linha (top alinhado ao primeiro botao, tolerancia geometrica2px). O limite esta ultrapassado quando ambos estao inteiramente acima do topo util do visualViewport. Em gesto lento (>=900ms, classificacao e nao veto de duracao) originado no Estado01: apos o limite, destino02 obrigatorio; antes dele, destino01. Gestos rapidos mantem os criterios forte/moderados anteriormente aprovados. A origem e conservada ao longo do gesto; nao se usa a posicao final para inferir de onde ele partiu.

Botoes do calendario agora podem originar observacao passiva do gesto; toques curtos continuam sem scrollTo/preventDefault, formulários/campos/dialogos continuam excluidos. Observadores de toque em captura passiva permitem receber eventos mesmo se o componente interromper propagacao em bubble; nao capturam ponteiro nem substituem MOB-02. Horizontal e listas internas continuam prioritarios.

touchend e touchcancel compartilham o MESMO finalizador. touchcancel deixa de executar descarte incondicional: conserva origem e ultima coordenada nativa, aguarda assentamento da rolagem e, no Estado01 externo a listas, decide pela geometria real resultante. Se nao houve deslocamento da pagina, nao gera encaixe. Multitoque, lifecycle, perda de foco, menus e controles mantem interrupcao protegida. Nenhum controlador, timer de ocultacao ou CSS snap concorrente adicionado.

Mantidos dois estados, margem10px, geometria/estilos do rodape, acesso externo natural, criterios rapidos, layout, dados, persistencia, AND-01.2 e MOB-02. Nenhuma alteracao CSS ou fora do escopo mobile. Sem novos botoes, margens por resolucao ou terceiro destino.

Testes direcionados preparados em tests/mobile-snap.test.cjs: fronteira139/140/141px no mock da primeira linha (segunda linha permanece parcialmente visivel), gestos lentos de calendario, toque sem disparo e touchcancel antes/depois do limite com rolagem subsequente, reutilizando controles, listas, horizontal, margem10px e rodape. E2E tests/e2e/mobile-snap.spec.cjs conserva cenarios/asserts anteriores e adiciona CDP nativo lento iniciado sobre botao real do calendario antes/depois do limite real, e cancelamento nativo sem posicao intermediaria. O helper aceita touchCancel explicitamente e preserva anexo de eventos. Nao utiliza scroll artificial ou tolerancia ampliada para disparo.

Nenhum teste/check, compilacao, sincronizacao ou CPD executado. Sem commit/push/merge/deploy. Evidencias anteriores e alteracoes pendentes preservadas. Proxima execucao e homologacao Android exclusivas do proprietario, com comandos existentes neste documento, diretorio exclusivo UUID em test-evidence e --output explicito. Preservar tambem test-results, traces e inconclusivos; incluir evidencias nos backups. Validar especialmente cliques reais do calendario, listas nos limites, cancelamento, horizontal Mobile-390 e gestos rapidos antes de homologar.

DF3 nova linha de base: pre/pos X/Y/Z, capacidade/contexto e crescimento liquido, modelo/effort efetivamente confirmados, consumo5h/semanal em p.p., logs em bytes e retrabalho quantitativo indisponiveis. INPUT estimado ~9000 tokens, OUTPUT visivel incluindo comandos ~4800, proporcao ~0,53; estimativa manual textual de ordem de grandeza, nao tokenizer/faturamento; logs separados nao somados. Um objetivo implementado, zero novos problemas homologados. Retrabalho: decisao de gestos lentos, nao revisao dos estados aprovados. Sem agentes paralelos ou diagnostico amplo.

## CKP-369 / MOB-03.6 - Progresso, eixo fixo e finalizacao - 17/12/2026

Homologacao anterior informada pelo proprietario: 8/11 Android, com posicoes intermediarias, rapido retornando a origem e confusao de eixo. Evidencias historicas (inclusive falha horizontal automatizada Mobile-390) permanecem validamente registradas, sem nova aprovacao ou exclusao. Nenhum teste/check, sincronizacao, compilacao, commit/push/merge/CPD executado.

Decisao simplificada em mobile.js: progresso=clamp(scrollY / topoOperacional,0,1), onde topoOperacional usa a posicao absoluta real da faixa menos offsetTop do visualViewport e10px. Nao usa tamanho visual da barra, barras/listas internas ou altura total do documento no denominador. Em soltura lenta: <0,5 destino01, >0,5 destino02, igual0,5 origem. Removidos criterio de cabecalho/primeira linha, sua temporizacao e acumulacao de gestos moderados. Altura do documento permanece usada SOMENTE para verificar alcance fisico dos destinos, nunca para progresso.

Rapidos: eixo vertical claro, distancia minima40px e velocidade media>=0,35px/ms antecipam destino pela direcao; duracao longa nao e veto, apenas reduz velocidade. Distancia minima preserva contra microgestos. Soltura normal congela a decisao posicional enquanto a inercia assenta; cancelamento sem rapido usa a posicao apos inercia, conservando origem para empate. Um finalizador touchend/touchcancel e um timer de assentamento, quietude100ms e prazo500ms; scrollTo nativo interrompe inercia restante e faz smooth direto (instant com reduced-motion). Correcao residual nao troca destino. Sem animador ou CSS snap vertical concorrente.

Eixo: classificar uma unica vez apos10px, predominancia1,6x, vertical/horizontal/ambiguo imutavel ate fim. Vertical preserva pan/lista nativos; horizontal nao agenda snap vertical. Diagonal ambiguo e retido por preventDefault APENAS em touchmove cancelavel desse gesto, antes da tomada nativa, e retorna a origem caso tenha havido deslocamento residual. Nao bloqueia toque, pan vertical/horizontal intencional ou controles. O listener e nao passivo somente para essa retencao localizada. Nao se presume que evento ja nao cancelavel possa ser impedido retroativamente: testar trajetorias reais no Android e horizontal Mobile-390 e obrigatorio.

Novo toque cancela o unico timer anterior, interrompe animacao anterior se houver e captura como origem o destino pendente; repeticao reforca esse destino e reverso rapido pode substitui-lo, sem callback antigo decidir depois. Mantidas protecoes de campos/menu/controles, calendario clicavel, listas e lifecycle. Dois estados, abertura intacta, margem10px, extensao de alcance antes do rodape e rolagem natural externa do rodape mantidos. Nao altera dados, dimensoes, CSS, AND-01.2 ou handlers MOB-02.

Testes preparados, nao executados: tests/mobile-snap.test.cjs atualizado para49/50/51% exatos em ambas origens e viewports800/844; rapido versus lento, distancia minima, repeticao/reversao, vertical com desvio, horizontal, eixo ambiguo fixo, cancelamento/inercia, listas/rodape/controles/reduced-motion. E2E tests/e2e/mobile-snap.spec.cjs mantem toque CDP, anotacoes e assercoes horizontais (inclusive scrollLeft crescente) e tolerancia<3px; atualiza trajetorias dos cenarios ao criterio novo, substitui teste obsoleto de cabecalho por progressos nativos lentos antes/depois da metade e acrescenta vertical com desvio sem mudar painel, seguido de reverso durante assentamento. Fronteiras exatas49/50/51 ficam no teste deterministico: o CDP nao impoe posicao artificial para simular soltura exata, nem atribui percentuais exatos a trajetorias nativas sem medicao.

Execucao/homologacao exclusivamente pelo proprietario: comandos existentes neste documento, nova pasta UUID em test-evidence e output explicito; preservar test-results, traces, screenshots e inconclusivos e inclui-los nos backups. Verificar calendario completamente fora da viewport no02, margem10px, trajetorias diagonais/verticais/horizontais, lists nos limites, reversao rapida, pausas e rodape. Sem alegacao de resolucao homologada do8/11.

DF3 nova linha de base: X/Y/Z pre/pos, capacidade/ocupacao/crescimento liquido, modelo/effort efetivamente confirmados, consumo5h/semanal em p.p., logs em bytes e retrabalho quantitativo indisponiveis. INPUT estimado~11000 tokens, OUTPUT visivel incluindo comandos~6500, proporcao~0,59. Aproximacao manual textual de ordem de grandeza, nao tokenizer/faturamento; logs separados nao somados. Um objetivo implementado, zero novos homologados; retrabalho: substituicao localizada da decisao e finalizacao conforme revisao aprovada. Sem agentes paralelos ou diagnostico amplo.

## CKP-369 / MOB-03.6-T - Testes e documentacao - 17/12/2026

Resultados informados pelo proprietario: Android16/16 homologado, Node388/388, E2E41/44. Escopo desta entrega EXCLUSIVO testes/documentacao; mobile.js, CSS e layout nao foram modificados nesta atividade. Nenhum teste/check, compilacao, sincronizacao, CPD ou publicacao executado.

Teste lento70% falhava ANTES do toque: o botao de calendario escolhido estava alto demais e a coordenada final calculada era negativa (-155,12px informado). Corrigida apenas a superficie inicial: faixa lateral direita x=largura-2, y=altura-40. Mesmo deslocamento proporcional ao destino operacional, mesma duracao lenta CDP, mesmo resultado esperado acima50%, mesma tolerancia<3px. Precondicoes conferem trajeto final positivo e hit-test real fora de controles. Sem scroll artificial, sem alterar a fracao70% ou posicionar o aplicativo por script. A trajetoria vertical linear permanece integralmente dentro da viewport.

Falha horizontal examinada em test-evidence/mob-03-6-20261217-214103/mobile-snap-MOB-03-4-horiz-8155e-e-preserva-navegacao-direta-Mobile-390/trace.zip, anexos gesto-nativo.json: horizontal dy=0, dx=-220, inicio310/45, fim90/45, alvo SPAN, controle=false, touchstart2667,10ms e touchend3390,20ms, sem touchcancel registrado. Gesto vertical anterior alvo ARTICLE, x2/y620->270. O alvo SPAN nao traz id, ancestralidade ou retangulo nos anexos anteriores: nao e possivel concluir se houve superficie interna consumindo horizontal ou defeito de producao. Android funcional homologado permanece registrado, sem inferir aprovacao automatizada. Trajetoria horizontal e assercoes (scrollLeft crescente e margem) MANTIDAS. Instrumentacao do helper agora anexa caminho real dos elementos, ids/classes, touch-action computado e retangulos para fundamentar o proximo resultado, sem interferir no gesto.

Reducao394->388: a reescrita da suite MOB-03.6 substituiu cenarios individuais anteriores por casos agrupados (controles/campos/movimento reduzido) e casos novos posicionais, deixando de explicitar protecoes ainda vigentes, especialmente multitoque, lifecycle e resize. A contagem global por si nao mede cobertura; nao ha recuperacao de regras obsoletas de cabecalho/150ms/terceiro snap/moderados. Acrescentados OITO casos direcionados: multitoque no inicio/durante; retomada pageshow, visibilitychange e blur com novo gesto posterior; cancelamento sem deslocamento; resize em abertura/operacional e alcance preservado. O cancelamento com inercia ja existente foi mantido. Nova contagem executada indisponivel; nao confundir casos preparados com resultados aprovados ou reconstruir exatamente394 por quota.

Arquivos desta etapa: tests/e2e/mobile-snap.spec.cjs, tests/mobile-snap.test.cjs e registros documentais. Evidencias anteriores, traces e inconclusivos intocados. Proximo passo exclusivo do proprietario: comandos PowerShell existentes, nova pasta UUID test-evidence e --output explicito, sem sobrescrever test-results ou evidencias anteriores; incluir no backup. Se registros novos sustentarem defeito real de producao, informar o proprietario antes de qualquer mudanca no aplicativo.

DF3 nova linha de base: pre/pos X/Y/Z, contexto/capacidade/crescimento, modelo/effort confirmado, consumo5h/semanal em p.p., logs em bytes indisponiveis. INPUT estimado~6500 tokens, OUTPUT visivel incluindo comandos~3200, proporcao~0,49; aproximacao manual textual, nao tokenizer/faturamento, logs separados nao somados. Zero novas homologacoes; retrabalho de trajetoria/observabilidade e restauracao de cobertura. Sem agentes ou diagnostico amplo.

## CPD-04 - Scroll Snap Mobile - 17/12/2026

- MOB-03.6 homologada no Android: 16/16.
- Dois estados automaticos, limite posicional de 50%, margem de 10px.
- Gestos rapidos, lentos e direcionais homologados.
- Rodape acessivel por rolagem externa.
- Unitarios: 396/396.
- E2E direcionado inicial: 43/44.
- Reteste horizontal: 6/6.
- Cobertura E2E consolidada: 44/44 em execucoes separadas.
- Total consolidado automatizado: 440/440.
- Trajetoria horizontal do teste ajustada de 220 para 285px.
- Assercoes preservadas; producao inalterada nessa correcao.
- E2E completo dispensado neste CPD conforme PROT-TEST-01, nivel 2.
- Ressalva de heap anteriormente aceita permanece registrada.
- Evidencias anteriores preservadas.
- DF3 final: 80/13.
- Branch: feat/android-apk.
- Base: 5127008.

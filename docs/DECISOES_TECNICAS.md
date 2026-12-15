# Decisões técnicas incrementais

Histórico inicial: [CKP-369](../CKP-369_TRANSICAO_DF3-v2.6_2026-12-15.md). Estado corrente: [CHECKPOINT](CHECKPOINT.md).

## TEST-13.2.4.4 — Rotina (2026-12-15)

- Reutilizar diagnóstico da 13.2.4.1: Manhã quebrava em 390px e agendas inferiores se deslocavam; não reabrir investigação de imagens/traces.
- A linha minmax(42px, auto) introduzida na 13.2.3 pode absorver espaço livre. Substituir seu máximo por min-content mantém piso 42px e permite apenas crescimento intrínseco, preservando as demais linhas e gaps.
- Títulos com overflow-wrap:anywhere passaram a quebrar dentro da coluna estreita. Margens laterais de -3px oferecem 6px adicionais dentro da região de padding, mantendo centro, fonte e ícones. Manter quebra e altura automática para ampliação real, sem Auto-fit ou detecção de ambiente.
- Expectativa a 100%: períodos com altura original de 42px, títulos em uma linha e agendas na origem anterior. A 200%: quebra e crescimento localizado, deslocando conteúdo apenas pelo espaço necessário. São expectativas, não resultados medidos.
- Riscos pendentes: folga lateral pode ser insuficiente ou aproximar texto do ícone; contribuição intrínseca dos itens pode alterar altura. Somente validação do operador confirma equivalência visual e ausência de recortes.
- Preservar Financeiro/formulário homologados, Compromisso, Estudo, Lembrete e AT-01. Não alterar snapshots, tolerâncias ou asserções. Não iniciar Lembrete.

## Documentação / DF3 v2.6

Manter índice de continuidade, CSV de métricas, metodologia e decisões nesta estrutura existente. Preservar checkpoint original e diretórios de evidências. Atualizações futuras acrescentam fatos confirmados e indicam lacunas; aprovação do operador e métricas pós não podem ser presumidas.

## TEST-13.2.4.5 — diagnóstico sem nova alteração CSS

- Comparativos inspecionados: preenchido 360 e vazio 390 da 13.2.4.4. Divergências concentram-se na base dos períodos e no deslocamento das agendas/cabeçalhos/listas inferiores; em 390 também no título Manhã. Não são somente pixels de antialiasing isolados.
- Cascata confirmada: mobile.css é carregado após style.css e tema-dark.css. O seletor #painel-rotina .rotina-periodo-card define originalmente height:42px; a regra posterior de mesma especificidade substitui por height:auto e min-height:42px. A linha minmax(42px,min-content) não limita a altura máxima a 42px.
- A 360px, padding-inline:3px já existia no HEAD; não foi restaurada a altura fixa pela 13.2.4.4. Alterar a folga do título e o máximo da linha não elimina uma contribuição intrínseca superior a 42px. A 390px, padding-inline:8px continua vigente e a folga textual altera a quebra, mas não prova equivalência ao HEAD.
- Ícones são spans inline com pseudo-elementos de 30px e fonte de 24px, sem line-height local no span. A contribuição de baseline/line box é hipótese para a altura adicional; sua medida computada não foi coletada nesta intervenção. Não declarar essa hipótese causa comprovada.
- Não atribuir o problema às setas: tema-dark.css as oculta com #painel-rotina .rotina-periodo-seta { display:none }.
- Decisão: não voltar cegamente à altura fixa nem alterar line-height, ícones ou padding por tentativa e erro; preservar os 2/2 de ampliação. Falta geometria computada para confirmar correção segura. Nenhum CSS, teste, snapshot ou tolerância alterado na 13.2.4.5.

## TEST-13.2.4.7 — correção baseada na coleta 13.2.4.6

- [JSON instrumental](../test-evidence/test-13-2-4-6-operador-20261215-030825-aa8a3c016cef40478231facc3f128b5b/geometria-comparativa.json) conferido: concluído, 12 amostras, zero erros. A coleta foi executada pelo operador, não pelo agente.
- HEAD: cartão 42px, linha interna 33px, padding vertical 4/4px e bordas 1/1px. Atual: cartão 43px e agendas +1px; a 200%, título 36px/96px de altura, linha interna 96px, mas cartão ainda 43px, scrollHeight 100 e clientHeight 41. O máximo min-content da grade aninhada não acompanhou a altura efetiva do texto quebrado.
- Remover margens horizontais -3px (JSON confirma x -3 e largura +6); não alterar fontes nem ícones. Trocar máximo da linha principal para max-content, explicitar linha max-content no grupo de períodos e height:max-content nos cartões, eliminando dependência da altura esticada da linha externa.
- Padding inferior 3px: 33+4+3+2=42px no uso normal; mantém origem superior e linha interna homologadas. Conteúdo maior deve aumentar a altura, não transbordar da caixa de 43px. Piso 42px e quebra textual mantidos.
- Expectativa, não homologação: a 100%, cartões 42px e agendas Hoje/Ontem em 248/453px relativos ao painel; títulos sem deslocamento artificial. A 200%, crescimento dos períodos e deslocamento natural das agendas, com fontes de 36px preservadas.
- Riscos residuais: contribuição intrínseca em grades aninhadas, quebra de Manhã em 390px, igualdade de altura dos três cartões e alcance das rolagens precisam de revalidação geométrica antes dos seis testes de homologação. Sem alteração em outros painéis, AT-01, asserções ou snapshots.

## TEST-13.2.4.8 — hierarquia do painel e da grade

- [Evidência da 13.2.4.7](../test-evidence/test-13-2-4-7-geometria-20261215-031710-a13f43b775114f1fa98ae07e7232b8e4/geometria-comparativa.json): concluída, 12 amostras, zero erros. 360px/100% recuperou cartões 42px e agendas 248/453px. Em 390px/100%, Manhã quebra (48px de título, cartão 57px). A 200%, filhos 153/105/105px, grupo externo 43px e Hoje 249px: recuperação apenas parcial.
- Causa estrutural: regra .area-conteudo > .grade-cards > #painel-rotina fixa height/min-height/max-height em 725px; grade flex:1 e min-height:0 fica em 624px. A linha com mínimo 42px pode ceder espaço, enquanto a linha interna max-content e cartões transbordam. Aumentar somente os filhos não altera essa restrição ancestral.
- Correção limitada à Rotina: sobrescrita posterior com a mesma especificidade libera height:auto/max-height:none e conserva min-height:725px. Grade flex:1 0 auto/min-height:624px deixa de encolher; linha dos períodos recebe minmax(max-content,max-content); grupo recebe height:max-content. Piso 42px dos cartões e ajuste de padding da 13.2.4.7 preservados.
- Títulos: margem zero preservada; min-width:auto, max-width:100% e overflow-wrap:break-word substituem anywhere/min-width:0. Diferentemente de anywhere, a quebra de emergência não reduz a contribuição min-content. Pretende preservar a palavra normal sem proibir quebra do texto ampliado; sem detecção de escala nem redução de fonte.
- Esperado: 725px no painel normal, 42px nos períodos e agendas 248/453px; a 200%, grupo externo deve conter o maior cartão, grade/painel devem crescer e agendas acompanhar esse crescimento. São previsões, não homologação.
- Riscos: arredondamento e quebra de Manhã em 390px, contribuição intrínseca das grades, rolagem do contêiner ancestral e crescimento do cabeçalho a 200% exigem confirmação pelo operador. Nenhuma rolagem/overflow foi ocultada ou removida. Não iniciar nova intervenção antes da coleta geométrica.

## TEST-13.2.4.9 — contribuição final e limite da evidência textual

- [JSON da 13.2.4.8](../test-evidence/test-13-2-4-8-geometria-20261215-032430-7ce54ae6cc26403a9ff67f74955def10/geometria-comparativa.json) conferido: concluído, 12 amostras sem erros. Crescimento estrutural aprovado pelo operador: a 200%, painel 839px, grade 738px, linha 153px, excedente zero; fontes 36px preservadas. A 100%, painel 728/743px; Manhã ainda quebra em 390px.
- Pendências contribui 100+10-6=104px na última linha intrínseca. Reduzir apenas margin-top de 10 para 7px recompõe contribuição 101px. align-self:end e margin-bottom:-6px preservam a ancoragem inferior; não fixar máximo da linha nem do painel. Crescimento estrutural dos períodos permanece intacto.
- Esperado 360px/100%: painel 725px, grade 624px e última linha 101px. Em 390px, a quebra ainda acrescenta 15px aos períodos; não declarar painel normal recuperado nessa resolução. A 200%, a margem retira somente o excedente residual, sem limitar o crescimento aprovado.
- Manhã: mesma caixa de 55,65625px com altura 24px no HEAD e 48px atual; as evidências registram caixas, não largura real dos glifos. break-word não recuperou a apresentação; nenhuma nova margem, largura ou redução tipográfica aplicada sem medir o texto.
- Instrumento complementado apenas com linhas reais via Range e avanço/ink estimados por canvas para os títulos, nas condições já existentes. Essa informação faltante é necessária para decidir folga segura ou regra textual; não se repetiu coleta pelo agente. Canvas não substitui shaping/layout do DOM. Correção de Manhã permanece pendente.

## TEST-13.2.4.10 — espaço textual confirmado

- Operador confirmou 12 amostras sem erros da 13.2.4.9: 360px/100% recuperou painel 725px, grade 624px e geometria dos 21 elementos. A 200%, painel 836px, grade 735px e linha/cartão Manhã 153px, sem excedente vertical e com fontes 36px.
- Em 390px/100%, caixa de título 55,65625px contra Range HEAD 56,421875px (canvas estimado 56,408203125px): déficit real 0,765625px. A quebra explica título em duas linhas, cartão 57px e painel 740px. Dados fornecidos pelo operador, sem nova coleta pelo agente.
- Na regra existente max-width:600px, somente #painel-rotina .rotina-periodo-manha recebe padding-right:7px em vez dos 8px herdados. Ganha 1px útil, suficiente para o déficit medido, sem reduzir fonte, mudar coluna de ícone ou deslocar a origem esquerda do título. A centralização do texto pode variar aproximadamente 0,5px pelo espaço acrescido.
- A regra posterior max-width:375px, de mesma especificidade, conserva padding-inline:3px e vence também no lado direito em 360px. Não criar breakpoint novo nem alterar Tarde/Noite.
- Mantidos fonte 18/36px, quebra adaptativa, hierarquia crescente e margens de Pendências. Esperado em 390px/100%: Manhã em uma linha, cartão 42px e painel 725px; a 200%, crescimento necessário continua permitido. Validação geométrica pendente do operador; não declarar homologação visual.

## TEST-13.2.5.1 — Lembrete / diagnóstico direcionado

- Rotina homologada localmente conforme operador na 13.2.4.11 (6/6 após três snapshots autorizados); não alterar seu CSS nesta intervenção.
- Confirmado estaticamente contra HEAD 3af1e93: #painel-lembrete #card-lembrete-pendencias > h3 possui classes estudo-campo-rotulo e compromisso-pendencias-rotulo. A regra histórica mantém width:35%, margem inferior 8px e translate:0 -10px; a regra adicionada na 13.2.3 substitui a apresentação textual por white-space:normal, overflow-wrap:anywhere, height:auto/min-height:24px e line-height:normal. O texto pode quebrar dentro dos 35%; falta medir avanço dos glifos/altura real para atribuir o deslocamento do registro.
- Confirmado estaticamente: #painel-lembrete #card-lembrete-hoje > .compromisso-agenda-cabecalho tinha top:-4px, flex:0 0 30px, height/min-height:30px no HEAD. A regra pendente substitui top por auto, height por auto e flex por 0 0 auto. O título h3 compartilhado também troca line-height:28px por normal. São mudanças distintas de posição e de contribuição ao fluxo; não presumir causa única.
- Hipóteses a medir: a quebra de Pendências aumenta a contribuição vertical e desloca a lista; top:auto desloca HOJE em 4px; line-height:normal altera alinhamento do título/data. Magnitudes e efeitos a 200% não confirmados. Não aplicar nowrap, altura fixa ou compensações sem medir.
- Decisão: nenhum CSS alterado; estender somente o instrumento existente com argumento opcional lembrete. Mede cartões, títulos, strong/data, listas, primeiro registro e ancestrais de HOJE, estilos, regras, Range e canvas. Elementos ausentes são explicitados, não presumidos. Não executa snapshots ou os testes visuais.
- Aprendizado permanente: antes de autorizar atualização de snapshots, verificar todas as asserções visuais do cenário, incluindo capturas posteriores à primeira falha; aprovação de uma imagem isolada não comprova a aprovação integral. Atualização de referência requer decisão visual do operador e revalidação independente, sem mascarar regressões.

## TEST-13.2.5.2 — geometria fundamentada do Lembrete

- [JSON 13.2.5.1](../test-evidence/test-13-2-5-1-geometria-20261215-035754-f666c10e25624e5694dba8235f10744d/geometria-comparativa.json): 12 amostras sem erros conforme operador. HOJE perdeu recuo de 4px e altura de linha 28px; Pendências 30→50/26px desloca o registro exatamente +20/-4px. A 200%, o painel fixo comprime as listas embora seus registros/textos cresçam.
- HOJE: restituir top:-4px e line-height:calc(28 / 15) no h3. A razão unitless recupera 28px na fonte 15px e é herdada proporcionalmente por strong/filhos de data a 30px. Manter cabeçalho height:auto e mínimo 30px, sem teto rígido.
- Pendências: width:max-content/max-width:100% remove a restrição de 35% que quebrava a palavra; line-height:calc(28 / 18) recupera ritmo 28px/18px e cresce com a fonte. min-height:30px e height:auto; margens/translate históricos intactos; quebra normal/anywhere continua permitida quando faltar espaço real.
- Estrutura: somente painel Lembrete com height:auto, mínimo 725px e sem máximo; grupo .lembrete-resumo-grade com flex:1 0 auto, mínimo 427px (medido no HEAD nos dois tamanhos/estados), linhas minmax(min-content,48fr)/minmax(min-content,50fr). Cartões com mínimo min-content e overflow visível; listas mantêm overflow-y:auto.
- Listas HOJE/Pendências: mínimo 150px, abaixo dos viewports HEAD 151,171875/166,828125px e suficiente para registro ampliado medido 139,59375px mais padding vertical de 6px. height:auto/max-height:none eliminam a dependência percentual circular; preservado flex:1 1 0 e a rolagem intencional. Piso não garante exibição integral de todo registro arbitrariamente longo; a rolagem continua necessária.
- hojeData não constitui falha real de ampliação demonstrada: lembrete/painel.js:398 cria span recipiente com três filhos textuais. O helper congela recipientes, dobra apenas nós com texto direto. JSON registra seus span/em/span a 15→30px, como strong; recipiente fica 15px por desenho metodológico. Nenhuma mudança em JS, método ou asserções necessária.
- Esperado a 100%: painel mínimo/normal 725px, HOJE em 180px, h3 28px, Pendências 30px sem quebra e registro em 425,171875px. A 200%, títulos efetivos duplicados, painel/grupo crescendo conforme mínimos, listas com pelo menos 150px e rolagens preservadas. São expectativas a validar, não homologação.
- Riscos: largura intrínseca altera caixa visual do rótulo; distribuição fr/intrínseca, clipping ancestral e novos line boxes necessitam coleta do operador. Nenhum outro painel, snapshot, tolerância, asserção ou AT-01 alterado.

## TEST-13.2.6 — níveis intermediários sem duplicação

- Parametrizar o teste existente com [150,175,200], nome mantendo exatamente o cenário de 200%. Helper ampliarTexto recebe percentual com padrão 200, mantendo a compatibilidade do instrumento diagnóstico que o extrai. Mesmo alvo textual, leitura antes das mutações, congelamento de recipientes, espera por transições até 5s e tolerância de fonte 0,1px; nenhuma asserção de 200% removida ou relaxada.
- Cada caso recebe página independente pela fixture existente. Mesmos cinco painéis, modais, controles de salvar/cancelar, verificações geométricas e percursos de rolagem. A restauração de fontes continua no finally. Valores esperados multiplicados por 1,5/1,75/2, sem CSS de produção ou detecção de ambiente.
- Overflow alcançável por rolagem continua legítimo conforme helper homologado; conteúdo impossível de alcançar/recortado mantém asserções existentes. Não confundir fragmentos por quebra com perda textual.
- Nos níveis intermediários, JSON adicional registra fragmentos Range de títulos/rótulos e interseções de caixas entre pares não ancestrais. É triagem para revisão humana, não asserção nova ou prova exaustiva de sobreposição: glifos, camadas, elementos fora da amostra e clipping além da raiz não são integralmente certificados. As capturas de formulários existentes continuam anexadas, sem comparação ou atualização de snapshots.
- Quatro E2E adicionais (duas percentagens × dois projetos Chromium mobile), além dos dois de 200% preservados. WebKit/Firefox não selecionam este arquivo na configuração atual. Não declarar novo total global sem inventário confirmado.
- Homologação local do Lembrete 13.2.5.3 informada pelo operador: 6/6 após dois snapshots autorizados e inspecionados; preservar essas referências. Aprendizado reafirmado: inspecionar todas as asserções visuais, atualizar apenas snapshots individualmente autorizados e executar revalidação independente.

## TEST-13.2.7 — inventário e lotes sem repetição de cenários

Contagens abaixo são leitura estática, não contagem oficial: confirmar via [script](REGRESSAO-TEST-13.2.ps1) executado pelo operador. Não usar regex ancorada ao começo do título completo do Playwright: o nome de projeto/arquivo pode integrar a seleção. Para lotes, filtros de arquivo escapam pontos e ancoram somente o sufixo.

| Lote | Arquivos em tests/e2e | Cobertura pertinente | Esperado Mobile-360 + Mobile-390 |
|---|---|---|---|
| 1 | checklist-mobile.spec.cjs, excluindo ampliacao de texto | Campos, formulários, toque/menu, calendário, listas/rolagens e contraste | 20 |
| 2 | visual.spec.cjs | Cinco painéis vazios/preenchidos e Meus Planos, cinco formulários, menu; todas as asserções do arquivo | 42 |
| 3 | navegacao.spec.cjs, responsividade.spec.cjs | Troca/retorno dos cinco painéis, menu, limites, dimensões e sobreposição de botões | 38 |
| 4 | acessibilidade.spec.cjs | Axe em painéis/Meus Planos/formulários/menu e ciclo de foco Financeiro | 34 |
| 5 | financeiro.spec.cjs, estudo.spec.cjs, rotina.spec.cjs | Fluxos CRUD, cancelamento, validações, estados e períodos da Rotina | 56 |
| 6 | compromisso.spec.cjs, lembrete.spec.cjs | Fluxos CRUD, cancelamento/Escape, validações e avisos/prioridade | 34 |

- Total esperado a executar: 224, sem repetir os seis testes de ampliação aprovados na 13.2.6.1 (nenhuma alteração relevante desde aquela validação). Resultados aprovados de 150/175/200% reaproveitados; cobertura consolidada selecionada esperada 230 execuções. Não corresponde à base global E2E.
- Sem novos testes, CSS ou asserções na 13.2.7. Não executar estresse/heap, testes desktop, regressão global funcional nem repetir compatibilidade de browsers sem necessidade demonstrada. Os dois projetos selecionados são os Chromium mobile homologados. Inventário --list global pode listar outros projetos configurados, mas não os executa.
- Script valida filtros com --list e reporter JSON antes de qualquer teste; contagem diferente bloqueia o avanço, em vez de ajustar tolerâncias ou ignorar casos. Execuções usam workers=1, retries=0, update-snapshots=none, diretórios novos e param no primeiro lote falho. Listagens não iniciam navegador, mas continuam sob responsabilidade exclusiva do operador.
- Ressalvas preservadas: recortes/interseções não são prova universal de acessibilidade; simulação CSS não substitui zoom nativo. Quebras internas dos títulos dos períodos da Rotina permanecem melhoria futura salvo evidência funcional. Nenhuma correção preventiva nesta etapa.

## TEST-13.2.8 — auditoria e inventário exato do futuro commit

Parecer APTO ao escopo TEST-13.2, condicionado somente à autorização expressa de commit, não à aprovação global de 794 testes. Branch main/HEAD 3af1e93; nenhum staged. Alterações efetivas de produção restritas a mobile.css; AT-01/CheckClock, persistência e JS de produção intactos no diff. Código CSS usa regras locais de fluxo, mínimos e quebra adaptativa; não há detecção de teste ou inversão da ampliação.

Metodologia de testes auditada: espera de transições de font-size até 5s sem pausa fixa; parametrização 150/175/200 com padrão 200 no helper; tolerância existente 0,1px e verificações geométricas/rolagens preservadas. Auditoria adicional registra, não aprova automaticamente interseções. Arquivo visual e asserções de snapshots não alterados; exatamente cinco referências PNG previamente autorizadas. Nenhuma alteração pendente fora do escopo autorizado identificada.

| Arquivo pendente | Classificação | Justificativa |
|---|---|---|
| [AGENTS.md](../AGENTS.md) | Incluir no commit | Protocolo operacional incremental autorizado |
| [mobile.css](../mobile.css) | Incluir no commit | Correções adaptativas homologadas no escopo |
| [checklist-mobile.spec.cjs](../tests/e2e/checklist-mobile.spec.cjs) | Incluir no commit | Sincronização de fontes, quatro novos E2E e auditoria intermediária |
| [lembrete-completo-preenchido-Mobile-360-win32.png](../tests/e2e/visual.spec.cjs-snapshots/lembrete-completo-preenchido-Mobile-360-win32.png) | Incluir no commit | Snapshot completo autorizado na 13.2.5.3 |
| [lembrete-completo-vazio-Mobile-360-win32.png](../tests/e2e/visual.spec.cjs-snapshots/lembrete-completo-vazio-Mobile-360-win32.png) | Incluir no commit | Snapshot completo autorizado na 13.2.5.3 |
| [rotina-completo-preenchido-Mobile-390-win32.png](../tests/e2e/visual.spec.cjs-snapshots/rotina-completo-preenchido-Mobile-390-win32.png) | Incluir no commit | Snapshot autorizado na 13.2.4.11 |
| [rotina-completo-vazio-Mobile-390-win32.png](../tests/e2e/visual.spec.cjs-snapshots/rotina-completo-vazio-Mobile-390-win32.png) | Incluir no commit | Snapshot autorizado na 13.2.4.11 |
| [rotina-vazio-Mobile-390-win32.png](../tests/e2e/visual.spec.cjs-snapshots/rotina-vazio-Mobile-390-win32.png) | Incluir no commit | Snapshot autorizado na 13.2.4.11 |
| [CKP-369_TRANSICAO_DF3-v2.6_2026-12-15.md](../CKP-369_TRANSICAO_DF3-v2.6_2026-12-15.md) | Incluir no commit | Fonte histórica preservada, referenciada pelos incrementos |
| [CHECKPOINT.md](CHECKPOINT.md) | Incluir no commit | Continuidade e encerramento técnico |
| [DF3_METRICAS.csv](DF3_METRICAS.csv) | Incluir no commit | Série observacional de 27 campos |
| [FUT-IA-01.md](FUT-IA-01.md) | Incluir no commit | Método, métricas e ressalvas |
| [DECISOES_TECNICAS.md](DECISOES_TECNICAS.md) | Incluir no commit | Fundamentação, inventário e auditoria |
| [REGRESSAO-TEST-13.2.ps1](REGRESSAO-TEST-13.2.ps1) | Incluir no commit | Automação manual reutilizável com --list e evidências exclusivas |
| [diagnostico-rotina.cjs](../tests/e2e/diagnostico-rotina.cjs) | Incluir no commit | Instrumentação reprodutível Rotina/Lembrete, sem código de produção |

Total: oito rastreados e sete novos, 15 arquivos. Nenhum desses arquivos exige revisão adicional identificada; todos permanecem aguardando autorização global para staging/commit. Não usar git add indiscriminado: conferir novamente o conjunto exato após autorização.

Excluir do futuro commit, sem apagar: test-evidence/, test-results/, playwright-report/, node_modules/, logs, caches e diretórios temporários de HEAD. .gitignore já exclui as categorias aplicáveis; git ls-files não encontrou evidências/saídas/dependências rastreadas. Preservar evidências em backup externo conforme protocolo. Referências documentais são relativas ao repositório; artefatos de evidência ficam locais/backup, não incorporados ao commit.

### Integridade dos snapshots

Assinatura PNG válida, dimensões lidas e SHA-256 calculado sobre os arquivos atuais; aprovação visual é a autorização histórica do operador e o lote visual 42/42, não uma nova aprovação por inspeção do agente.

| Arquivo | Dimensões | SHA-256 |
|---|---|---|
| Lembrete preenchido 360 | 348×726 | A73A4448DD69A50423926AF2F5ADE8A8131FAE463B6F49124E8760249848AD24 |
| Lembrete vazio 360 | 348×726 | 6C23F08546A88330F08383C223F729C50D73547E94AF9BD503BF99DE6FE6C04B |
| Rotina preenchido 390 | 374×726 | 9446F1E79B6BFF30345579462EAAAC97E33679F87CFE33DC9B4D25FCD9FE7DD8 |
| Rotina completo vazio 390 | 374×726 | 3E19064A624DE5902B24E958ADD6A765C5CB6DFB117C8B1D0392B0389D64339C |
| Rotina vazio 390 | 390×844 | 468A25244610D27B486B0DCC7A266843A0B9FFE6FC20DF306041F7893A58EAE3 |

Script PowerShell: sintaxe conferida, filtros e seis contagens coincidem com a execução local; workers=1, retries=0, snapshots=none, falhas bloqueiam lotes posteriores. Compatibilidade de execução comprovada neste ambiente pelo operador, não por execução do agente; outros hosts dependem de Node/Git/tar e browsers instalados. Se for necessário liberar scripts, usar somente Set-ExecutionPolicy -Scope Process -ExecutionPolicy RemoteSigned no processo do operador; não mudar CurrentUser/LocalMachine. Nenhuma política foi alterada nesta auditoria.

## TEST-13.2.9 — execução autorizada, não antecipada

- Autorização expressa recebida do operador para os 15 caminhos exatos do inventário anterior, sem push. Mensagem fornecida pelo operador prevalece sobre o estilo histórico: fix: homologar crescimento adaptativo e ampliacao textual mobile.
- Preflight confirma main/3af1e93, ausência de staging preexistente, oito rastreados modificados/sete novos e os cinco hashes SHA-256 inalterados. Não incluir qualquer evidência, cache, log ou outro caminho. Não modificar produção, testes ou snapshots.
- Atualizações documentais desta etapa antecedem staging/commit. Exigir igualdade entre os 15 nomes autorizados e git diff --cached --name-only, bem como diff --check e diff --cached --check aprovados. Não usar add global, amend, bypass de hooks ou push.
- Resultado efetivo e novo HEAD somente no relatório posterior à operação; não declarar aqui que o commit ocorreu. Não editar a árvore após commit para inserir seu próprio hash: registrar na próxima intervenção documental autorizada.

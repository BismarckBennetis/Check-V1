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

## TEST-13.3.2 — distinção entre testes e fonte histórica

- O teste memoria.spec.cjs aprovado usa navegação curta e seis blocos; o estresse-sessao.spec.cjs historicamente reprovado executa dez minutos reais, carga de 900 registros, cadência de 30s e análise por fases. Compartilhar avaliarHeap não torna as cargas equivalentes.
- Os JSON atuais confirmam somente não reprodução no teste curto; repetições no mesmo ambiente não provam ausência de retenção nem equivalência histórica de versões/configurações. Nenhum critério alterado nesta etapa.
- Fonte TEST-13.0 não localizada explicitamente. Relatórios TEST-12.2B demonstram os dois casos de sessão integrada, mas não justificam atribuir ao relatório ausente os mesmos IDs sem ressalva. Encerramento técnico completo da TEST-13.3 não fundamentado.
## TEST-13.3.4 — decisão instrumental

Resultado e análise detalhada registrados incrementalmente em CHECKPOINT.md, seção TEST-13.3.4, com fonte test-evidence/test-13-3-3-20261215-055944-64022a6c2fd34a4691afab04e7155ce7/resultado.json e seus anexos. Não flexibilizar avaliarHeap: três incrementos consecutivos acima da dispersão é sinal para investigar, não diagnóstico de retenção. Aprovação 360 e falha 390 com heaps finais próximos não distinguem cache/JIT de vazamento. Próxima etapa deve instrumentar separadamente aquecimento/referência e operações dos ciclos13–17, com controle de interferência e asserções intactas; nenhuma instrumentação implementada nesta etapa.

## TEST-13.3.5 — geracao isolada
Reutilizar o cenario oficial como fonte, nao duplicar manualmente suas operacoes. Gerador separado registra hash e injeta apenas marcos/sondas locais; detalhes e limitacoes no CHECKPOINT.md. Nao executar/registrar copias como testes oficiais. Sondas alteram o experimento por GCs adicionais e custo de tempo; controle preserva as coletas originais. Nao atribuir vazamento ou causa por diferenca isolada entre modos. Sintaxe e marcadores validados, sem Playwright; nenhum criterio oficial alterado.


## TEST-13.3.6 — controles antes de mudar criterios
Dispersao zero num bloco nao mede variabilidade temporal zero. Preservar avaliarHeap; proximo protocolo discriminante registrado no CHECKPOINT.md deve incluir negativo ocioso, alocacao transitoria e positivo com raiz deliberada/liberacao em contexto sintetico separado, alem de navegacao/CRUD isolados com/sem sondas e ordem contrabalancada. Nenhum instrumento ou controle implementado nesta etapa. Heap final proximo e contadores estaveis nao substituem analise de objetos sobreviventes. Nao mudar criterio para aprovar nem atribuir retencao ao modulo de navegacao sem evidencia causal.


## TEST-13.3.7 — parecer offline
Oito series sinteticas com expectativas previas validaram a execucao literal de avaliarHeap, sem reimplementar o algoritmo; tabela e evidencia em CHECKPOINT.md. Coerencia matematica nao estima sensibilidade/especificidade nem justifica mudar criterios. Sinal usa somente tres intervalos finais e dispersao inicial; plateau/recuperacao podem retirar sinal sem liberar retencao anterior. Nao implementar matriz nesta etapa.


## TEST-13.3.8 — isolamento sintetico
Instrumento independente, nao *.spec.cjs, registra controles sem assercoes novas de aprovacao. Reutilizar avaliarHeap sem CheckClock ficticio: amostragem CDP registra somente recursos pertinentes, sem monitor da aplicacao. Metodo, limites de objetos e interferencia descritos no CHECKPOINT.md. Sem mudanca do inventario oficial, sem execucao pelo agente.


## TEST-13.3.9 — par curto predefinido
Seis ciclos e tres recuperacoes pos-virada para navegacao/ocioso, sem CRUD, carga900 e amostragem oficial reutilizada. Metodologia e limites no CHECKPOINT.md. Nao altera avaliarHeap nem inventario oficial. Plateau e recuperacao sao descritos pelas trajetorias, sem limiar novo de aprovacao; custo Playwright da navegacao nao e isolado pelo controle ocioso.


## TEST-13.3.10 — corrigir a comparabilidade antes da inferencia
Preparacao do par curto omite reload e verificacoes180/modulo presentes no oficial. Fixture grava carga diretamente no armazenamento sem notificacao final; armazenamento e DOM nao sao equivalentes por declaracao. Nao modificar instrumento nesta etapa. Proximo protocolo deve confirmar hidratacao e contagens em ambos os bracos antes de atribuir tendencia a retencao. Snapshots focados de heap adiados ate persistencia em carga efetivamente equivalente. Evidencias e limitacoes de identidade do servidor em CHECKPOINT.md.


## TEST-13.3.11 — barreira anterior a coleta
Preparar ambos os bracos e verificar carga logica, IDs/armazenamento, renderizacao e recursos antes da primeira coleta; bloquear divergencias em vez de ajustar tolerancias. Nenhuma producao ou teste oficial modificado. Instrumento ainda requer execucao do operador; limitacoes de idade dos contextos/contencao e diferencas ante sessao oficial preservadas no CHECKPOINT.md.


## TEST-13.3.12 — inventario vazio nao comprova equivalencia
Resource Timing vazio nao substitui declaracoes do DOM; exigir inventario JS/CSS nao vazio, cinco recursos obrigatorios e hashes locais. Bloquear antes da coleta comparativa. Ordem inversa e opcao explicita, sem mudar cronograma/criterios. Proposta de snapshots somente apos persistencia confirmada e em sessoes separadas; detalhes no CHECKPOINT.md. Nao executar coleta nesta etapa.


## TEST-13.3.13 — identidade e interferencia
Opcao --snapshots no instrumento existente coleta somente referencia/final por braco, mesma sessao e tracking, sem snapshots durante serie sem a opcao. Identidade de sobreviventes limitada ao par intrassessao. Analise de dominadores/retaining paths planejada em ferramenta de grafo, nao estimada por usedSize. Roteiro/limites no CHECKPOINT.md. Quatro capturas futuras somente pelo operador, preservando parciais e sem incorporacao ao inventario oficial.


## TEST-13.3.14 — reduzir UtilityScript sem remover clock
Variante CDP de consultas/polling conserva toque nativo e mesmo criterio de conclusao de transicao. Monitor comum valida sequencia e contagens touch/click; carga/recursos e ausenciaCRUD/excecoes continuam barreiras. Nao afirmar actionability integralmente identica; divergencia invalida inferencia. CheckClock/page.clock intactos, CDP tambem gera alocacoes. Detalhes e limitacoes no CHECKPOINT.md, sem execucao pelo agente.


## TEST-13.3.16 — transporte da navegacao e isolamento de escopo
Novo helper CDP dedicado aos dois testes de heap, sem alterar support/estresse.cjs ou consumidores nao pertinentes. Conserva assertiva funcional expect.poll e input nativo original por cenario, acrescentando guardas explicitas de actionability; nao substituir testes independentes de navegacao. Adaptacao mecanica de import no gerador preserva copias diagnosticas. Sem limites relaxados, sem mudanca temporal/producao/snapshots. Diferencas metodologicas e necessidade de validacao em CHECKPOINT.md.


## TEST-13.3.17 — isolar transporte antes de corrigir
Manter navegação CDP, sem alterar produção, asserções ou avaliarHeap. O próximo contraste curto mantém verificação integral dos 900 registros nos dois braços e varia somente page.evaluate versus Runtime.evaluate na consulta. Sem causalidade confirmada, não alterar aquecimento ou dispersão para aprovar. Escopo e confundidores no CHECKPOINT.md.


## TEST-13.3.17.1 — conferencia antes da execucao
Validacao estatica do par existente; operador confirma um caso por arquivo, ambos Mobile-390, via JSON --list. Porta livre antes da execucao; nao encerrar processos. Preservar falhas e verificar entradas dos relatorios exportados contra originais por SHA256. Nao repetir teste integrado nem inferir equivalencia temporal da janela curta.

## TEST-13.3.18 — condição de interpretação

O par anterior chegaria ao ciclo 11 em ~50s, sem reproduzir os cinco callbacks registrados em ~300s. Reutilizar a fase oficial até sua primeira avaliação, com cadência de 30s e base inicial Playwright em ambos. Variar apenas o transporte das consultas cíclicas. Comparar anexos pre-virada.json: mesma origem/versão, 11 ciclos, 16 operações incluindo aquecimento, 48 gravações finais, 4 blocos nos marcos 0/5/9/11, callbacks 0/2/4/5 e invariantes funcionais/estruturais. Falha do predicado é dado, não motivo para descartar um braço.
Se o controle reproduzir e CDP remover a tendência com menor crescimento pós-GC, a mudança da consulta é candidata à validação oficial, não prova causal isolada. Se ambos sinalizarem, o transporte sozinho não resolve. Se o controle não reproduzir ou houver divergência de exposição, o par é inconclusivo. Não recalibrar o avaliador, descartar blocos ou inferir vazamento pela magnitude. Ordem fixa e uma passagem limitam a inferência.

## TEST-13.3.19 — decisão de heap por magnitude e continuidade

Autorização expressa para revisar o critério. A regra de TEST-11 continua calculada, preservada no JSON e anotada no teste: uma faixa estreita de três GCs consecutivos não mede a deriva entre períodos. O sinal identifica séries a revisar; não atribui causa. Asserções funcionais, contadores, tempo real, virada, relógio, CRUD e 900 registros permanecem obrigatórios.

1. Guardar as três leituras, faixa e mediana por bloco. Mediana representa o nível sem deixar um único pico dominá-lo. Comparar somente dentro de cada dia. No curto, usar as duas partes contíguas dos dez ciclos, compartilhando o marco de divisão. Na sessão, as duas fases são janelas naturais, com os ciclos efetivamente medidos.
2. Resolução empírica: maior amplitude entre medianas dos controles ociosos 13.3.11.1 e 13.3.12.1 (3293036 − 3262884 = 30152 bytes). Fonte independente das duas reprovações; primeiro controle com inventário de recursos incompleto, ambos Mobile-390, Chromium 160. Não é limite estatístico universal nem medição direta de ruído em 360. Revalidar em mudanças relevantes do ambiente, sem recalibrar por uma falha.
3. Bloqueio material: ganho de uma fase ou soma líquida intrafases pelo menos igual ao menor entre 10% do heap mediano inicial e uma cópia serializada da base, respeitada a resolução mínima. Curto usa só a parcela relativa e o piso. Política de risco proposta: impedir que um acréscimo de uma janela, se repetido linearmente dez vezes, duplique o heap inicial ou que fique o equivalente a toda a base extra na sessão. É um orçamento de engenharia, não um limite físico, equivalência exata entre bytes JSON e memória V8 ou medição de uso diário. Também bloqueia patamar material.
4. Bloqueio acumulativo independente: em cada janela calcular taxa líquida mediana por ciclo e taxa terminal conservadora (mínimo final menos máximo anterior, divididos pelos ciclos do último intervalo). Multiplicar a menor taxa positiva comum a todas essas medidas pelo total de ciclos; qualquer taxa não positiva torna a componente comum zero. Bloquear se superar 30152 bytes. Assim um salto isolado, um patamar final ou uma alta de um byte não bastam. O controle de 2 KiB/ciclo em vinte ciclos bloqueia mesmo abaixo do orçamento material.
5. Limites: um vazamento lento abaixo da resolução, intermitente, restrito a uma fase ou com faixas finais sobrepostas pode não bloquear. Uma cache legítima material ou deriva instrumental repetida também pode bloquear. Revisar alertas e contadores; não inferir de usedSize isolado quais objetos sobreviveram. Evidência anterior de interferência não prova causa exclusiva, e não há comprovação de defeito de produção. Séries incompletas ou inválidas não são aprovações.

Regras e anexos da execução oficial passam a prevalecer sobre a descrição histórica da TEST-11. Resultados passados não são reescritos.


## CKP-369 — Encerramento de heap — 15/12/2026

- TEST-13.3.19.1: 4/4 aprovados.
- TEST-13.4: 358/358 unitarios e 434/436 E2E.
- Total automatizado: 792/794.
- Duas excecoes de heap aceitas expressamente pelo proprietario.
- Comportamento observado considerado satisfatorio para o produto.
- Homologacao do produto integralmente aceita pelo proprietario.
- TEST-13.5 cancelada.
- Preservar avaliador, limites e evidencias originais.
- Reavaliar heap somente mediante necessidade concreta.
- Nenhum novo teste ou diagnostico autorizado nesta etapa.
- Ultimo DF3 confirmado: 97/79/51; franquia 5h posteriormente esgotada.
- Commit e push pendentes de autorizacao final.


## AND-01.2 - Retorno Android

Adaptador exclusivo Android nativo com um backButton, sem listeners Escape/popstate/Cordova adicionais. Reutiliza cancelamentos, closeForm e retorno do logo. Ordem real de abertura via MutationObserver de open. Raiz exige confirmacao solicitada pelo proprietario; so Fechar chama exitApp. Politica de Cancelar preservada sem nova protecao de rascunho. CSS isolado Android e padrao visual de receita mensal. [Detalhes e riscos](ANDROID-VOLTAR.md). Homologacao nativa pendente.


## MOB-02 - Rolagem nativa - 17/12/2026

- Liberar somente o encadeamento vertical de regioes pertinentes; manter contencao dos dialogs, geometria e listas independentes. Remover hit-test das extensoes invisiveis das barras, decidir eixo antes da captura horizontal e suprimir somente clique residual de arraste nas superficies locais. [Detalhes e homologacao pendente](MOB-02.md).

## CPD-03 - Aceite tecnico - 17/12/2026

- AND-01.2 e MOB-02 homologadas no Android.
- Unitarios: 368/368.
- E2E completo: 451/452.
- Total automatizado: 819/820 (99,88%).
- Ressalva: crescimento de heap no estresse Mobile-390.
- Metricas detalhadas nao recuperadas; equivalencia causal com falhas anteriores nao comprovada.
- Ressalva expressamente aceita pelo proprietario.
- Sem alteracao dos criterios de teste ou reabertura da auditoria.
- DF3: 15/82.
- Branch: feat/android-apk.


## MOB-03 - Scroll Snap inteligente - 17/12/2026

- Implementacao localizada, criterios, protecoes, testes preparados e nova linha de base DF3: [MOB-03](MOB-03.md). Branch feat/android-apk, base 5127008 conferidas. AND-01.2 e MOB-02 preservadas; homologacao desta alteracao pendente.
- Nenhum teste/check, sincronizacao ou compilacao executado por restricao expressa; sem commit/push/merge/deploy. Aguardar execucao exclusiva pelo operador e homologacao Android antes de avancar. Evidencias anteriores preservadas.


## MOB-03.1 - Alcance do Scroll Snap - 17/12/2026

- Causa comum: destino sem reserva de alcance no fim do documento; complemento inferior dinamico somente apos intencao validada, sem offsets por viewport, alteracao de dimensoes ou tolerancias. Testes preparados; resultados anteriores informados pelo operador e nova linha de base DF3 em [MOB-03.1](MOB-03.md#mob-031---alcance-do-destino---17122026).
- Sem testes/check, sincronizacao, compilacao ou commit/push/merge/deploy. Alteracoes pendentes e evidencias preservadas. Aguardar operador; nenhuma nova homologacao.


## MOB-03.2 - Tres estados estaveis - 17/12/2026

- Controlador anterior substituido por estados Visao geral/Operacional/Final; uma transicao por gesto, retorno de deslizamentos curtos, geometria nativa com extensao minima antes do rodape apenas apos gesto elegivel. Criterios, protecoes, testes CDP nativos e DF3: [MOB-03.2](MOB-03.md#mob-032---tres-estados-estaveis---17122026). Historico e alteracoes pendentes preservados.
- Sem testes/check, sincronizacao, compilacao, commit/push/merge/deploy. Aguardar execucao PowerShell e homologacao Android pelo operador. Nenhuma nova aprovacao.


## MOB-03.3 - Cadencia CDP - 17/12/2026

- Traces representativos mostram alcance geometrico criado e cadencia de comandos acima dos limites de intencao. Gerador CDP corrigido e instrumentado, sem alterar producao ou tolerancias. Fontes, numeros, limites da conclusao e DF3 em [MOB-03.3](MOB-03.md#mob-033---cadencia-real-dos-gestos-cdp---17122026).
- Nenhum teste/check, sincronizacao, compilacao ou commit/push/merge/deploy. Evidencias e alteracoes pendentes preservadas; aguardar operador. Causa DOM de todas as 13 falhas ainda nao comprovada.


## CKP-369 / MOB-03.4 - Dois estados - 17/12/2026

- Revisao funcional autorizada implementada: abertura preservada, painel a10px, rodape por scroll externo natural, sem terceiro snap; gestos lentos e cabecalho realmente oculto150ms reconhecidos. Uma pendencia por vez. Testes adaptados, horizontal Mobile-390 sem flexibilizacao. Decisoes e DF3: [MOB-03.4](MOB-03.md#ckp-369--mob-034---dois-estados-e-rodape-natural---17122026).
- Sem testes/check, sincronizacao, compilacao, commit/push/merge/CPD. Evidencias e alteracoes pendentes preservadas. Execucao PowerShell e homologacao Android exclusivas do proprietario; zero novas aprovacoes.


## CKP-369 / MOB-03.5 - Limite geometrico - 17/12/2026

- Substituidos150ms por geometria real de cabecalho+primeira linha para decidir gestos lentos; observacao passiva de botoes do calendario e finalizacao compartilhada de touchend/touchcancel, sem controle concorrente. Dois estados, margem10px, rodape externo e gestos rapidos mantidos. Testes e DF3: [MOB-03.5](MOB-03.md#ckp-369--mob-035---limite-geometrico-dos-gestos-lentos---17122026).
- Sem testes/check, compilacao, sincronizacao, CPD ou commit/push/merge/deploy; evidencias preservadas. Aguardar execucao e homologacao Android do proprietario, sem inferir aprovacao.


## CKP-369 / MOB-03.6 - Progresso real - 17/12/2026

- Substituida geometria do cabecalho por progresso entre destinos:49/50/51%, empate na origem; rapido com distancia/velocidade minimas. Eixo fixo, retencao localizada de diagonal ambiguo, reverso invalida assentamento anterior. Dois estados,10px e rodape externo preservados. Decisoes, testes preparados e DF3: [MOB-03.6](MOB-03.md#ckp-369--mob-036---progresso-eixo-fixo-e-finalizacao---17122026).
- Homologacao anterior8/11 Android informada; falha horizontal Mobile-390 e evidencias preservadas. Sem testes/check, sincronizacao, compilacao, commit/push/merge/CPD. Aguardar proprietario; zero novas aprovacoes.


## CKP-369 / MOB-03.6-T - Testes - 17/12/2026

- Android16/16, Node388/388 e E2E41/44 informados. Trajeto70% corrigido para superficie alcancavel; horizontal Mobile-390 examinado sem causa de producao comprovada, assercoes preservadas e alvo instrumentado; oito casos de protecao restaurados. [Detalhes e DF3](MOB-03.md#ckp-369--mob-036-t---testes-e-documentacao---17122026).
- Somente testes/documentacao; producao e evidencias preservadas. Nenhum teste/check, sincronizacao, compilacao ou CPD. Aguardar proprietario.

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

## CKP-369 / MOB-04.1 - Identidade visual Financeiro - 17/12/2026

Escopo autorizado: somente CSS/documentacao; quatro botoes do painel principal Financeiro mobile (Comprovantes, Extrato, Ver Detalhes e Adicionar). Nenhum JS/HTML, testes ou layout alterado nesta atividade. Preservadas alteracoes pendentes MOB-03 e evidencias anteriores.

Implementacao em mobile.css: extraidos literalmente os cinco valores do bloco IDENTIDADE VISUAL COMPARTILHADA - MENU E COMPROMISSO para variaveis CSS compartilhadas em :root: border, border-top-color, border-bottom-color, background e box-shadow. O bloco original passa a consumir esses mesmos valores, sem modificar valores computados, seletores ou geometria do Menu e dos outros paineis. Valores nao duplicados. Nova regra final restrita a max-width652px aplica somente essas cinco propriedades aos quatro seletores financeiros autorizados.

Cascata revisada por leitura dirigida: havia identidade anterior em style.css/tema-dark.css e background/border/box-shadow proprios do (+) em mobile.css, incluindo hover. A regra financeira final fora de @layer supera as regras em camadas; especificidade localizada com body e variante hover do (+) supera as sombras anteriores sem !important. Mantidas regras anteriores fora deste escopo, para nao modificar outros botoes ou viewports. Nao aplica classe botao-menu. Nao altera cores de texto, fontes, icones, dimensoes, borda circular50%, transformacoes/pressao, brilho por filter, espaçamentos, areas de toque/pseudoelementos, foco, opacity, cursor, disabled ou acessibilidade. Extrato permanece funcionalmente desabilitado. Os cinco botoes superiores e o Menu mantem a identidade anterior, agora referenciada pelos mesmos tokens.

Nenhum teste/check, sincronizacao, compilacao, commit, push ou CPD executado. Sem capturas ou novas evidencias de runtime; validacao visual pendente exclusivamente pelo proprietario em360x800 e390x844. Conferir os quatro botoes (normal/hover/pressao/foco), Extrato desabilitado, circulo do (+), dimensoes e Menu/paineis nao autorizados sem mudancas. Nao se declara homologacao apenas pela revisao estatica.

DF3 nova linha de base: X/Y/Z pre/pos, capacidade/contexto/crescimento liquido, modelo/effort efetivamente confirmados, consumo5h/semanal em p.p. e logs em bytes indisponiveis. INPUT estimado~5000 tokens, OUTPUT visivel incluindo comandos~2400, proporcao~0,48; aproximacao manual textual de ordem de grandeza, nao tokenizer/faturamento; logs separados nao somados. Um objetivo visual implementado, zero homologados; retrabalho quantitativo indisponivel. Sem agentes ou diagnostico amplo.

## CKP-369 / MOB-04.2 - Identidade Estudo - 17/12/2026

Escopo exclusivamente CSS/documentacao: Planejamento (.card-estudo .estudo-botao-metas), Adicionar (.card-estudo .estudo-botao-adicionar) e Ver Detalhes (.card-estudo .estudo-cabecalho > .botao-detalhes), somente max-width652px. Ampliado o MESMO bloco final de identidade MOB-04.1 em mobile.css, sem copiar valores, criar tokens ou outro padrao. Consome as cinco variaveis --ci-identidade-borda/borda-topo/borda-base/fundo/sombra existentes.

Revisao estatica dirigida de mobile.css, style.css e tema-dark.css identificou sombras antigas de Planejamento, inclusive hover/active, e hover do (+). Seletores localizados no bloco compartilhado, fora de @layer e com especificidade suficiente inclusive para .card-central.card-estudo nos estados interativos, prevalecem somente nas cinco propriedades autorizadas. Mantidos os demais efeitos existentes (filter, transform, outline), circularidade50% do (+), fontes, icones, tamanhos, posicoes, espaçamentos, areas de toque/pseudoelementos, funcionalidade e acessibilidade. Nao alterados valores/tokens ou seletores financeiros da MOB-04.1, Menu, cinco botoes superiores, outros paineis, HTML, JavaScript ou MOB-03.

Sem testes/checks, compilacao, sincronizacao, commit/push/merge ou CPD. Evidencias e alteracoes pendentes preservadas. Aguardar homologacao visual EM LOTE pelo proprietario em360x800 e390x844, verificando os tres botoes em repouso/hover/pressao/foco, circulo do (+) e preservacao do Financeiro/Menu. Sem nova aprovacao inferida de CSS estatico.

DF3 nova linha de base: X/Y/Z pre/pos, capacidade/contexto/crescimento, modelo/effort efetivamente confirmados, consumo observado5h/semanal em p.p. e logs em bytes indisponiveis. INPUT estimado~2500 tokens, OUTPUT visivel incluindo comandos~1600, proporcao~0,64; aproximacao manual textual de ordem de grandeza, nao tokenizer/faturamento; logs separados nao somados. Um objetivo implementado, zero homologados; retrabalho quantitativo indisponivel. Sem agentes ou diagnostico amplo.

## CKP-369 / MOB-04.3 - Identidade Rotina - 17/12/2026

Escopo exclusivamente CSS/documentacao: Manha/Tarde/Noite (#painel-rotina .rotina-coluna-periodos > .rotina-periodo-card), Adicionar (#painel-rotina #card-agenda-hoje .rotina-botao-adicionar) e Ver Detalhes (#painel-rotina .rotina-cabecalho > .botao-detalhes). Ampliado o MESMO bloco final max-width652px em mobile.css, reutilizando as cinco variaveis --ci-identidade-* existentes. Nenhuma nova declaracao de valores ou padrao visual.

Revisao dirigida confirmou sombras antigas dos periodos e do (+), incluindo interacoes, e selecao por .rotina-periodo-card[aria-pressed="true"] com outline2px e offset2px. A regra compartilhada prevalece em background/border/box-shadow, inclusive hover/active dos periodos e hover do (+), pela cascata final fora de @layer e especificidade localizada. NAO altera outline, outline-offset, color/fill/stroke dos icones esmeralda, aria-pressed, transform/filter, circularidade, foco, dimensoes, fontes, posicoes ou areas de toque. Nenhum seletor de icone ou regra de selecao foi modificado; indicacao selecionada permanece independente do fundo compartilhado.

MOB-04.1/MOB-04.2, MOB-03, Menu, cinco botoes superiores e demais paineis preservados. Sem HTML/JavaScript ou alteracao funcional. Nenhum teste/check, compilacao, sincronizacao, commit/push/merge ou CPD executado. Evidencias e alteracoes pendentes intocadas. Aguardar homologacao visual em lote pelo proprietario em360x800 e390x844: tres periodos normal/hover/pressao/selecionado/foco e icones esmeralda, (+) circular, Ver Detalhes, geometria e demais paineis sem regressao. Nao inferir homologacao a partir de revisao estatica.

DF3 nova linha de base: pre/pos X/Y/Z, capacidade/contexto/crescimento, modelo/effort efetivamente confirmados, consumo observado5h/semanal em p.p. e logs em bytes indisponiveis. INPUT estimado~2600 tokens, OUTPUT visivel incluindo comandos~1500, proporcao~0,58; aproximacao manual textual de ordem de grandeza, nao tokenizer/faturamento; logs separados nao somados. Um objetivo visual implementado, zero homologados; retrabalho quantitativo indisponivel. Sem agentes ou diagnostico amplo.

## CKP-369 / MOB-04.5 - Ocultar mes Financeiro Meus Planos - 17/12/2026

Escopo exclusivamente CSS/documentacao. Leitura dirigida identificou regra mobile antiga exibindo .check-finance-header-month com display:block e FIN-19.3 exibindo o componente nativo .financeiro-calendario-mensal com display:flex. Na FIN-19.3 o select ja era oculto por seletor mais especifico. Corrigidas as duas declaracoes de exibicao para display:none, sob max-width652px e restritas a .meus-planos-painel[data-painel="financeiro"] .check-module-header > componente. Assim tanto select.check-finance-header-month quanto .financeiro-calendario-mensal ficam ocultos; nenhum display posterior dos componentes foi encontrado no arquivo.

Display:none remove caixa, espacamento proprio, foco sequencial e hit-test de ambos e descendentes sem remover DOM ou alterar competencia/sincronizacao/filtros em JavaScript. Sem HTML/JS, seletor mensal da tela principal, +Novo, titulo Financeiro, outros controles/paineis/formularios ou MOB-04.1/04.2/04.3/MOB-03 modificados. As regras internas do componente permanecem inativas, sem refatoracao alheia ao objetivo.

Nenhum teste/check, compilacao, sincronizacao, commit/push/merge ou CPD executado. Evidencias e alteracoes pendentes preservadas. Aguardar homologacao visual em lote pelo proprietario, em360x800/390x844: ausencia dos dois seletores, ausencia de foco/toque e preservacao do cabecalho/+Novo e filtros financeiros. Sem aprovacao inferida de revisao estatica.

DF3 nova linha de base: pre/pos X/Y/Z, capacidade/contexto/crescimento liquido, modelo/effort efetivamente confirmados, consumo5h/semanal em p.p. e logs em bytes indisponiveis. INPUT estimado~1800 tokens, OUTPUT visivel incluindo comandos~1100, proporcao~0,61; aproximacao manual textual de ordem de grandeza, nao tokenizer/faturamento; logs separados nao somados. Um objetivo implementado, zero homologados; retrabalho quantitativo indisponivel. Sem agentes ou diagnostico amplo.

## CKP-369 / MOB-04.5.1 - Remocao definitiva do seletor Meus Planos - 17/12/2026

Dependencias consultadas antes da exclusao: criacao em criarPainel, sincronizarMesFinanceiro, referencias em fontes JS/HTML/CSS e testes direcionados. Nao encontrados consumidores de producao externos dos componentes exclusivos removidos nas fontes consultadas. Removido de script.js o bloco do seletor exclusivo do cabecalho (criarMesSelect, listener change, insertBefore), FIN-19.3 completo (label, rotulo, input date, showPicker/click/change, min/max, renderizacao do rotulo e insertBefore), manager.atualizarCalendarioMensal e sua chamada inicial, bem como sincronizacao/chamada exclusivas em sincronizarMesFinanceiro. O componente nao e mais criado no DOM, nem permanece oculto.

CSS excluido em mobile.css: bloco antigo de seletor mensal neon suave no cabecalho Meus Planos; FIN-19.3 inteiro (ocultacoes, layout, rotulo, seta ::after, input/picker e focus-within). Nenhuma regra desses componentes permanece necessaria. Bloco visual compartilhado MOB-04.1/04.2/04.3 preservado integralmente. Seletor da tela principal intacto.

Preservados por dependencias reais: criarMesSelect generico e seus formatos/opcoes, usado pelo seletor principal e outros modulos; sincronizarMesFinanceiro e renovacao temporal das opcoes do seletor principal; manager.filter e intencaoConsultaMensal automatica/manual, filterRecords, eventos e operadores temporais, sincronizacao/dados, titulo e +Novo, formularios e demais controles. Nenhuma refatoracao ampla. Assets Android gerados nao sincronizados nem editados; entrega corresponde as fontes, APK somente apos futura etapa autorizada.

Testes adaptados sem execucao: tests/formulario-generico.test.cjs exige ausencia do DOM/propriedades removidas e continua exercitando filtros internos de novembro/dezembro/janeiro, vazio, titulo e persistencia. tests/financeiro-formulario.test.cjs nao fabrica mais seletor obsoleto: exercita handlers de producao do seletor principal, sincronizacao com filtro, rendereizacoes, renovacao temporal de opcoes/listeners e consulta manual persistente. tests/e2e/financeiro-graficos.spec.cjs exige contagem DOM zero do componente e muda competencia pelo seletor real da tela principal, retornando via Ver Detalhes; mantida verificacao de selecao historica do grafico e integridade dos dados.

Nenhum teste/check, compilacao, sincronizacao, commit/push/merge ou CPD executado. Restricao explicita desta entrega adia npm.cmd run check mesmo apos edicao JS; operador deve executa-lo antes de homologar/avancar. Evidencias e alteracoes pendentes preservadas. Validacao futura mobile360x800/390x844, com pastas exclusivas test-evidence e --output explicito para Playwright, executado somente pelo proprietario. Conferir competencia automatica/manual, filtros, +Novo/titulo e ausencia efetiva do controle, sem snapshots atualizados automaticamente.

DF3 nova linha de base: X/Y/Z pre/pos, capacidade/contexto/crescimento liquido, modelo/effort efetivamente confirmados, consumo5h/semanal em p.p., logs em bytes e retrabalho quantitativo indisponiveis. INPUT estimado~6500 tokens, OUTPUT visivel incluindo comandos~3800, proporcao~0,58; aproximacao manual textual de ordem de grandeza, nao tokenizer/faturamento; logs separados nao somados. Um objetivo implementado, zero novos homologados; remocao funcional autorizada substitui ocultacao MOB-04.5. Sem agentes ou diagnostico amplo.

## CKP-369 / MOB-04.5.1-T - Referencia do teste Estudo - 18/12/2026

Comparacao direta com git diff da versao anterior confirmou substituicao indevida de duas operacoes month.value/month.dispatch no teste Estudo: periodo vazio preserva registros de outro mes e nao grava ao navegar. A funcao consultar pertence exclusivamente ao teste Financeiro e nao existe no escopo Estudo, causando ReferenceError na linha1709. Restauradas literalmente as duas operacoes originais, para novembro/dezembro, usando const month=h.homeMonth.children[0] ja existente. Todas as assercoes e criterios originais preservados, inclusive dados e ausencia de gravacoes.

Somente tests/formulario-generico.test.cjs e documentacao alterados nesta atividade; demais alteracoes pendentes preservadas. Nenhum seletor financeiro removido foi restaurado, nenhuma mudanca de producao. Nenhum teste/check, compilacao, sincronizacao, commit/push ou CPD executado. Evidencias anteriores intocadas; execucao exclusiva do operador.

DF3 nova linha de base: pre/pos X/Y/Z, capacidade/contexto/crescimento, modelo/effort confirmado, consumo5h/semanal em p.p. e logs em bytes indisponiveis. INPUT estimado~2100 tokens, OUTPUT visivel incluindo comandos~1100, proporcao~0,52; aproximacao manual textual, nao tokenizer/faturamento; logs separados nao somados. Um defeito de referencia corrigido estaticamente, zero novos homologados. Retrabalho: substituicao extrapolou o escopo do teste Financeiro na MOB-04.5.1. Sem agentes ou diagnostico amplo.

## CKP-369 / MOB-04.6 - Botao Despesa inativo - 18/12/2026

Criacao localizada em script.js junto de manager.botaoNovoFinanceiro: somente quando matchMedia(max-width652px) e verdadeiro ao montar o painel, agrupa +Novo existente e novo button type=button com texto −Despesa. Nenhum controle criado fora desse escopo inicial. Grupo mantém os dois imediatamente lado a lado; botao novo disabled nativo, sem listener/handler funcional, aria-label explicita indisponibilidade. +Novo conserva objeto, classe e handler originais, titulo preservado. Nao implementada logica de despesas, dados ou filtros.

mobile.css: regra geometrica existente de +Novo ampliada aos botoes do grupo (28px altura, padding0/14px, borda1px, raio10px, SegoeUI14px/600 e cor originais). Largura intrinseca do novo texto, sem largura fixa por viewport. Cabecalho financeiro permite wrap e grupo nao quebra internamente: quando necessario ocupa linha seguinte por inteiro, preservando titulo e fontes, sem comprimir controles. Grupo gap8px e alinhamento final. Encaixe projetado para360x800/390x844, ainda nao medido em runtime; homologacao visual obrigatoria.

Cinco tokens vermelhos reutilizaveis --ci-identidade-vermelha-borda/borda-topo/borda-base/fundo/sombra centralizados em :root mobile. Gradiente vermelho180deg com stops0/45/100%, bordas iluminadas e quatro sombras com mesmas geometrias/alfas do Menu, alterando apenas matizes. Regra disabled utiliza esses tokens, opacity1 e cursor default: inacessivel por ativacao/foco nativos, sem descaracterizar acabamento. MOB-04.1/04.2/04.3, MOB-03, controle mensal removido, demais paineis e formularios nao alterados.

Nenhum teste/check, compilacao, sincronizacao, commit, push, merge ou CPD executado. Restricao de nao executar testes adia npm.cmd run check apos alteracao JS; operador deve executar antes de homologar/avancar. Evidencias anteriores e alteracoes pendentes preservadas. Homologacao pelo proprietario em360x800/390x844: +Novo abre o fluxo anterior, −Despesa nao age nem recebe foco, sem overflow/corte, titulo e demais controles preservados. A condicao mobile e avaliada na montagem, nao acrescentado listener de resize fora do objetivo Android.

DF3 nova linha de base: X/Y/Z pre/pos, capacidade/contexto/crescimento, modelo/effort efetivamente confirmados, consumo5h/semanal em p.p., logs em bytes e retrabalho quantitativo indisponiveis. INPUT estimado~3000 tokens, OUTPUT visivel incluindo comandos~2200, proporcao~0,73; aproximacao manual textual, nao tokenizer/faturamento; logs separados nao somados. Um objetivo visual implementado, zero novos homologados. Sem agentes ou diagnostico amplo.

## CKP-369 / MOB-04.7.1 - Transferencia funcional para Despesa - 18/12/2026

Mudanca exclusiva do cabecalho Financeiro Meus Planos mobile: condicao matchMedia(max-width652px) reaproveitada na montagem. criarBotao(+Novo) recebe null como callback no mobile, disabled nativo e aria-disabled=true, label de indisponibilidade e texto original. Nenhum handler de cadastro e registrado nele nesse escopo, nem bloqueado apenas por disabled. Fora do mobile continua com handler original, sem expansao de comportamento. −Despesa e criado habilitado via criarBotao e recebe a unica chamada manager.abrirNovoRegistroFinanceiro(), sem parametros. Label acessivel atualizado para Adicionar nova despesa financeira.

Reaproveitados integralmente dialogo, validacoes, persistencia e implementacao do manager; nenhum fluxo novo/duplicado, nenhum evento em lapis, receitas extras ou (+) principal alterado. CSS localizado: acabamento vermelho agora independe de :disabled, preservando a aparencia ao habilitar; +Novo disabled conserva opacity1 e cursor default, sem alterar texto, cores, geometria ou fontes. Nao alterados tokens MOB-04 ou outros controles.

Teste direcionado preparado em tests/formulario-generico.test.cjs: presenca/ordem conjunta e textos, estados/labels, ZERO listeners click em +Novo (inclusive disparo forcado pelo mock sem acao), um listener em −Despesa, chamada sem argumentos uma vez por clique, abertura do mesmo formulario especializado sem abrir receita extra e sem recriar dialogo. Teste existente fora do escopo mobile permanece verificando funcionamento anterior do +Novo. Validacoes/persistencia genericas nao reescritas.

Arquivos funcionais alterados: script.js, mobile.css e teste indicado. Sem testes/check, compilacao, sincronizacao, commit, push, merge ou CPD. npm.cmd run check adiado pela restricao expressa de execucao, obrigatorio ao operador antes de homologar. Evidencias e alteracoes anteriores preservadas. Aguardar homologacao Android360x800/390x844: +Novo inativo, Despesa abre/cancela/salva pelo fluxo existente, lapis/receitas extras/(+) principal intactos. Nao inferir aprovacao a partir da implementacao.

DF3 nova linha de base: pre/pos X/Y/Z, capacidade/contexto/crescimento, modelo/effort efetivamente confirmados, consumo5h/semanal em p.p., logs em bytes e retrabalho quantitativo indisponiveis. INPUT estimado~3000 tokens, OUTPUT visivel incluindo comandos~2200, proporcao~0,73; aproximacao manual textual, nao tokenizer/faturamento; logs separados nao somados. Um objetivo implementado, zero novos homologados. Sem agentes ou diagnostico amplo.

## CKP-369 / MOB-04.7.1-V - Identidade Despesa habilitado - 18/12/2026

Correcao exclusivamente CSS/documentacao. Diagnostico dirigido: a regra geometrica compartilhada .check-module-panel[aria-labelledby="check-titulo-financeiro"] > .check-module-header > .check-finance-header-actions > button tem especificidade0,4,1 e tambem declara acabamento verde; a regra vermelha anterior tinha0,4,0 e podia perder. A regra generica de foco visivel usa outline verde2px/offset2px. Nao e necessario mudar JS, geometria, tokens ou funcionalidades.

Regra vermelha EXISTENTE ampliada com ancestral .check-module-header para0,5,0 e variante explicita :is(:hover,:active,:focus,:focus-visible). Os cinco tokens vermelhos MOB-04.6 sao usados em repouso e estados interativos sem duplicar declaracoes ou valores. Regra exclusiva de foco altera APENAS outline-color usando token de borda superior vermelho; espessura, estilo e afastamento do indicador permanecem os existentes, sem outline:none ou supressao de foco. +Novo, formularios, outros botoes/paineis e todas as implementacoes anteriores preservados. Somente mobile max-width652px.

Nenhum teste/check, compilacao, sincronizacao, commit/push ou CPD executado. Evidencias e alteracoes pendentes preservadas. Aguardar homologacao visual em lote360x800/390x844 pelo proprietario, inclusive hover/active/focus-visible, aparencia vermelha e foco distinguivel. Nao declarar aprovado por leitura estatica.

DF3 nova linha de base: pre/pos X/Y/Z, capacidade/contexto/crescimento, modelo/effort efetivamente confirmados, consumo5h/semanal em p.p. e logs em bytes indisponiveis. INPUT estimado~2200 tokens, OUTPUT visivel incluindo comandos~1200, proporcao~0,55; aproximacao manual textual, nao tokenizer/faturamento; logs separados nao somados. Um conflito visual corrigido estaticamente, zero homologados; retrabalho: precedencia do acabamento vermelho. Sem agentes ou diagnostico amplo.

## CKP-369 / MOB-04.7.2 - Receita substitui lapis mobile - 18/12/2026

No cabecalho Financeiro Meus Planos mobile, +Novo passa a +Receita, habilitado e com label Abrir opcoes de receitas extras. Handler unico chama manager.financeiroReceitasExtras.abrir() sem parametros, em vez da chamada de despesas, que continua exclusiva de −Despesa no mobile. Nao ha disabled/aria-disabled antigo. Mesma classe/geometria/altura/padding/fonte e efeitos; regra CSS explicita usa cinco tokens verdes existentes nos estados normal/hover/active/focus com especificidade maior que regras genericas. Sem novos tokens ou formulario duplicado.

Lapis: criacao do button, handler, SVG/path, referencia manager.botaoEditarReceitaMensal e insercao condicionados EXCLUSIVAMENTE ao ramo nao mobile, preservado por limite de escopo. No mobile nada disso e criado ou anexado. Criacao de manager.financeiroReceitasExtras permanece uma vez fora desse ramo, junto do valor da receita; financeiro/receitas-extras.js e fluxos Editar/Acrescentar/Cancelar, filtros, validacoes e persistencia intactos. Nenhuma regra de ocultacao para lapis mobile adicionada.

Dependencia detectada: botoes de duvida (?) tinham a classe visual __edit alem de __duvida. Portanto as declaracoes compartilhadas nao foram descartadas: preservadas para __duvida, que agora e sua classe exclusiva; removidas regras/pseudorreferencias __edit mobile e regra exclusiva __edit svg. Estilo do lapis fora do escopo mobile nao e aplicado por essas medias. Removida regra :disabled exclusiva do antigo +Novo. Os botoes de duvida continuam disabled, nao recebem handler e conservam acabamento. −Despesa, (+) principal e demais componentes preservados.

Teste direcionado existente em tests/formulario-generico.test.cjs atualizado: +Receita habilitado/rotulado e um listener; lapis/referencia ausentes no mobile; Receita chama abrir de receitas sem argumentos, nao aciona cadastro de despesa; −Despesa continua chamando abrirNovoRegistroFinanceiro sem argumentos e abre o mesmo formulario especializado sem recriacao. Suites existentes financeiro-receitas-extras.test.cjs, financeiro-formulario.test.cjs e formulario-generico.test.cjs de Editar/Acrescentar/Cancelar, filtros e persistencia permanecem com seus criterios, sem reescrita do modulo. Nenhum resultado de execucao novo.

Arquivos alterados nesta etapa: script.js, mobile.css, tests/formulario-generico.test.cjs e documentacao. Nenhum teste/check, compilacao, sincronizacao, commit/push/merge ou CPD executado. Check JS adiado pela restricao expressa, obrigatorio ao operador antes de homologar. Evidencias e alteracoes anteriores preservadas. Homologar360x800/390x844: Receita abre Editar/Acrescentar/Cancelar existentes, verde em todos estados, Despesa independente, ausencia real do lapis, titulo/espacamento e duvidas intactos. Sem aprovacao inferida de revisao estatica.

DF3 nova linha de base: pre/pos X/Y/Z, capacidade/contexto/crescimento, modelo/effort efetivamente confirmados, consumo5h/semanal em p.p., logs em bytes e retrabalho quantitativo indisponiveis. INPUT estimado~4500 tokens, OUTPUT visivel incluindo comandos~3200, proporcao~0,71; aproximacao manual textual, nao tokenizer/faturamento; logs separados nao somados. Um objetivo implementado, zero novos homologados. Uma tentativa de comando teve erro de parsing antes de executar e foi corrigida, sem afetar evidencias. Sem agentes ou diagnostico amplo.

## CKP-369 / MOB-04.7.2-D - Remover duvidas mobile - 18/12/2026

Busca dirigida solicitada em script.js/mobile.css/tests: botoesDuvida somente nos campos2/3/4 de criarPainel, regras CSS exclusivas e nenhuma dependencia direta em testes. Criacao criarBotao(?), aria-label, disabled e appendChild agora executados somente no ramo !cabecalhoFinanceiroMobile, preservando comportamentos fora do escopo autorizado. No mobile nao ha criacao ou DOM oculto. Mantidos linhaValor, append do valor, campo, rotulos e referencia dos valores; nenhuma geometria compartilhada foi editada.

Removidas de mobile.css todas as regras exclusivamente destinadas a __duvida, incluindo acabamento MOB-04.7.2 completo e regras anteriores de tipografia/tamanho. Regra verde de +Receita e tokens compartilhados intactos. Referencias remanescentes na busca estao apenas no ramo nao mobile de script.js. Nenhum teste adaptado, pois busca nao encontrou dependencia direta dos elementos removidos. Nenhuma alteracao funcional de receitas/despesas, dados, filtros ou controles compartilhados.

Nenhum teste/check, compilacao, sincronizacao, commit/push/merge ou CPD executado. Check JS pendente do operador antes de homologar, adiado por restricao expressa. Evidencias e demais alteracoes pendentes preservadas. Homologacao visual mobile360x800/390x844 pelo proprietario: campos2/3/4 sem ?, valores/rotulos/caixas preservados, Receita/Despesa intactos. Sem aprovacao inferida de revisao estatica.

DF3 nova linha de base: pre/pos X/Y/Z, capacidade/contexto/crescimento, modelo/effort confirmado, consumo5h/semanal em p.p., logs em bytes e retrabalho quantitativo indisponiveis. INPUT estimado~2200 tokens, OUTPUT visivel incluindo comandos~1300, proporcao~0,59; aproximacao manual textual, nao tokenizer/faturamento; logs separados nao somados. Um objetivo implementado, zero novos homologados. Sem agentes ou diagnostico amplo.

## CKP-369 / PROT-PROMPT-01 - Preparacao tecnica otimizada

- Localizar previamente arquivos, funcoes, seletores, dependencias e regras.
- Fornecer ao Codex caminhos, referencias e trechos relevantes.
- Identificar conflitos e causas provaveis antes da implementacao.
- Delimitar alteracoes autorizadas e componentes que devem ser preservados.
- Evitar diagnosticos amplos e leituras redundantes.
- Definir criterios de aprovacao e testes proporcionais ao impacto.
- Prever o consumo DF3 e recalibrar com os resultados reais.
- Manter SOL 1 Baixo como padrao.
- Distinguir codigo publicado de alteracoes locais nao verificadas.
- Preservar o protocolo de execucao de testes pelo operador.

## CKP-369 / MOB-04.6-T - Escopo matchMedia - 18/12/2026

Correcao exclusiva do ReferenceError window is not defined em criarPainel: declaracao cabecalhoFinanceiroMobile passa de window.matchMedia para typeof escopo.matchMedia === "function" && escopo.matchMedia("(max-width: 652px)").matches. Preservados nome, condicao de viewport e consumidores. Causa: dependencia de global window nao fornecido pelo helper; createRealPanel ja injeta escopo.matchMedia com options.mobile. Sem mock global, mudanca de assercoes, CSS ou funcionalidades. Uma linha de producao alterada; demais alteracoes locais preservadas, sem publicacao.

Nenhum teste/check, compilacao, sincronizacao, commit/push ou CPD executado. Check apos JS adiado pela restricao explicita, pendente do operador antes de homologar. Evidencias anteriores intactas. Testes existentes com options.mobile e sem matchMedia permanecem como criterios, sem alteracao. Sem diagnostico amplo.

DF3 nova linha de base: X/Y/Z pre/pos, capacidade/contexto/crescimento, modelo/effort efetivamente confirmados, consumo observado5h/semanal em p.p., logs em bytes e retrabalho quantitativo indisponiveis. INPUT estimado~1200 tokens, OUTPUT visivel incluindo comandos~1000, proporcao~0,83; aproximacao manual textual de ordem de grandeza, nao tokenizer/faturamento; logs separados nao somados. Um erro de referencia corrigido estaticamente, zero novos homologados; retrabalho: dependencia direta de window introduzida na MOB-04.6. Sem troca de modelo presumida.

## CKP-369 / MOB-04-E2E-T - Acionador Despesa e virada automatica - 18/12/2026

Correcao exclusivamente em dois pontos de E2E. abrirModal de tests/e2e/support/checklist-mobile.cjs agora localiza dentro de painel o button de nome exato Adicionar nova despesa financeira, confirmado em script.js. Apenas locator financeiro substituido; tap, dialog:modal, assercoes e retorno subsequentes intactos. Demais modulos nao alterados.

Em tests/e2e/financeiro-graficos.spec.cjs removida tentativa de navegacao/selecionar mes por controle inexistente no contexto: page.clock.setFixedTime para2027-01-12T12:00:00-04:00 e window.CheckClock.atualizar() pelo mesmo objeto de pagina. API conferida em criarRelogioTemporal e atualizarTempoFinanceiro: evento check:tempo-alterado atualiza financeiro.filter quando intencaoConsultaMensal e automatica, sincroniza opcoes e renderiza. Sem alterar intencao/filtro por script, sem reload ou recriacao do grafico. Interface confirma competencia por h3 da lista de registros == [Janeiro], unico registro fixture em2027-01. Mantida a assercao original do valor historico selecionado R$1.200,00 apos virada, e todas as demais verificacoes de valores/graficos/rolagem/registros/snapshots e tolerancias. Nenhum snapshot atualizado.

Nenhum codigo de producao, CSS, fixture financeira ou controle removido restaurado. Nenhum teste/check, compilacao, sincronizacao, commit/push ou CPD executado. Evidencias e alteracoes anteriores preservadas. Operador executara testes afetados nos projetos mobile360x800/390x844 com saidas exclusivas; nao inferir aprovacao a partir da revisao estatica.

DF3 nova linha de base: pre/pos X/Y/Z, capacidade/contexto/crescimento, modelo/effort confirmado, consumo5h/semanal em p.p. e logs em bytes indisponiveis. INPUT estimado~2400 tokens, OUTPUT visivel incluindo comandos~1600, proporcao~0,67; aproximacao manual textual, nao tokenizer/faturamento; logs separados nao somados. Dois pontos de teste atualizados, zero novos homologados; retrabalho de acionador/estímulo temporal obsoletos. Sem agentes ou diagnostico amplo.

## CKP-369 / MOB-04.9.1 - Cadastro sobre a tela inicial - 18/12/2026

CPD-05: homologacao Android relatou navegacao indevida dos quatro botoes circulares. Causa localizada: handlers chamavam abrirModulo(abrirFormulario:true), e abrirPaginaMeusPlanos ativa pagina-meus-planos-ativa antes de abrir. Somente handlers de .estudo-botao-adicionar, .rotina-botao-adicionar, .compromisso-prioridade-adicionar e .lembrete-semanal-adicionar migrados para app.abrirCadastroInicio, conservando dataExibida/dataReal e acionador. Ver Detalhes, Planejamento e outros abrirModulo intactos. Helper aceita somente esses quatro modulos; fora do mobile delega ao caminho anterior. Estudo conserva regra anterior de referenciaNavegacaoFinanceiro e dataCalendario quando explicita; demais modulos conservam seus defaults/datas. Guarda contra duplicacao de modal ja aberto.

script.js reutiliza manager.openForm/closeForm. Na abertura sobreInicio mobile, o MESMO formDialog e movido temporariamente para host em document.body, com ancestralidade .meus-planos-painel[data-painel] > .check-module-panel mantida. CSS unico de contexto display:contents evita criar caixa de painel; regras visuais existentes nao sao duplicadas. Comentario ancora guarda a posicao exata de origem. closeForm restaura dialogo antes de reinserir formulario/status, remove host/ancora, conserva scrollY/scrollLeft e devolve foco preventScroll ao acionador. cancel e close nativos convergem para mesma limpeza; AND-01.2 ja despacha cancel e nao foi alterado. Sem navegacao, gravacao de pagina ativa, novo formulario, validacao ou persistencia paralela. Financeiro e seus acionadores nao usam esse caminho.

## CKP-369 / MOB-04.9.2 - Recomposicao do carrossel - 18/12/2026

Causa localizada: efeito dividia scrollLeft por passo calculado com largura zero+gap quando oculto, e obterIndiceAtual retornava zero sem passo, permitindo gravacao invalida. mobile.js agora exige pagina inicial visivel, clientWidth>0 e getClientRects valido antes de efeito/agendamento/medicao; medir passo requer largura de painel>0. Sem geometria retorna null e nao grava. Salvar indice valido tambem atualiza indiceSalvo em memoria.

retornarPaginaInicial informa retorno e eventual destino direto; no proximo frame disponivel restaura indice valido e solicita recomposicao do efeito com nova geometria. Geracao de retorno invalida restauracao pendente quando ocorre navegacao direta mais recente, incluindo restauracao inicial ainda pendente. Formula e variaveis 3D --ci-carrossel-escala/opacidade/rotacao preservadas. Nenhuma alteracao no controlador homologado MOB-03, limiares ou CSS de scroll snap.

### Testes e restricoes desta entrega

Preparados tests/cadastro-inicio.test.cjs (quatro rotas, datas/acionador, ausencia de navegacao, anti-duplicacao, Estudo implicito e Financeiro excluido) e tests/e2e/cadastro-inicio-retorno.spec.cjs (quatro botoes x Salvar/Cancelar/cancel nativo, ausencia de Meus Planos, DOM unico, dados, foco e posicoes; Lembrete4 centralizado/efeito restaurado; evento oculto nao grava; navegacao direta Estudo vence retorno). Evento cancel E2E exercita o contrato usado por AND-01.2, nao equivale a botao fisico do Android. Mocks de tres paineis e helper Estudo adaptados somente para novo contrato de abertura, preservando criterios de datas/navegacao.

Arquivos de producao alterados: script.js, mobile.js, mobile.css e quatro arquivos painel.js indicados. Testes: dois novos, tests/formulario-generico.test.cjs, tests/rotina-painel.test.cjs, tests/compromisso-painel.test.cjs e tests/lembrete-painel.test.cjs. Nenhum teste/check, sincronizacao, compilacao, commit/push/merge ou encerramento CPD executado. Check JS adiado pela restricao expressa; obrigatorio ao operador antes de homologar/avancar. Evidencias e alteracoes pendentes anteriores (inclusive snapshots ja presentes no checkout) preservadas, nao geradas/atualizadas nesta atividade. Homologacao pendente, sem inferir aprovacao de implementacao local.

Execucao exclusiva pelo operador, PowerShell; cada tentativa usa UUID novo. Executar check antes do E2E; incluir regressao autorizada dos quatro modulos, MOB-03 e AND-01.2 conforme resultados, sem reutilizar diretorios anteriores ou atualizar snapshots. Validar Android real360x800/390x844: datas/campos/validacoes, Salvar/Cancelar/Voltar, foco, posicoes, estilos, Lembrete no retorno e troca direta durante retorno.

```powershell
$evidencia = Join-Path (Get-Location) ('test-evidence/mob-04-9-' + [guid]::NewGuid().ToString())
New-Item -ItemType Directory -Path $evidencia -ErrorAction Stop | Out-Null
npm.cmd run check *> (Join-Path $evidencia 'check.log')
if ($LASTEXITCODE -ne 0) { throw 'Preservar evidencias; check reprovado.' }
$env:PLAYWRIGHT_JSON_OUTPUT_FILE = Join-Path $evidencia 'resultado.json'
try {
    npx.cmd playwright test tests/e2e/cadastro-inicio-retorno.spec.cjs --project=Mobile-360 --project=Mobile-390 --output=(Join-Path $evidencia 'artefatos') --reporter=list,json
    if ($LASTEXITCODE -ne 0) { throw 'Preservar resultado inconclusivo/reprovado.' }
} finally { Remove-Item Env:PLAYWRIGHT_JSON_OUTPUT_FILE -ErrorAction SilentlyContinue }
```

DF3 nova linha de base conjunta aos dois objetivos explicitamente autorizados: pre/pos X/Y/Z, capacidade/contexto/crescimento, modelo/effort efetivamente confirmados, consumo5h/semanal em p.p., logs em bytes e retrabalho quantitativo indisponiveis. INPUT estimado~13000 tokens, OUTPUT visivel incluindo comandos~8000, proporcao~0,62; aproximacao manual textual de ordem de grandeza, nao tokenizer/faturamento; logs separados nao somados. Dois objetivos implementados, zero homologados. Uma operacao PowerShell usou Replace com sobrecarga indisponivel, foi corrigida e os quatro handlers inspecionados estaticamente; nenhuma evidencia perdida. Sem agentes ou diagnostico amplo. Incluir test-evidence nos backups; capturas exportadas, se necessarias, em Downloads.

## CPD-05 - Homologacao e aceite final - 18/12/2026

- Branch: feat/android-apk.
- Escopo: consolidacao MOB-04 e correcoes MOB-04.9.1 e MOB-04.9.2.
- Testes unitarios: 402/402 aprovados.
- Regressao E2E integral: 448/450 aprovados (46,2 minutos).
- Revalidacao complementar: 6/6 aprovados.
- Snapshots revisados e autorizados: 39.
- Sincronizacao Android: aprovada.
- Compilacao APK: BUILD SUCCESSFUL.
- Homologacao complementar no Android real: 20/20.

### Ressalvas tecnicas aceitas

1. Estudo / Mobile-360: deslocamento vertical intermitente
   de 379 px no retorno do cadastro inicial.
2. Compromisso / Mobile-390: divergencia visual de 1292
   pixels no snapshot do painel preenchido.

Ambas as falhas passaram em tres revalidacoes isoladas.
As causas permanecem indeterminadas.
Nao houve reproducao durante a homologacao complementar
no aparelho real.

O proprietario autorizou expressamente o aceite das duas
ressalvas e o encerramento do CPD-05 em 18/12/2026.

Decisao: preservar codigo e snapshots homologados.
Reabrir a investigacao mediante nova evidencia concreta.
Encerramento operacional condicionado ao commit e push.

## CKP-369 / CAL-01.1 - Botao flutuante do calendario - 18/12/2026

Branch feat/android-apk e HEAD bde24c7 conferidos; working tree limpo antes da tarefa. Alteracoes desta entrega sao locais nao verificadas, nao publicadas. Operador informou SOL GPT-6.1 Baixo; configuracao efetiva do agente nao verificavel nesta atividade, nenhuma troca automatica presumida.

calendario/painel.js: reutilizado dataSelecionada do controlador inicializar, sem estado paralelo de data/flag de selecao. atualizarBotaoFlutuante e chamada pela atualizacao central existente e por um unico ResizeObserver da grade (somente se disponivel). Nenhum timer/listener de resize adicional; inicializacao existente ja e idempotente. Button semantico criado somente apos selecao explicita com celula visivel mobile<=652px, reutilizado entre datas e removido do DOM se nao houver celula correspondente/selecionada. Navegacao mensal/anual e regras de selecao preexistentes intactas. Nenhum formulario/menu/cadastro ou alteracao de dados. O clique apenas stopPropagation; teclado segue comportamento nativo do button, sem aninhamento de button na celula. Label acessivel identifica data selecionada.

Posicionamento absoluto como IRMAO das celulas na grade relativa: diametro=offsetWidth*0,8, centro=offsetLeft+largura/2, top=offsetTop-diametro-3. Nao altera conteudo, numero, indicadores, tamanho ou position das celulas. ResizeObserver reposiciona usando a mesma selecao ao mudar a geometria. mobile.css: .check-calendario-adicionar consome os cinco tokens verdes MOB-04 existentes; circulo, relevo e sombra compartilhados, foco visivel e pseudoarea minima44px. #calendario-atual e grade com overflow visible e z-index local controlado para nao cortar primeira linha/extremos; nenhum overflow global/body alterado. Homologacao fisica de sobreposicoes ainda pendente.

Testes preparados: tests/calendario-painel.test.cjs adiciona modo mobile no mock DOM, verificando inicio sem botao, datas passada/atual/futura, unicidade, diametro/centro/vao, clique sem navegacao, teclado e remocao por mes/ano; mock passa a desfazer parentNode ao limpar filhos, conforme DOM real. tests/e2e/calendario-flutuante.spec.cjs verifica geometria e hit-test real nas extremidades/primeira linha, celulas inalteradas, unico botao, ausencia de modal/navegacao/dados alterados e navegacao mensal. Sem snapshots novos/atualizados. Nao foram executados testes/checks, sincronizacao Capacitor, compilacao APK, commit ou push.

DF3 nova linha de base: pre/pos X/Y/Z, capacidade/contexto/crescimento liquido, modelo/effort efetivamente confirmados, consumo5h/semanal em p.p., logs em bytes e retrabalho quantitativo indisponiveis. INPUT estimado~6000 tokens, OUTPUT visivel incluindo comandos~4000, proporcao~0,67; aproximacao manual textual de ordem de grandeza, nao tokenizer/faturamento; logs separados nao somados. Um objetivo implementado, zero homologados. Sem agentes ou diagnostico amplo. Evidencias anteriores preservadas; incluir test-evidence nos backups. Capturas exportadas pelo operador, se necessarias, em Downloads.

### Comandos preparados - execucao exclusiva do operador

Nenhum comando abaixo executado. Check apos JS obrigatorio antes de avancar/homologar, adiado pela restricao explicita. Cada tentativa usa diretorio novo e preserva inconclusivos. Somente360x800 e390x844.

```powershell
$evidencia = Join-Path (Get-Location) ('test-evidence/cal-01-1-' + [guid]::NewGuid().ToString())
New-Item -ItemType Directory -Path $evidencia -ErrorAction Stop | Out-Null
npm.cmd run check *> (Join-Path $evidencia 'check.log')
if ($LASTEXITCODE -ne 0) { throw 'Check reprovado: preservar log e interromper.' }
$env:PLAYWRIGHT_JSON_OUTPUT_FILE = Join-Path $evidencia 'resultado.json'
try {
    npx.cmd playwright test tests/e2e/calendario-flutuante.spec.cjs --project=Mobile-360 --project=Mobile-390 --output=(Join-Path $evidencia 'artefatos') --reporter=list,json
    if ($LASTEXITCODE -ne 0) { throw 'Preservar evidencias reprovadas/inconclusivas.' }
} finally { Remove-Item Env:PLAYWRIGHT_JSON_OUTPUT_FILE -ErrorAction SilentlyContinue }
```

Confirmar Android: abertura sem (+), selecao por toque/teclado, datas de qualquer periodo, primeiro/ultimo dia e colunas, resize, navegacao mensal/anual removendo botao, numero/indicadores intactos, toque adequado/foco e nenhum cadastro acionado. Nao avancar sem autorizacao/homologacao.

## CKP-369 / CAL-01.2 - Data vazia, vao8px e circulo - 18/12/2026

Preservada a implementacao local CAL-01.1. Alteracoes dirigidas somente a atualizarBotaoFlutuante em calendario/painel.js, .check-calendario-adicionar/pseudoelementos em mobile.css e dois testes associados. Botao continua exclusivamente visual, sem cadastro ou alteracao dos dados. Escopo mobile360x800/390x844, nenhuma execucao desktop.

Condicao de exibicao: atualizar central fornece todosRegistros e erroDeLeitura ja existentes; buscarRegistrosDaData(dataSelecionada,registros) identifica qualquer tarefa salva, nao apenas pendencias. Fonte real de dados, sem depender de classes/indicadores, cache ou estado paralelo. Datas passadas/atuais/futuras tem mesmo criterio. Se possuir registro, remover botao; ao remover ultima tarefa, atualizacao central permite exibi-lo novamente se a mesma data seguir selecionada. ResizeObserver existente e reutilizado com callback sem argumentos para nao confundir entries com registros; reposicionamento reconsulta carregarRegistros somente quando nao recebe lista da central. Falha de leitura nao e interpretada como data vazia: omite botao.

Geometria: top=offsetTop-diametro-8, diametro=80% offsetWidth, centro horizontal intacto. Circulo ja possuia box-sizing:border-box/padding0/border-radius50%; agora min-width/min-height0, max-width/max-heightnone, flex-shrink0 e aspect-ratio1 explicitam independência de limites genericos. Nenhuma outra caixa/botao alterado. Pseudoarea44px mantida mas explicitamente transparente, border0, padding/margin0, box-sizing:border-box, raio50%, sombra none; ::after sem conteudo. Assim o alvo ampliado nao pinta prolongamento lateral. Tokens verdes existentes intactos. A deformidade observada nao foi reproduzida pelo agente; refinamento estatico garante as propriedades indicadas, homologacao visual pendente.

Testes adaptados: tests/calendario-painel.test.cjs exige top80px no mock com offsetTop120/diametro32, e cobre datas vazias/ocupadas passada/atual/futura, tarefa concluida, remocao/reexibicao por evento central, selecao preservada e erro de leitura. tests/e2e/calendario-flutuante.spec.cjs exige vao8px, circulo/centro nas tolerancias anteriores, pseudoarea>=44px sem pintura, registro financeiro pago nas tres datas removendo botao mesmo com nova selecao explicita, e remocao da fixture devolvendo exibicao. Dados originais comparados ao final; sem snapshot novo ou atualizado.

Nenhum teste/check, sincronizacao, compilacao, commit ou push executado. Check apos JS adiado pela restricao expressa; operador deve executar antes de homologar/avancar. Reutilizar roteiro PowerShell CAL-01.1 com NOVO diretorio UUID em test-evidence e --output exclusivo, mesmos arquivos/projetos mobile. Evidencias anteriores preservadas; backups incluem test-evidence. Sem nova aprovacao. Confirmar visualmente primeira linha/extremos, vao8px, contorno circular e alcance de toque no Android.

DF3 nova linha de base: pre/pos X/Y/Z, capacidade/contexto/crescimento, modelo/effort efetivamente confirmados, consumo5h/semanal em p.p., logs em bytes e retrabalho quantitativo indisponiveis. Operador informou GPT-6.1 Baixo; sem presumir troca automatica. INPUT estimado~3500 tokens, OUTPUT visivel incluindo comandos~2500, proporcao~0,71; aproximacao manual textual de ordem de grandeza, nao tokenizer/faturamento; logs separados nao somados. Um objetivo de refinamento implementado, zero novos homologados. Sem agentes ou diagnostico amplo.

## CKP-369 / CAL-01.3 - Indicadores simultaneos - 18/12/2026

Base publicada informada bde24c7, branch feat/android-apk e HEAD conferidos. Base local CAL-01.1/CAL-01.2 preservada; check406/406 aprovado informado pelo operador, nao reexecutado nesta tarefa. Configuracao solicitada GPT-6.1 Baixo, configuracao efetiva nao verificavel; nenhuma troca automatica presumida.

Causa localizada: mobile.css usava um unico ::after verde e sobrescrevia sua cor em .tem-pendencia, impossibilitando coexistencia. calendario/painel.js agora agrega independentemente pendencias pela MESMA registroPendente e abertas nao vencidas por negacao dessa funcao, considerando os flags existentes pago/concluida/concluido e tipo dos cinco modulos. registroAberto nao define prazos ou horarios novos; apenas separa situacao aberta dos registros financeiros/atividades. Datas de referencia continuam em dataDoRegistro. Nenhuma regra temporal existente foi modificada.

Classes de renderizacao: tem-plano permanece significando qualquer registro salvo, tem-pendencia permanece vencido e tem-indicador-verde indica abertas nao vencidas. Com ambas classes, duas cores; apenas vencidas, somente vermelho; apenas abertas nao vencidas, somente verde. Quando nao ha nenhuma tarefa aberta, mantida a sinalizacao historica de registros salvos (verde inclusive concluidos/receitas/disciplinas), conforme preservacao solicitada; concluido nao gera vermelho nem verde adicional quando existe aberta vencida. Data vazia sem pontos. Falha de leitura limpa tambem classe verde, sem estado ou armazenamento paralelo. aria-label conserva totais/pendencias existentes e acrescenta quantidade aberta nao vencida, identificando coexistencia acessivelmente.

CSS exclusivamente indicadores mobile<=652px: vermelho ::before, verde ::after, diametro5px e cores originais #f06b6b/#41ed86. Base de ambos centralizada em50%, bottom3px; coexistencia desloca centros +/-4,5px, resultando gap4px e vermelho a esquerda. Novos seletores incluem .calendario-dias para vencer as regras anteriores de ponto unico sem !important, deixando apresentacao anterior fora do escopo mobile intacta. Nenhum numero, borda, celula, grade, cabecalho ou outros botoes alterados. No maximo dois pseudoelementos, independentemente da quantidade de tarefas.

Atualizacao central recalcula classes/aria nos mesmos nos; sem remontar grade, novas assinaturas, timers ou armazenamento. Botao flutuante continua consultando registros reais totais, nao classes ou apenas abertos; qualquer registro salvo inclusive concluido impede (+). CAL-01.1/01.2, vao8px,80%, toque e comportamento sem cadastro intactos.

Testes preparados, nao executados: tests/calendario-painel.test.cjs cobre vazio/verde/vermelho/ambos, multiplas tarefas no mesmo estado sem novos nos, concluido preservado, aria duplo, compatibilidade com (+) e transicoes temporais verde->ambos->vermelho mantendo no da celula. Suite anterior dos cinco modulos permanece. tests/e2e/calendario-flutuante.spec.cjs acrescenta fixtures reais, cores/diâmetro/gap/ordem/centralizacao dos pseudoelementos, estados concluido/vazio e (+), e virada controlada via CheckClock sem remontagem. Nenhum snapshot alterado.

Nenhum teste/check, sincronizacao, compilacao, commit ou push executado. Check apos JS pendente do operador pela restricao explicita. Reutilizar roteiro CAL-01.1 com diretorio NOVO UUID em test-evidence e --output exclusivo, projetos Mobile-360/Mobile-390; evidencias/inconclusivos anteriores preservados e incluidos nos backups. Homologacao Android pendente. Nao inferir aprovacao do novo escopo pelo406/406 historico.

DF3 nova linha de base: X/Y/Z pre/pos, capacidade/contexto/crescimento liquido, modelo/effort efetivamente confirmados, consumo5h/semanal em p.p., logs em bytes e retrabalho quantitativo indisponiveis. INPUT estimado~4500 tokens, OUTPUT visivel incluindo comandos~3300, proporcao~0,73; aproximacao manual textual de ordem de grandeza, nao tokenizer/faturamento; logs separados nao somados. Um objetivo implementado, zero novos homologados. Sem agentes ou diagnostico amplo.

## CKP-369 / CAL-01.4 - Acao circular no painel da data - 18/12/2026

Branch feat/android-apk, checkpoint publicado bde24c7 e base local CAL-01.1/01.2/01.3 preservados. Check408/408 da base informado pelo operador, nao executado pelo agente; nao equivale a homologacao desta mudanca. Operador informa GPT-6.1 Baixo, configuracao efetiva indisponivel, sem troca automatica presumida.

calendario/painel.js: mostrarSelecao agora renderiza, no mobile, o button .check-calendario-adicionar como PRIMEIRO filho de .check-calendario-status, antes do strong da data e da mensagem Nenhum plano cadastrado. CriarAcaoPlano centraliza o handler ORIGINAL de +Criar Plano: app.criarPlanoNaData(chave), com fallback abrirModulo(financeiro,chave,true) preservado. No mobile substitui integralmente o textual; fora do mobile o textual anterior e mantido pelo mesmo helper. Reutiliza seletor existente de cinco modulos, Continuar, data e encaminhamento, sem fluxo de cadastro paralelo. Acoes existentes de datas preenchidas permanecem intactas.

Condicao mantida na renderizacao central existente: dataSelecionada explicita de qualquer periodo, buscarRegistrosDaData sobre todosRegistros reais, zero registros salvos inclusive concluidos e nenhuma falha de leitura. Painel e limpo antes de cada render, portanto no maximo um botao circular; criarPlanoNaData substitui o painel pelo seletor, sem conservar botao duplicado. Nenhuma data/armazenamento/assinatura/timer adicional.

Infraestrutura obsoleta excluida: var botaoFlutuante, atualizarBotaoFlutuante e sua chamada central, todos calculos offsetWidth/Left/Top, diametro proporcional e vao8px relativo a celula, ResizeObserver exclusivo, position:absolute/translateX/z-index do botao e overflow/position/z-index acrescentados exclusivamente no calendario/grade pela CAL-01.1. Classes/atualizacao temporal e pseudoelementos da CAL-01.3 NAO alterados.

mobile.css: botao em fluxo normal (position:relative somente para ancorar pseudoarea),32x32px em border-box com limites iguais e raio50%, tokens verdes/simbolo/foco intactos. Margin6px auto3px centraliza e reserva pseudoarea44px no topo;3px de margem inferior somados ao gap5px PREEXISTENTE do painel produzem8px visuais antes da data. Pseudoarea transparente44px preservada sem pintura/deformacao. Nenhuma sobreposicao ou geometria de celula/grade/indicadores alterada; estilos do painel compartilhado nao duplicados.

Testes existentes adaptados, nao executados: tests/calendario-painel.test.cjs usa painel em vez de grade para contar (+), remove offsets/expectativas obsoletas, exige ordem botao/data/mensagem, verifica datas passada/atual/futura e cinco modulos/data enviada pelo mesmo handler. Mantidas condicoes de ocupacao/concluido/erro, teclado e mudanca de mes/ano. Cobertura CAL-01.3 mantida integralmente, apenas local de consulta do (+) ajustado. tests/e2e/calendario-flutuante.spec.cjs exige32px, centralizacao no painel, vao8px, fluxo nao absoluto, toque44px sem pintura e ausencia de duplicacao; cinco casos novos escolhem cada modulo e confirmam data no formulario existente. Demais verificacoes de registros/indicadores/dados preservadas; sem snapshots alterados.

Nenhum teste/check, sincronizacao, compilacao, commit ou push executado. Check JS pendente do operador por restricao expressa antes de homologar/avancar. Reutilizar roteiro CAL-01.1 com NOVO diretorio UUID test-evidence e --output exclusivo para Mobile-360/Mobile-390; evidencia anterior e inconclusivos preservados e incluidos nos backups. Homologar Android: ordem/encaixe dentro do painel, toque, cinco opcoes e data passada/atual/futura, ocupados/concluidos/erro e indicadores duplos.

DF3 nova linha de base: pre/pos X/Y/Z, capacidade/contexto/crescimento, modelo/effort efetivamente confirmados, consumo5h/semanal em p.p., logs em bytes e retrabalho quantitativo indisponiveis. INPUT estimado~6000 tokens, OUTPUT visivel incluindo comandos~4200, proporcao~0,70; aproximacao manual textual de ordem de grandeza, nao tokenizer/faturamento; logs separados nao somados. Um objetivo integrado, zero novos homologados. Um comando teve erro de parsing antes de executar, corrigido sem afetar evidencias. Sem agentes ou diagnostico amplo.

## CKP-369 / CAL-01.5 - Exibicao universal da acao circular - 18/12/2026

Decisao expressa do proprietario substitui a restricao de ausencia de registros da CAL-01.2. Producao: UMA condicao de mostrarSelecao em calendario/painel.js alterada de mobile && !erroDeLeitura && !registros.length para mobile && !erroDeLeitura. Com selecao explicita valida, o circular aparece independentemente de quantidade, modulo ou estado dos registros, em datas passadas/atuais/futuras. Erro de leitura continua impedindo exibicao, sem considerar erro como data vazia. Inicializacao sem selecao e navegacao mantendo regras anteriores. Limpeza do painel antes do render garante um so botao.

CSS NAO alterado nesta atividade: centro superior, fluxo normal,32px, alvo44px, vao8px e tokens verdes CAL-01.4 intactos. criarAcaoPlano, cinco opcoes/Continuar e encaminhamento da data reutilizados sem mudanca. Informacoes/acoes de datas preenchidas, classificacao temporal, agregacao/pseudoelementos CAL-01.3, armazenamento e assinaturas intactos. Nenhuma infraestrutura adicional ou restauracao do flutuante antigo.

Testes adaptados somente no requisito intencionalmente substituido: tests/calendario-painel.test.cjs exige um circular com registros inclusive concluidos nas tres datas e exercita novo cadastro em data ocupada, conservando erro/leitura e testes de indicadores. tests/e2e/calendario-flutuante.spec.cjs passa a exigir circular em todas as datas preenchidas do caso CAL-01.3, verifica seletor de cinco modulos ao clicar em data ocupada e usa registro pago preexistente nos cinco casos de encaminhamento. Ausencia do circular durante o seletor de modulos, na inicializacao e apos navegacao continua preservada; nao e confundida com a regra removida de data ocupada. Geometria/tolerancias/indicadores/dados/snapshots restantes intactos.

Nenhum teste/check, sincronizacao, compilacao, atualizacao de snapshots, commit ou push executado. Check JS pendente do operador pela restricao expressa. Evidencias e alteracoes locais CAL-01.1 a CAL-01.4 preservadas; execucao futura com pastas UUID exclusivas test-evidence, projetos Mobile-360/Mobile-390 e roteiro existente. Homologacao pendente; nenhuma aprovacao inferida.

DF3 nova linha de base: pre/pos X/Y/Z, capacidade/contexto/crescimento, modelo/effort efetivamente confirmados, consumo5h/semanal em p.p., logs em bytes e retrabalho quantitativo indisponiveis. Operador informa GPT-6.1 Baixo, sem troca automatica presumida. INPUT estimado~1800 tokens, OUTPUT visivel incluindo comandos~1400, proporcao~0,78; aproximacao manual textual, nao tokenizer/faturamento; logs separados nao somados. Um requisito substituido por decisao do proprietario, zero novos homologados. Sem agentes ou diagnostico amplo.

## CKP-369 / CAL-01.5.1 - Limpeza na navegacao anual - 18/12/2026

Check407/408 e falha unica informados pelo operador; nao reexecutados. Inspecao restrita ao teste teclado seleciona e mudanca de ano remove acao circular e caminhos mostrarSelecao/atualizar/iniciarSelecaoAno. A assercao de ausencia apos troca anual e VALIDA: politica original zera dataSelecionada. Causa concreta: encerrar(confirmar) zerava selecao e remontava grade, mas nao limpava avisoCalendario; atualizar nao chamava mostrarSelecao com selecao vazia, deixando no painel o botao integrado pela CAL-01.4. Nao e expectativa obsoleta da CAL-01.5.

Correcao de UMA linha em calendario/painel.js: limparElemento(avisoCalendario) imediatamente apos dataSelecionada="" na confirmacao de ano valido, antes de preencherCalendario. Remove informacao/acao associada a selecao invalidada; alinhado a limpeza mensal existente. Assercao e teste originais INTACTOS. Cancelamento de edicao anual, ano invalido, CSS, indicadores duplos, falhas de leitura e fluxo criarAcaoPlano/cadastro nao alterados. Condicao universal da CAL-01.5 continua valida somente com selecao explicita vigente.

Nenhum teste/check, sincronizacao, compilacao, snapshot, commit ou push executado. Check JS pendente do operador pela restricao expressa. Alteracoes locais e evidencias anteriores preservadas. Reexecutar pelo operador o teste afetado e check no escopo autorizado antes de homologar; nenhum resultado novo inferido.

DF3 nova linha de base: pre/pos X/Y/Z, capacidade/contexto/crescimento, modelo/effort efetivamente confirmados, consumo5h/semanal em p.p., logs em bytes e retrabalho quantitativo indisponiveis. Operador informa GPT-6.1 Baixo, sem presumir troca automatica. INPUT estimado~1400 tokens, OUTPUT visivel incluindo comandos~1000, proporcao~0,71; aproximacao manual textual, nao tokenizer/faturamento; logs separados nao somados. Uma causa corrigida estaticamente, zero novos homologados; retrabalho de limpeza do painel apos invalidacao anual. Sem agentes ou diagnostico amplo.

## CKP-369 / CAL-01.5.2 - Compatibilidade do resumo anual - 18/12/2026

Check407/408 e regressao no teste preexistente selecao de ano preserva resumo anterior informados pelo operador, nao reexecutados. Causa confirmada: limparElemento(avisoCalendario), acrescentado na CAL-01.5.1, removia resumo/acoes que a politica anual original mantinha apos zerar dataSelecionada. Corrigido exclusivamente esse ponto em calendario/painel.js: localizar .check-calendario-adicionar no aviso e remover somente esse filho quando presente. Sem helper, estado ou assinatura novos.

Assim selecao anual invalidada nao conserva circular indevido, mas texto/resumo e demais elementos anteriores permanecem. Proxima selecao explicita continua usando mostrarSelecao, limpeza/renderizacao normal e botao universal da CAL-01.5. Ambos os testes e suas assercoes originais INTACTOS. Nenhuma alteracao CSS, temporal, indicadores, cadastro ou navegacao mensal. CAL-01.5.1 historica preservada no registro, com sua limpeza integral agora substituida por remocao seletiva.

Nenhum teste/check, sincronizacao, compilacao, snapshot, commit ou push executado. Check JS pendente do operador pela restricao expressa. Evidencias e alteracoes anteriores preservadas; revalidar os dois testes afetados e check no escopo autorizado antes de homologar. Nenhuma aprovacao inferida.

DF3 nova linha de base: pre/pos X/Y/Z, capacidade/contexto/crescimento, modelo/effort efetivamente confirmados, consumo5h/semanal em p.p., logs em bytes e retrabalho quantitativo indisponiveis. Operador informa GPT-6.1 Baixo, sem troca automatica presumida. INPUT estimado~1200 tokens, OUTPUT visivel incluindo comandos~1000, proporcao~0,83; aproximacao manual textual, nao tokenizer/faturamento; logs separados nao somados. Uma regressao corrigida estaticamente, zero novos homologados; retrabalho: limpeza integral indevida introduzida na CAL-01.5.1. Sem agentes ou diagnostico amplo.

## CAL-02.1 - Menu radial do Calendario - 18/12/2026

Implementacao local, nao homologada. Adaptacao direta da base CSS/JS fornecida pelo proprietario, restrita a calendario/painel.js, mobile.css, testes relacionados e estes registros. Sem alteracoes na persistencia, arquitetura temporal, modulos, HTML ou controlador de Scroll Snap. O ramo nao mobile conserva o seletor anterior.

- criarAcaoPlano continua chamando criarPlanoNaData com a data selecionada. criarPlanoNaData reaproveita o circular, o select e o handler de Continuar: os cinco radios radiais sincronizam o valor do select e is-selected/aria-checked. O select original fica fora da apresentacao e da ordem de foco; Continuar permanece no fluxo normal, fora da area radial. Data, resumo e registros existentes nao sao limpos ao abrir.
- SVGs clonados diretamente de #navegacao-global .botao-menu, por nome do modulo; nenhum desenho substituto. Cinco cores fornecidas confirmadas em tema-dark.css (gradiente existente): #007C38, #14B961, #25D979, #39DC83, #8AF5B8. Superficie reutiliza --ci-surface (#0b120e), sem nova paleta externa.
- .check-radial-menu: largura 100%, maximo290px, altura44px recolhida/290px aberta; .check-radial-toggle preserva32px visuais e pseudoarea44px, com315graus. .check-radial-item:44x44px, giro45graus e SVG24px contragirado. Angulos -90+72*i, na ordem Financeiro/Estudo/Rotina/Compromisso/Lembrete. Formula fornecida max(0,min(110,(clientWidth-78)/2)); em290px o raio efetivo e106px, nao110px. Transicoes550ms e atraso45ms por item (ultimo conclui aproximadamente730ms); movimento reduzido sem transicoes. Nenhuma dimensao da grade ou dos indicadores CAL-01.3 alterada.
- Expansao libera temporariamente altura/overflow somente do painel da data; ao concluir o fechamento restaura o limite original. Sem reserva radial permanente. Listener resize somente enquanto aberto, removido no fechamento; geometria recalculada na abertura e resize. Sem timers, observers ou assinaturas globais permanentes adicionais.
- Reabertura reutiliza a mesma instancia; getAnimations filtra transicoes geometricas em andamento para impedir acionamentos concorrentes. Escape/Voltar fecham, radios recolhidos ficam disabled/tabIndex=-1/aria-hidden; setas/Home/End sincronizam selecao e foco. Antes de abrir formulario, foco retorna ao circular para preservar o retorno do dialogo. Integracao temporaria em CheckApp.retornoInterface conserva o menu lateral e a prioridade ja existente de formularios/dialogos no Android, sem editar android-back.js.
- Limpeza da instancia restaura contrato Voltar e remove resize, controles e confirmacao nas invalidacoes. Navegacao anual remove somente infraestrutura radial/circular, conservando resumo conforme CAL-01.5.2; nova selecao volta a oferecer a acao. Navegacao mensal e erro de leitura limpam o menu; datas ocupadas/vazias continuam elegiveis. Agregacao e indicadores duplos intactos.

Testes preparados, NAO executados: tests/calendario-painel.test.cjs adapta somente a apresentacao substituida e acrescenta SVGs, geometria, selecao exclusiva, teclado, bloqueio de repeticao, foco, Voltar, cleanup anual/mensal/erro e assinaturas. Inclui transitioncancel: se a navegacao ocultar o Calendario antes do fim da animacao, a finalizacao nativa restaura o limite original do painel tambem no cancelamento da transicao. Mock DOM ampliado apenas com operacoes nativas necessarias. tests/e2e/calendario-flutuante.spec.cjs preserva verificacoes anteriores de dados/grade/indicadores, substitui interacao com combobox pela selecao radial e cobre cinco cadastros/data, geometria, SVGs identicos, ausencia de sobreposicao/overflow, foco, movimento reduzido e larguras350/375/400 nos projetos Mobile-360 e Mobile-390. Nao alteradas tolerancias, snapshots ou evidencias anteriores. Sem resultados novos ou homologacao inferidos; Android real pendente, inclusive Voltar/animacao/foco.

Comandos SUGERIDOS, exclusivamente para o operador, a partir da raiz (servidor local conforme procedimento vigente):

```powershell
node --test tests/calendario-painel.test.cjs
npm.cmd run check
$cal02Evidence = Join-Path 'test-evidence' ('CAL-02.1-' + [guid]::NewGuid().ToString('N'))
New-Item -ItemType Directory -Path $cal02Evidence | Out-Null
$env:PLAYWRIGHT_JSON_OUTPUT_FILE = Join-Path $cal02Evidence 'report.json'
npx.cmd playwright test tests/e2e/calendario-flutuante.spec.cjs --project=Mobile-360 --project=Mobile-390 --output="$cal02Evidence/artifacts" --reporter=list,json
Remove-Item Env:PLAYWRIGHT_JSON_OUTPUT_FILE
```

Nenhum teste/check, Git, snapshot, sincronizacao ou compilacao executado nesta implementacao. A restricao expressa do proprietario prevalece sobre a execucao automatica de check apos JS. Historico e evidencias preservados.

DF3: nova linha de base CAL-02.1. PRE X/Y/Z=48/37/indisponivel informado pelo operador; POS, deltas, consumo observado5h/semanal, capacidade/contexto exato/crescimento e logs em bytes indisponiveis. SOL GPT-6.1 Baixo solicitado; modelo/effort efetivos nao confirmados, sem presumir troca automatica. INPUT estimado~30000tokens, OUTPUT visivel incluindo comandos estimado~16000tokens, razao~0,53: aproximacao manual de volume textual da conversa/implementacao, nao tokenizer/faturamento; logs nao somados. Um objetivo implementado estaticamente, zero homologados; retrabalho quantitativo indisponivel. Sem agentes paralelos. Estimativas nao equivalem a ocupacao de contexto ou consumo de cota.

## CAL-02.2 - Refinamento visual radial - 18/12/2026

Escopo localizado exclusivamente mobile, preservando a CAL-02.1 aprovada pelo proprietario. Alterados [calendario/painel.js](../calendario/painel.js), [mobile.css](../mobile.css), [unitarios](../tests/calendario-painel.test.cjs), [E2E](../tests/e2e/calendario-flutuante.spec.cjs) e os quatro registros vigentes. Nenhuma alteracao de cadastro, navegacao, persistencia, grade, indicadores, selecao ou Voltar Android.

Causas identificadas por leitura dirigida:
- Compromisso: o SVG original da navegacao possui SVG aninhado (viewBox0 0 8 22, x15.2727/y11, largura5.4545/altura15), contendo rect/circle da exclamacao. A clonagem profunda ja preservava todos esses elementos. O seletor descendente .check-radial-item svg da CAL-02.1 aplicava largura/altura24px e contrarrotacao-45graus TAMBEM ao SVG interno, deformando/deslocando os detalhes e podendo recorta-los no viewport externo. Corrigido para .check-radial-item > svg: apenas a raiz recebe dimensoes24px/contrarrotacao. ViewBoxes, paths, elementos, atributos e dimensoes internos originais intactos; nenhum icone substituto.
- Cor: .botao-icone define verde proprio no tema, sobrepondo a heranca simples da cor do botao; o estado selecionado radial anterior ainda definia cor de superficie escura. Agora svg herda a cor do radio com seletor localizado e o estado selecionado/ativo usa #ffffff, mantendo exatamente o fundo/sombras verdes. Ao desmarcar, herda novamente --radial-color. Os strokes ja usam currentColor; a exclamacao preenchida ja usa fill:currentColor pela classe original .rotina-status-svg. Nao foi necessario modificar atributos dos SVGs: fill=none dos desenhos vazados permanece intacto, sem preenchimento branco indiscriminado.
- Centro: o simbolo anterior era texto + em fonte Segoe UI/Arial26px, centralizado pela caixa tipografica e rotacionado com o botao, nao por geometria vetorial simetrica. Substituido SOMENTE o conteudo do acionador radial pelo SVG simetrico fornecido (viewBox24,16x16, dois tracos centrados em12/12), criado uma vez por instancia; grid/place-items:center elimina dependencia da linha de base. Botao32px, toque44px, acabamento, posicao e rotacao315graus permanecem. O desvio fisico exato na fonte do Android nao foi medido nesta etapa; verificacao visual final cabe ao proprietario.

Implementacao: criarPlanoNaData cria cinco spans .check-radial-ray uma unica vez por instancia. posicionarOpcoesRadiais reutiliza o raio existente e atualiza todos os comprimentos com max(0,raio-48). Angulos -90+72*i, cor e atraso45ms de cada modulo; top22px/50%, duracao550ms e transform/opacity seguem a base autorizada, sem novos timers, listeners ou estados funcionais. Raios z-index0/pointer-events:none/aria-hidden; radios z-index1 e acionador2. Movimento reduzido tambem desativa transicoes dos raios. Abertura/fechamento reutilizam a classe is-open e os mecanismos existentes. Dimensoes/posicoes dos losangos, paleta e intensidade do neon dos botoes inalteradas.

Testes preparados, NAO executados: unitarios verificam quantidade unica de raios, angulos, cores, comprimentos apos recalculo responsivo e reabertura, e SVG simetrico unico. E2E mantem igualdade estrutural integral com SVGs originais (locator da raiz corrigido para nao contar o SVG aninhado de Compromisso como segundo icone), geometria e contratos CAL-01/CAL-02.1. Acrescenta selecao branca/desmarcacao verde, preenchimentos vazados intactos, exclamacao interna presente/sem segunda rotacao/nao recortada, centro do simbolo aberto e fechado, cinco raios sincronizados sem foco/toque/duplicacao e reduced-motion. Sem tolerancias preexistentes flexibilizadas nem snapshots atualizados. Projetos autorizados Mobile-360/Mobile-390; executar manualmente os comandos da CAL-02.1 com novo diretorio exclusivo de evidencia CAL-02.2 (GUID), nunca reutilizar evidencias existentes.

Nenhum teste/check, sincronizacao, compilacao, snapshot, commit ou push executado. Restricao expressa do proprietario prevalece sobre check automatico apos JS. Alteracoes anteriores e evidencias preservadas. Homologacao visual Android pendente; nao inferir novos resultados do status aprovado anterior.

DF3 nova linha de base CAL-02.2: PRE/POS X/Y/Z, capacidade/contexto exato/crescimento liquido, modelo/effort efetivos, consumo observado5h/semanal e logs em bytes indisponiveis. SOL6.1 Baixo e a preferencia operacional, sem troca de modelo presumida. PRE48/37 pertence a CAL-02.1, nao reutilizado como medicao atual. INPUT~10000/OUTPUT visivel~9000tokens (razao~0,90), estimativa manual aproximada do pedido, trechos e saidas/comandos desta etapa, sem contabilizar replay interno; nao e tokenizer/faturamento, logs nao somados. Quatro ajustes implementados estaticamente, zero novas homologacoes; retrabalho quantitativo indisponivel. Sem agentes, testes ou diagnostico amplo.

## CAL-02.3 - Menu radial flutuante com ofuscamento - 18/12/2026

Implementacao local exclusivamente mobile em [calendario/painel.js](../calendario/painel.js) e [mobile.css](../mobile.css), com adaptacoes nos [unitarios](../tests/calendario-painel.test.cjs) e [E2E](../tests/e2e/calendario-flutuante.spec.cjs). Consultados pontualmente JAM-001 em mobile.js, niveis1000/1001/1002 da cascata em mobile.css e ordem de fechamento de android-back.js. Cascata e controlador Android nao alterados.

- O antigo painel expansivel nao e mais expandido: removida a liberacao de max-height/overflow e a animacao de altura. Reserva local .check-radial-reserva ocupa os mesmos41px do acionador original (6+32+3), mantendo gap8px ate a data. O mesmo botao funcional migra temporariamente para o radial e retorna a reserva apos fechar, sem clones de controles nem IDs duplicados.
- .check-radial-overlay e filha direta de document.body, fixed/inset0/isolation:isolate, fora dos ancestrais que recortavam ou criavam contextos locais. Usa z-index1002, nivel de destaque ja existente do Menu, nao um valor novo arbitrariamente alto. Fundo .check-radial-backdrop rgba(0,0,0,.58)/blur3px, transicao350ms. Floating/menu com area constante de ate290px; nenhum elemento flutuante participa da altura do painel original.
- Reutilizados posicionarOpcoesRadiais, radios/select, SVGs clonados completos, tracos, cores e refinamentos CAL-02.2. posicao calculada a partir da reserva, mantendo o centro original sempre que cabe. visualViewport (largura/altura/offsets), safe-area CSS, margem minima8px, altura real de Continuar e intervalo8px limitam area/centro/raio. Raio nominal/calculo anterior preservado na area290px (efetivo106px); em area menor o limite seguro alimenta a mesma geometria dos icones/linhas. Continuar fica abaixo da area radial, dentro da camada, sem tocar o fluxo do resumo.
- Animacoes somente transform/opacity (e estados visuais preexistentes), centro fixo50%, sem transicao de altura ou deslocamento de conteudo. Duracao550ms/atrasos45ms, linhas e simbolo315graus preservados. Reabertura reutiliza a instancia. prefers-reduced-motion desativa tambem o ofuscamento animado.
- Fundo bloqueado por inert nos demais filhos do body, preservando/restaurando o valor anterior de cada um. Camada intercepta toque/roda; touch-action:none impede arraste da pagina a partir dos controles/fundo. Tab fica contido nos controles ativos, PageUp/PageDown nao rolam a pagina. Sem alterar overflow global ou a cascata original. Os listeners de resize/visualViewport.resize/scroll existem apenas durante a abertura e sao removidos ao fechar.
- Fechamento pelo acionador, toque externo, Escape ou contrato temporario CheckApp.retornoInterface. Primeiro Voltar fecha somente o radial; formularios/dialogos conservam a prioridade implementada em android-back.js. Ao fechar, anima ao centro, desabilita opcoes, aguarda transicoes nativas, oculta camada e restaura inert/foco/scroll principal e scrollTop do resumo. Promises finished/transitionend/transitioncancel com versao protegem finalizacao duplicada/obsoleta, sem timers. Continuar usa a mesma chamada abrirModulo/data somente apos concluir o fechamento e liberar o fundo, uma unica vez. Invalidacao de selecao/erro descarta imediatamente a camada e qualquer encaminhamento pendente, evitando elementos orfaos.
- Contratos preservados: selecao explicita ocupada/vazia, leitura segura, data/resumo/registros, selecao branca e desmarcacao verde, SVG interno de Compromisso, simbolo simetrico, indicadores duplos CAL-01.3 e resumo anual CAL-01.5.2; sem mudancas na persistencia, arquitetura temporal ou Scroll Snap.

Testes preparados, NAO executados: atualizacao de locators para camada fora do Calendario; expectativas de expansao substituidas por igualdade estrita da geometria original, sem aumentar tolerancias. Cobertura anterior de icones/cores/dados/cadastro mantida. Unitarios acrescentam inert anterior, reserva, toque externo, foco/scroll, reuso e cleanup. E2E para Mobile-360/Mobile-390 acrescenta invariancia de painel/grade/calendario/altura do documento, ofuscamento, bloqueio de fundo, toques nativos repetidos, arraste nativo via CDP sem rolagem de fundo, foco, limites de viewport, Voltar e reuso. Contratos anuais/mensais, cinco cadastros/data, linhas e movimento reduzido continuam cobertos. Sem evidencias ou snapshots anteriores alterados.

Comandos somente para o operador: node --test tests/calendario-painel.test.cjs; npm.cmd run check; Playwright apenas tests/e2e/calendario-flutuante.spec.cjs nos projetos Mobile-360/Mobile-390. Reutilizar a receita de evidencia exclusiva por GUID documentada na CAL-02.1, com identificador CAL-02.3, sempre --output explicito e report.json em test-evidence/; nunca reutilizar diretorio antigo. Nenhum desses comandos foi executado pelo agente. Sem check, snapshots, sincronizacao, compilacao, commit ou push. Android real (Voltar, foco, safe-area e blur) pendente de homologacao. Viewports extremamente reduzidos por teclado/zoom dependem de verificacao funcional; alvos autorizados360x800/390x844.

DF3 nova linha de base CAL-02.3: PRE X/Y/Z=66/40/indisponivel informado pelo operador. POS pendente do operador. Sem percentuais, tokens, modelo/effort efetivo, capacidade/contexto, consumo ou logs inventados; campos nao medidos vazios. SOL6.1 Baixo e a solicitacao operacional, nao confirmacao de troca. Nenhum teste ou novo resultado homologado inferido. Decisao permanente do operador nesta etapa: ausencia de metricas NAO bloqueia futuras implementacoes autorizadas; registrar dados pendentes e completar quando fornecidos. Evidencias e alteracoes anteriores preservadas.

## CAL-03.0 — Checkpoint e inventário — 18/12/2026

Registrado em CHECKPOINT o resultado CAL-02.3 confirmado pelo operador: check412/412, falhas/cancelamentos/skipped/TODO zero, duração11,73segundos. E2E e homologação Android seguem pendentes; CPD-06 aberto. Nenhuma execução pelo agente.

[Inventário técnico completo e único](CAL-03.0_INVENTARIO_BOTOES_CALENDARIO.md) produzido por leitura dirigida de calendario/painel.js: todos os12 botões possíveis, condições, criadores/handlers, módulos, destinos, referências e quantidades por estado. Até cinco consultas deduplicadas por módulo; abertura radial bloqueia consultas do painel, sem duplicar o acionador. Contrato anual mantém resumo/consultas anteriores após invalidar seleção, retirando somente cadastro/radial. Controles não button e alternativa textual fora do mobile explicitamente separados. Nenhuma proposta de redesign nem alteração em produção/CSS/testes.

DF3 CAL-03.0: nova linha de base documental, métricas PRE/POS, consumo, tokens, capacidade/contexto e modelo/effort efetivos não fornecidos; campos indisponíveis não estimados e não bloqueiam trabalho. PRE66/40 pertence a CAL-02.3, não à etapa atual. Check do operador é evidência informada, sem caminho de relatório fornecido; não inventar artefatos de execução. Sem check/E2E/sincronização/compilação/commit/push; evidências e alterações anteriores preservadas.

## CAL-03.1 — Remoção integral das consultas — 18/12/2026

Leitura dirigida do inventário CAL-03.0 e dos consumidores em calendario/painel.js. Excluído exclusivamente o bloco `modulosPendentes = Array.from(new Set(...))`, sua iteração e os `criarBotao("Ver pendências de " + nomesModulos[modulo], "check-calendario-acao", callback)` com chamada `abrirModulo(modulo, chave, false)`. Textos e callbacks exclusivos deixam de ser gerados; não são ocultados. Nenhuma outra referência funcional de produção a esses nomes foi identificada na busca dirigida. A edição não acrescenta guardas, novos estados, dependências ou alterações de dados.

Helpers criarBotao e abrirModulo preservados: criarAcaoPlano usa o primeiro e mantém abertura do Financeiro em fallback por meio do segundo. O próprio cadastro radial/Continuar usa app.criarBotao/app.abrirModulo sem alterações. Estilos .check-calendario-acao compartilhados com Continuar e ação textual legada preservados; .check-calendario-pendente ainda representa textos/estados informativos. Não identificado CSS exclusivo a remover. Menu radial, animações/linhas/SVGs/foco/rolagem/Android/ofuscamento/data não editados. RegistroPendente, resumo textual e indicadores permanecem intactos.

Contrato de teste anterior “abrir pendências: opções, um botão por módulo, fallback e falha de armazenamento” substitui somente a exigência obsoleta de consultas por ausência de seus textos/botões, mantendo10 registros/resumo10 pendências e nenhuma navegação automática. As mesmas verificações de fallback/ativação de Meus Planos, cinco tentativas de persistência e avisos de armazenamento são exercidas pelo cadastro mobile remanescente; tentativa adicional Financeiro preservada. Um novo teste mobile agrega os cenários de ausência: módulos individualmente, cinco simultâneos, relógio central, ano e abertura/fechamento radial, com resumo/indicadores e Continuar preservados. Nenhum teste radial preexistente excluído ou enfraquecido. Sem alterações E2E, CSS ou outros arquivos de produção.

Quantidade preparada:35 testes anteriores registrados em tests/calendario-painel.test.cjs, um adaptado sem diminuir contagem, um novo =36 esperados. O check agregado seria413 caso a base412 informada permaneça a mesma; não afirmar aprovação sem execução. Nenhum teste/check/E2E/sincronização/compilação/snapshot/commit/push executado. Evidências/histórico preservados, CPD-06 permanece aberto e homologação Android pendente. [Inventário com adendo atual](CAL-03.0_INVENTARIO_BOTOES_CALENDARIO.md#adendo-vigente--cal-031--18122026): máximo7 botões, sem consultas.

DF3 CAL-03.1: nova linha de base; PRE/POS, tokens, capacidade/contexto, consumo e modelo/effort efetivos não informados. Campos desconhecidos pendentes/vazios, sem inventar medições nem bloquear execução. SOL6.1 Baixo solicitado, não confirmação de troca. Check412/412 pertence ao resultado anterior confirmado pelo operador, não a esta alteração. Zero resultados novos homologados inferidos.

## CAL-03.2 — Eliminação de Continuar no mobile — 18/12/2026

Alteração localizada em calendario/painel.js: retirado botão Continuar da apresentação mobile, o contêiner .check-radial-confirmacao, append/hidden/disabled/referências desse controle, membro confirmacao do controlador, alturaAcao e compensações de espaço8px/altura do botão no posicionamento. Em mobile.css removidos os dois seletores exclusivos da confirmação. Compartilhados preservados: criarBotao, abrirModulo, .check-calendario-acao, select como fonte de escolha, abrirCadastro/cadastroAoFechar e finalização existente. O ramo legado NÃO MOBILE de Continuar ainda possui consumidor nos contratos antigos; foi preservado, não é rastro exclusivo do botão mobile. Guarda impede cair nesse ramo no mobile sem acionador/data selecionada. Nenhuma investigação/teste desktop adicional.

Callback de cada ícone agora aplica identificador ao select, sincroniza seleção, guarda abrirCadastro e chama definirAberto(false,true). Mantidas guardas de transição/menu aberto contra duplicação. Reutilizado o mesmo encaminhamento após animação/restauração de fundo/foco/rolagem; sem novos timers/listeners/estados paralelos. Removido Financeiro pré-selecionado: seletor vazio em cada abertura. Setas/Home/End movem somente foco; Enter/Espaço nativos ativam o button. Estilo selecionado permanece branco/neon durante retração e é limpo na reabertura. Fundo/Escape/Voltar anulam callback pendente, inclusive se acionados durante o fechamento. SVGs, dimensões, cores, linhas, ofuscamento, geometria radial, data, resumo, indicadores e exclusão das consultas CAL-03.1 preservados; apenas compensações da confirmação saem do cálculo vertical.

Testes adaptados somente ao contrato substituído: cinco cadastros/data passam a tocar o ícone, navegação de teclado verifica foco sem selecionar/cadastrar, confirmação ausente no DOM, geometria sem reserva final. Mantidas verificações de igualdade de SVG, cores, centro, linhas, ausência de corte/reflow, foco, Voltar e preservação de dados. Ensaio E2E de cor selecionada captura o estado durante a retração e cancela por Escape antes de abrir formulário; os testes funcionais dos cinco módulos validam abertura real após fechar. Dois novos unitários com promises de transições controladas verificam os cinco módulos, sequência de liberação do fundo, duplicação e anulação de pendência; dois cenários E2E novos validam confirmação por Enter/Espaço, sem abertura nas setas. CAL-03.1 continua exigindo ausência das consultas e agora também de Continuar.

Contagem por leitura estática:38 chamadas test registradas no arquivo unitário (36 anteriores +2). Expectativa agregada415 somente se mantida a base412 confirmada e as três adições CAL-03.1/03.2; não é resultado. Dois novos casos E2E por projeto Mobile-360/Mobile-390, sem execução. Nenhum teste/check/E2E, snapshot, sincronização, compilação, commit ou push executado. Históricos e evidências preservados. [Inventário com adendo atual](CAL-03.0_INVENTARIO_BOTOES_CALENDARIO.md#adendo-vigente--cal-032--18122026), máximo6 botões. CPD-06 permanece aberto; homologação Android pendente.

DF3 CAL-03.2: nova linha de base; PRE/POS, tokens, consumo, capacidade/contexto e modelo/effort efetivos não fornecidos. Registrar campos desconhecidos vazios, sem inventar medições e sem bloquear implementação. SOL6.1 Baixo solicitado, sem presumir troca efetiva. Nenhum resultado novo homologado.

## CAL-03.2.1 — Sincronização determinística dos testes — 18/12/2026

Check informado pelo operador:413/415, duas falhas, duração11,23s; não reexecutado. Investigação restrita aos dois testes de promises controladas de tests/calendario-painel.test.cjs e à cadeia de fechamento já existente em calendario/painel.js.

Causa identificada por leitura da cadeia real: o finished controlado pelo teste não é a promise de conclusão do controlador. Produção encadeia finished.catch(...) de cada animação, Promise.all(...) e seu then(...), que verifica a versão e chama finalizarFechamento. Os testes usam promises do contexto Node e o controlador roda no contexto VM: a adoção/encadeamento das promises acrescenta jobs antes da finalização. Aguardar finished e somente dois Promise.resolve não estabelece que toda essa cadeia terminou. Isso explica ambas as observações informadas: navigation ainda vazio na asserção e preenchido depois no relatório (mesma referência mutável), camada ainda não ocultada no cancelamento.

A finalização de produção já segue a ordem correta: oculta camada, devolve acionador, restaura inert/contrato Voltar/foco/scroll, e só então consome cadastroAoFechar. Cancelamento limpa cadastroAoFechar e cria uma nova versão, descartando a anterior. Não foi identificada necessidade de mudar produção para corrigir essas duas falhas de espera.

Corrigidas somente as duas sequências no arquivo de testes: concluir(); await finished; await new Promise(resolve => setImmediate(resolve)). setImmediate espera o próximo turno do event loop, após drenagem da cadeia finita de microtasks pendentes; não usa atraso em milissegundos, tolerância ou contagem arbitrária de microtasks. Todas as assertions, módulos, dados, cenários e guardas preservados; nenhum helper/global/mock adicional. Produção, CSS, E2E, menu radial, animações e fluxo CAL-03.1/CAL-03.2 intactos; Continuar não reintroduzido.

Quantidade esperada permanece38 testes no arquivo e415 no agregado se mantida a base informada. Nenhum teste/check/E2E/sincronização/compilação/snapshot/commit/push executado; correção ainda depende de reexecução do operador, sem aprovação inferida. Evidências anteriores preservadas; CPD-06 aberto, E2E/Android pendentes.

DF3 CAL-03.2.1: resultado anterior e duração são dados do operador; PRE/POS, tokens, consumo, capacidade/contexto e modelo/effort efetivos não informados, campos pendentes sem bloqueio. SOL6.1 Baixo solicitado, sem presumir troca de modelo. Não inventar métricas ou resultado após a correção.


## CAL-03.3 ? Navega??o direta e foco mobile ? 18/12/2026

Base informada pelo operador: CAL-03.2.1 aprovada, check 415/415; CPD-06 aberto. Implementa??o local n?o publicada nem homologada. Cinco ?cones passam a chamar CheckApp.abrirModulo(modulo), sem op??es/data, exatamente como Ver detalhes dos cinco cart?es. O contrato compartilhado abrirPaginaMeusPlanos ativa a p?gina/atalho, aplica onlyReceipts=false e renderiza o manager; filtros e refer?ncia existentes seguem esse contrato, sem injetar a data selecionada nem abrir formul?rio. Callback pendente renomeado navegacaoAoFechar; fechamento, restaura??o, duplica??o e cancelamentos preservados. Cadastro legado n?o mobile permanece intacto, sem testes desktop.

Anel: diagn?stico est?tico aponta outline de foco do navegador ap?s toque; pseudoelemento de alvo tem fundo transparente, borda zero e sombra none; a sombra de identidade ? original e foi preservada. Acrescentada somente regra radial :focus:not(:focus-visible) com outline:none. Foco acess?vel :focus-visible de 2px, geometria, relevo, SVG e rota??o315? intactos. Causa visual ainda depende de confirma??o pelo operador, sem captura/execu??o nesta etapa.

Testes existentes adaptados: contrato sem op??es nos cinco m?dulos, navega??o ?nica ap?s fechar/liberar fundo, cancelamentos sem navega??o; sincroniza??o finished/setImmediate da CAL-03.2.1 intacta. E2E compara controles/filtros com Ver detalhes real, argumentos ?nicos e overlay oculto na chamada, nenhum modal, Enter/Espa?o; acrescentado um cen?rio toque versus teclado. Contagem agregada unit?ria esperada permanece415 (nenhum teste acrescentado); leitura atual identifica39 registros test, com la?o de tr?s m?dulos totalizando41 casos (corrige a contagem documental anterior38, sem adicionar testes nesta etapa). E2E:9 registros, la?os5/2 totalizam14 casos por projeto,28 em Mobile-360/Mobile-390 (+2 execu??es esperadas). Contagens est?ticas, n?o resultados.

Nenhum teste/check/E2E/snapshot/sincroniza??o Android/compila??o/commit/push executado por proibi??o expl?cita desta etapa, inclusive check ap?s altera??o JS; execu??o e homologa??o cabem ao operador antes de avan?ar. Evid?ncias anteriores preservadas, nenhuma nova gerada.

DF3 nova linha de base PR?0/43 informado (X/Y; Z indispon?vel), P?S indispon?vel. SOL GPT-6.1 Baixo solicitado; modelo/effort efetivos n?o confirmados nem alterados pelo agente. Capacidade/contexto, consumo5h/semanal, crescimento l?quido e logs em bytes indispon?veis. INPUT estimado?7000tokens, OUTPUT vis?vel estimado?5000tokens incluindo comandos, raz?o?0,71; aproxima??o manual de caracteres/4, n?o tokenizer/faturamento; logs n?o somados. Dois objetivos implementados pendentes, zero novos homologados; uma tentativa de edi??o por Python indispon?vel, retomada com Node sem altera??o parcial.

## CPD-06.1 — Correção localizada das regressões mobile — 18/12/2026

Branch confirmada: feat/android-apk. Base informada pelo operador: unitários/integrados415/415; E2E454/478,24 falhas (12 por viewport). Escopo exclusivo360×800/390×844; sem novas ressalvas. Evidências originais preservadas em test-evidence/cpd-06-8c25ab931272405c9d97cbe0cff1e06a. Leitura dirigida de error-context e traces dos grupos C1/C2, sem executar navegador, Playwright, check, testes, sync, build, snapshots, commit ou push.

### Causas e correções por grupo

| Grupo / falhas | Causa e classificação | Correção / arquivos | Situação |
| --- | --- | --- | --- |
| A /4 | Defeito real: primeiro inline recebeu dois espaços de indentação sem mudança funcional; hash da CSP deixou de autorizar o script. | Restaurado integralmente o primeiro inline de index.html conforme bde24c7e8c7c70248ebc8f1cf88d24d437066276. | Conteúdo/hash conferidos estaticamente; execução pendente. |
| B1 /2 | Incompatibilidade numérica:3.9999999999999982 em subtração CSS. | calendario-flutuante.spec.cjs: toBeCloseTo(4,8), apenas nessa subtração. | Preparado, não executado. |
| B2 /2 | Incompatibilidade geométrica: boundingBox inclui rotação315° do quadrado32px. | Mesmo E2E: offsetWidth/Height32; centro pelo rect; rotação315° explícita por matriz. | Preparado, CSS intacto. |
| B3 /10 | Incompatibilidade de ciclo: consulta por papel acessível depois de aria-hidden/disabled no fechamento. | Mesmo E2E: estados iniciais antes do toque; depois, única chamada sem opções/data, overlay oculto e fundo liberado na chamada, painel real visível, nenhum modal, equivalência de controles/filtros com Ver detalhes. | Preparado, navegação real preservada. |
| B4 /2 | Mesmo acesso tardio; ensaio visual tentava cancelar navegação em outro comando, sujeito a fechamento completo. | Mesmo E2E: estrutura SVG antes do toque; listener once registrado depois do handler real captura seleção/branco no próprio click; aguarda fechamento. | Preparado, contrato visual isolado somente no teste. |
| C1 /2 | Incompatibilidade de medição: trace mostra overlay/menu is-open, radios aria-hidden=false; radiogroup sem altura própria, filhos absolutos. Não demonstrado defeito de abertura. | Mesmo E2E: camada visível, grupo único e cinco radios individualmente visíveis; helper determinístico intacto. | Preparado, produção radial intacta. |
| C2 /2 | Defeito real390: trace registra rodapé inert com margin-top:73px; disponivel() do snap ignorava radial.360: toque nativo no backdrop registrado em4,4, mas camada permanece aberta; causa específica do não fechamento não conclusiva. | mobile.js: guarda existente inclui overlay não hidden, inclusive durante fechamento; teste mobile-snap existente cobre gesto bloqueado e retomada em ambos viewports; E2E acrescenta hit-testing antes do toque real. | Correção do snap preparada; não fechamento360 continua sem causa integralmente determinada. |

### Segurança e produção

Comparação exata dos scripts após normalizar CRLF/CR para LF como os testes: primeiro difere do homologado somente na linha inicial, de dois para quatro espaços; segundo idêntico. Restaurada somente aquela indentação, sem modificar lógica, outros trechos nem política. Cálculo local dos hashes (não execução de testes) após restauração confirma ambos os conteúdos idênticos ao commit homologado: sha256-JQ1Rdno1iCOW0iN2zLKi0yJx2MlQgdQao2JZ1r6C/80= e sha256-VBRfO8eProd6l2jrk8EHsbp0A29DFBDMj0Bjq7xlezg=. csp-meta.spec.cjs e csp.spec.cjs ficam intactos, assim como bloqueios de scripts não autorizados. Nenhum unsafe-inline/unsafe-eval adicionado a script-src, nenhum relaxamento de CSP ou aceitação de violações.

A única mudança funcional de produção é a guarda de disponibilidade do controlador mobile de scroll snap. O fluxo existente touchstart/concluirGesto/estabilizar já consulta essa guarda; o overlay permanece indisponível até hidden, sem novos listeners/timers e sem alteração do algoritmo de snap fora desse estado. A causalidade da margem73px é respaldada pelo trace e por prepararGeometria(), que escreve margin-top no rodapé; não foi atribuída a overflow transformado nem à CSP sem evidência. A perda do click360 não foi reproduzida pelo agente: o efeito desta guarda sobre esse sintoma precisa ser demonstrado pelo operador, sem considerar resolvida a falha por associação.

### Correções exclusivas de testes e critérios preservados

Mantidas contagens de testes: nenhum novo registro, exclusão, skip/fixme/retry ou alteração de timeout. Em tests/mobile-snap.test.cjs, um caso existente foi ampliado para gesto sobre radial sem deslocamento nativo, altura/margem/rolagem intactas, nenhuma chamada de snap e retomada após fechar em360/390. O ensaio visual CAL-02.2 substitui somente CheckApp.abrirModulo dentro daquele teste por coletor de argumentos, para não sair da página após o fechamento; exige chamadas exatas acumuladas. Os cinco testes CAL-03.3 continuam usando a implementação real e comparando Ver detalhes. A captura visual once ocorre no mesmo evento, após o handler que aplica is-selected, antes de finalizar a animação; não se consulta novamente o radio depois de oculto. O dimensionamento intrínseco foi corrigido também no helper conferirCentro do mesmo cenário, mantendo comparação dos centros transformados. SVG aninhado, preenchimento branco, cores, cinco raios, delays, geometria, animações, área de toque e foco permanecem verificados. A igualdade geométrica integral da CAL-02.3 e toque real no backdrop/Voltar permanecem; hit-testing novo não substitui o gesto/toque. Esperas finished/setImmediate da CAL-03.2.1 não foram tocadas.

Arquivos alterados nesta etapa: index.html (restauração CSP), mobile.js (guarda snap), tests/e2e/calendario-flutuante.spec.cjs, tests/mobile-snap.test.cjs e os quatro registros habituais. calendario/painel.js, mobile.css, demais testes de segurança e modificações anteriores não foram alterados nesta etapa. Revisão estática localizada concluída; nenhuma execução de validação. Meta para execução pelo operador permanece415/415 e478/478, não resultado alcançado. Risco residual: fechamento do backdrop360 sem causa conclusiva e efeito das alterações ainda não executado; CPD-06 permanece aberto. Não há nova ressalva aceita nem homologação inferida.

### DF3 — nova linha de base CPD-06.1

PRÉ X/Y=4/43 informado pelo operador; Z indisponível. PÓS a informar pelo operador. SOL GPT-6.1 Médio solicitado nesta etapa; modelo/effort efetivos não confirmados, sem troca presumida. INPUT estimado, OUTPUT visível estimado incluindo comandos, proporção OUTPUT/INPUT, capacidade e ocupação de contexto, crescimento líquido, consumo5h/semanal em pontos percentuais e bytes de logs: indisponíveis, campos vazios; nenhum número inventado ou conversão bytes/tokens. Método de estimativa não aplicado. Problemas tratados e situação constam por grupo; zero novos resultados homologados. Retrabalho: adaptação dos contratos E2E e restauração de indentação acidental, sem quantificação de tokens. Evidências anteriores não sobrescritas nem excluídas.

## CPD-06.2 — SVG e diagnóstico residual do backdrop — 19/12/2026

### Base e escopo

Branch confirmada: feat/android-apk. Operador confirmou CPD-06.1: check415/415 e E2E direcionado34/38;20 das24 falhas anteriores eliminadas, CSP integralmente aprovada. Restam CAL-02.2 e CAL-02.3 em Mobile-360/390, quatro casos. Evidências consultadas exclusivamente em test-evidence/cpd-06-1-64ca8ab202f74cbfbd60b697daa8769f: error-context dos dois cenários e traces do backdrop360/390. Sem reabrir grupos aprovados, sem navegador ou execução de testes pelo agente. CPD-06 aberto.

### Causa comprovada SVG e correção exclusiva de teste

O nó consultado é o primeiro SVG filho do radio de cada módulo, clonado do respectivo botão do menu global. Financeiro e Estudo possuem fill=none na raiz. Rotina, terceiro item do laço e primeiro incompatível, não possui atributo fill no SVG raiz: seu contorno e paths declaram fill=none, enquanto a presilha rect declara fill=currentColor. getAttribute(fill) retorna null corretamente; isso não significa ausência de preenchimento computado nem defeito de produção. A assertion uniforme fill=none na raiz estava incorreta.

No teste CAL-02.2, a raiz e os descendentes svg/g/path/rect/circle/polygon/ellipse/line/polyline são inspecionados distinguindo atributo explícito, fill herdado do ancestral SVG e CSS computado. Compara-se outerHTML integral do clone e do original correspondente, seguido do contrato efetivo de preenchimento elemento a elemento. currentColor só é normalizado quando o fill computado coincide com a cor computada e o atributo de origem efetivamente é currentColor; nenhum aceite genérico de null/none. Os demais preenchimentos, inclusive none e cores fixas, devem coincidir exatamente com o original. Na captura determinística do click, preservada após o handler real de seleção, os mesmos nós devem manter atributos/origem e preencher em branco somente o contrato currentColor; os demais mantêm o preenchimento original. Verificações de selecionado/aria-checked/cor branca, SVG aninhado de Compromisso (viewBox/dimensões/integridade/branco), cinco raios, geometria, centro e animações mantidas. Produção não alterada.

### Backdrop — fatos, hipótese pendente e impedimento

Os dois traces confirmam tap nativo no backdrop em4,4; hit-testing aprovado; a camada permanece is-open. Os traces não contêm registros DOM de touch/pointer/click/defaultPrevented suficientes para identificar supressão do click ou reconstruir a propagação. O handler existente de click chama diretamente o controlador definirAberto(false,true) e anula navegação pendente. Nos trechos pertinentes, preventDefault do overlay é para wheel/teclado; o preventDefault de touchmove do snap só atua com gesto classificado ambíguo, e a guarda implantada na CPD-06.1 já impede aceitar gesto com overlay não hidden. CSS touch-action:none e bloqueio inert mantidos. Não foi demonstrado preventDefault indiscriminado de toque nem defeito no controlador de fechamento. Supressão de click após gesto CDP permanece hipótese, não causa comprovada. A divergência73px não reapareceu nas evidências informadas e sua correção não foi modificada.

Preparada instrumentação opcional, exclusivamente em CAL-02.3, habilitada por CAL_BACKDROP_DIAGNOSTICO=1. Registra touchstart/move/end/cancel, pointerdown/up/cancel e click, fase gesto-cdp versus toque-nativo, alvo, cancelabilidade, isTrusted, defaultPrevented (reobservado em microtask), quantidade de toques, coordenadas, estado da camada e rolagem. Listeners passivos de captura não bloqueiam eventos e são removidos em finally. JSON cal-backdrop-eventos é anexado ao resultado mesmo quando a assertion de fechamento falha. A sessão CDP também é encerrada em finally. Sem a variável, nenhum listener diagnóstico é instalado. Reforçada exigência de camada ainda aberta após arraste; tap nativo e exigência de fechamento permanecem. Nenhuma tentativa de mascarar por click/dispatchEvent, timeout, retry ou afrouxamento geométrico.

Impedimento: determinar a causa específica do backdrop requer execução instrumentada pelo operador; não é seguro introduzir fechamento por touchend ou modificar produção sem conhecer a sequência real. Duas falhas de backdrop continuam sem correção funcional comprovada. Não homologar os quatro casos com base nesta revisão estática.

### Execução instrumentada preparada — somente pelo operador

O bloco abaixo não foi executado pelo agente. Cria destino exclusivo para JSON e artefatos, preserva variáveis anteriores, mantém snapshots e seleciona somente os quatro casos residuais. Não reutilizar diretório anterior.

```powershell
$execucaoCpd062 = Join-Path (Get-Location) ('test-evidence/cpd-06-2-' + [guid]::NewGuid().ToString('N'))
New-Item -ItemType Directory -Path $execucaoCpd062 -ErrorAction Stop | Out-Null
$jsonAnteriorCpd062 = $env:PLAYWRIGHT_JSON_OUTPUT_FILE
$diagnosticoAnteriorCpd062 = $env:CAL_BACKDROP_DIAGNOSTICO
try {
    $env:PLAYWRIGHT_JSON_OUTPUT_FILE = Join-Path $execucaoCpd062 'resultado.json'
    $env:CAL_BACKDROP_DIAGNOSTICO = '1'
    npx.cmd playwright test tests/e2e/calendario-flutuante.spec.cjs --grep 'CAL-02\.[23]:' --project=Mobile-360 --project=Mobile-390 --output "$execucaoCpd062/artifacts" --reporter=line,json --trace=on --update-snapshots=none
} finally {
    $env:PLAYWRIGHT_JSON_OUTPUT_FILE = $jsonAnteriorCpd062
    $env:CAL_BACKDROP_DIAGNOSTICO = $diagnosticoAnteriorCpd062
}
```

### Arquivos, critérios e riscos

Alterados nesta etapa: tests/e2e/calendario-flutuante.spec.cjs, docs/CHECKPOINT.md, docs/DECISOES_TECNICAS.md, docs/FUT-IA-01.md e docs/DF3_METRICAS.csv. Não alterados: produção, CSP, dependências, CSS, contratos de navegação ou guarda do snap. As contagens permanecem415 unitários/integrados e478 E2E na regressão integral; os dois cenários selecionados produzem quatro casos em360×800/390×844. São expectativas, não resultados novos. Preservados igualdade geométrica, altura/rolagem, bloqueio do fundo durante abertura/fechamento, restauração de foco/interação, Voltar, atalhos Ver detalhes e design; ausência de nova ressalva. Nenhum teste/check/E2E/sync/build/snapshot/commit/push executado. Riscos residuais: SVG adaptado ainda precisa executar, causa do backdrop pendente e instrumentação opcional a retirar após concluir diagnóstico. Evidências anteriores intactas.

### DF3

CPD-06.1: PRÉ4/43, PÓS12/44, consumo observado+8/+1 pontos percentuais, todos informados pelo operador; registrados como complemento sem reescrever a linha histórica. CPD-06.2: nova linha de base PRÉ12/44, PÓS a informar; Z indisponível. SOL GPT-6.1 Baixo solicitado, modelo/effort efetivos não confirmados. INPUT estimado, OUTPUT visível estimado incluindo comandos, proporção OUTPUT/INPUT, método de estimativa, capacidade/ocupação/crescimento líquido do contexto e bytes de logs indisponíveis, sem conversão ou valores inventados. Resultados anteriores pertencem à CPD-06.1; zero novos casos homologados nesta etapa. Retrabalho identificado: assertion de atributo raiz inadequada, corrigida por contrato do SVG original; investigação do backdrop limitada à instrumentação necessária.

## CPD-06 — Homologacao final do Calendario — 19/12/2026

- Branch: feat/android-apk.
- Escopo exclusivo Mobile e Android.
- Implementacoes CAL-01, CAL-02 e CAL-03 homologadas.
- Testes unitarios e integrados: 415/415 (100%).
- E2E consolidado: 474/478 (99,16%).
- Total automatizado: 889/893 (99,55%).
- Homologacao fisica Android: 7/7.
- Seguranca CSP aprovada.
- Regressao consolidada em duas execucoes:
  412 aprovados inicialmente e 62/62 na retomada.
- Timeout de responsividade nao reproduzido na retomada.
- Nenhum teste pendente de execucao.
- Quatro falhas residuais expressamente aceitas pelo proprietario:
  - CAL-02.2: divergencia de tonalidade SVG em Mobile-360 e Mobile-390.
  - CAL-02.3: fechamento por backdrop em Mobile-360 e Mobile-390.
- Ressalvas nao equivalem a testes aprovados.
- Comportamentos correspondentes aprovados no Android fisico.
- Causas residuais nao integralmente determinadas.
- Reabrir investigacao somente diante de evidencia concreta
  de regressao ou impacto funcional.
- PROT-TEST-01: N3, regressao completa consolidada.
- Homologacao tecnica aprovada com ressalvas.
- Commit e push pendentes.
- Merge com main nao autorizado.

## CPD-07.1 - Integridade financeira - 19/12/2026

Base feat/android-apk / 3abedee. Implementacao exclusivamente AUD-MP-01.01, .02 e .07, pendente de execucao e homologacao. Nenhum teste/check/E2E/sync/build/snapshot/commit/push/merge executado. Demais achados e ressalvas CPD-06 preservados.

Causas: prepareForm lia campos depois do await e submit reutilizava editingId mutavel; receita extra editada forcava pago=true; cancel nativo nao reutilizava limpeza explicita.
Alteracoes: script.js captura todos os dados antes da leitura do anexo e identidade antes de aguardar; financeiroOperacao controla preparacao/persistencia/concluida, bloqueia submits concorrentes e descarta continuacoes/erros/finally antigos. closeForm invalida preparacao e libera controles; openForm impede reabertura durante persistencia. CheckData permanece sincrono e inalterado: o limite irreversivel e a chamada adicionar/atualizar, nao ha promessa de rollback. Resultado e aguardado tambem para cobertura controlada de uma persistencia pendente. Somente a operacao valida aplica sucesso. Recebimento: nova extra=true; edicao=registro.pago===true. Nenhuma migracao, filtro, formula ou layout alterado.
Cancel: dialogo de receita intercepta cancel e chama closeForm; financeiro/formulario.js reutiliza cancelarFormularioFinanceiro entre botao e cancel nativo. Nao ha limpeza de cancel no close de sucesso. android-back.js permanece intacto e seus testes existentes sao reutilizados. Aberturas de despesa e escolha de receitas bloqueiam conflito com persistencia; abertura de despesa invalida preparacao anterior pelo closeForm existente.

Cobertura preparada: nove testes novos financeiro-formulario (concorrencia, cancelar/resolver/rejeitar, novo ciclo, identidade, erro legitimo, persistencia bloqueada, snapshot completo, limpeza nativa/explicita); quatro casos formulario-generico (edicao recebida/nao recebida e criacao). Reutilizados testes de comprovantes, validacao, fechamento apos salvar e retorno Android. Novo E2E financeiro-integridade: anexo tardio e reabertura, recebimento e acao explicita, Escape receita/despesa. Promises controladas e evento loadend, sem timers arbitrarios.
Expectativa por contagem estatica: +13 unitarios/integrados e +6 E2E (3 cenarios x 2 projetos); base informada 415+478 -> 428+484=912 casos previstos. Nao e resultado; quatro ressalvas anteriores nao viram aprovacao. Execucao exclusivamente operador, somente Mobile-360/Mobile-390, pastas exclusivas test-evidence com --output explicito.
Riscos: testes novos ainda nao executados; Android fisico Voltar/IME/foco pendente. Persistencia iniciada nao e cancelavel; falhas preservam formulario para nova tentativa. Sem garantia de isolamento entre diferentes abas/processos, fora deste objetivo.
DF3 PRE 22/43 informado; POS/Z/consumo/contexto/logs/volumes indisponiveis. GPT-6.1 Medio solicitado, configuracao efetiva nao confirmada. Uma tentativa python indisponivel nao editou arquivos; implementacao feita via patch e Node. Zero homologacoes novas.

## CPD-07.1.1 - 19/12/2026

CPD-07.1 homologada conforme operador: check428/428, E2E direcionado30/30, Android9/9. Preservadas alteracoes locais. Edicao mobile de receita reutiliza fin13-anexo-nome e X existente para anexo armazenado ou novo. X altera somente removerComprovante e selecao temporaria; prepareForm/isolamento/CheckData intactos. Checkbox e texto separado ficam hidden. Cancel/reset limpa referencia temporaria; Android inalterado. Sem CSS/redesign. Um teste unitario e um E2E por viewport preparados, sem execucao: +1/+2 (429 unitarios e486 E2E previstos sobre base anterior, nao resultado). Validacao de nome longo, toque, substituicao e Voltar fisico permanece pendente do operador. Nenhum check/teste/sync/build/snapshot/commit/push. DF3 previsto +2-5/+0-1pp informado, observado/PRE/POS indisponiveis; GPT6.1 Baixo solicitado, efetivo nao confirmado.

## CPD-07.2 - 19/12/2026

Base operador check429/429, E2E20/20, Android9/9, total previsto915. Preservadas CPD-07.1/.1.1 locais. Corrigidos exclusivamente AUD-MP-01.04/.05/.06: erro invalida quatro valores e progresso (marcador neutro/ARIA), recuperacao restaura; definirFiltroComprovantes sincroniza booleano e aria-pressed sem render/evento extra; sincronizarQuantidadeParcelasVisual usa quantidade interna como fonte unica, inclusive edicao, troca, cancelamento e limpeza. Cancelar selecao preserva quantidade anteriormente confirmada. Sem novas gravacoes, mudanca de formula/schema/CheckData/Android/CSS ou protecoes assincronas. +3 unitarios e +2 E2E previstos:432 unitarios, total920 sobre base915 informada. Contagens estaticas, sem execucao/homologacao. Testes de resumo existentes e regra de registro unico reutilizados. Revisao estatica e diff --check apenas. DF3 previsto +5-9/+0-2pp informado; observado/PRE/POS indisponiveis. GPT6.1 Baixo solicitado, efetivo nao confirmado. CPD-07.3 nao iniciada.

## CPD-07.2.1 - Correcao pontual da fixture - 19/12/2026

Operador informou CHECK431/432 e todos429 anteriores aprovados. Causa confirmada: novo teste financeiro usava fields vazio; criarPainel registra change em manager.form.elements.tipo, inexistente nessa fixture. Reutilizada exatamente configuracao tipo/titulo/data e defaults do MOB-04.7.2 aprovado. Preservados helper real, clique real e assertions onlyReceipts/aria-pressed; acrescentada verificacao ARIA apos clique. Somente esse teste alterado, producao e outros testes intactos nesta etapa. Sem execucao de testes/check/sync/build/commit/push/merge. Base prevista mantida432 unitarios/920 totais; pendente reexecucao operador. Revisao estatica e git diff --check. DF3 PRE5/48 informado, previsao+1-3/+0-1pp nao consumo observado; POS indisponivel. GPT6.1 Baixo solicitado, efetivo nao confirmado.

## CPD-07.2.2 - Reabertura de parcelas - 19/12/2026

Operador: CHECK432/432, E2E34/34, Android7/10. Causa confirmada: abertura somente via change do tipo; input readonly visual nao possuia acionamento. Campo existente agora usa click e Enter/Espaco com role button/aria-haspopup dialog, guard parcelado/dialogo fechado e sincronizacao antes de abrir o mesmo dialogo. Quantidade confirmada nao e alterada ao abrir; cancelamento homologado preservado. Nenhum CSS/CheckData/schema/Android/outro modulo alterado. Um unitario e um E2E x2 mobile preparados com clique direto em6x, cancelar, confirmar8x, cancelar edicao e salvar; nao executados. Base prevista433 unitarios/923 totais sobre432/920. Voltar superior Android reutiliza adaptador/testes existentes e aguarda homologacao fisica. Revisao estatica e diff --check apenas; sem testes/check/sync/build/commit/push. DF3 previsto+2-5/+0-1pp informado, observado/PRE/POS indisponiveis; GPT6.1 Baixo solicitado sem confirmacao efetiva.

## CPD-07.3 - Contrato financeiro definitivo - 19/12/2026

Autorizacao: snapshot do operador. Base433 unitarios/490 E2E=923. SOL GPT6.1 Medio solicitado, efetivo nao confirmado. Formula saldo=receitas-despesas encontrada correta e preservada; despesas=pagas+pendentes, saldo negativo permitido. rendaDisponivel agora inclui todas receitas, inclusive legado pago=false. Sem migracao; novos cadastros/edicoes de receita persistem pago=true. Antiga preservacao pago=false AUD-MP-01.02 expressamente superada. Removidos estado/icone e acao alternar recebimento da receita e CSS exclusivo; pagamento/prioridade de despesas intactos. Campo de recebimento oculto nas receitas; propriedade compartilhada preservada. Comprovantes de receita independem de pago, despesas conservam elegibilidade anterior. CheckData/schema e protecoes assincronas/cancelamento/X intactos. Infraestrutura AUD-MP-01.03 preservada para consultas futuras: nao remover no CPD-07.4, nao restaurar interface agora.

Visuais mobile: Valor Pago campo--3 label/value verde #41ed86 existente no Saldo; divisoria toolbar conserva borda1px/posicao/extensao, border-image usa exatamente stops #238d56/#72ffc0 do separador horizontal com eixo180deg; campos value usam flex0 1 92%, width/max-width92%, box-sizing border-box, margem auto: reducao nominal8%, fonte/altura/layout externo preservados. Nenhum token global alterado.

Testes: adaptadas expectativas superadas de resumo, renderizadores, formulario e E2E recebimento; mantidas validacoes SVG de editar/excluir, despesas, erro/recuperacao, integridade assincrona, cancelamento e parcelas. Acrescentados2 unitarios (matriz completa e elegibilidade legado/despesa) e1 E2E por viewport (indicadores, pagamento/reversao/exclusao, legado/comprovante e overflow). Previsao435 unitarios/492 E2E=927; sem execucao. Snapshots de Financeiro/Meus Planos e cartoes de receita, comprovantes e valores podem divergir por remocao de controles/estado, verde, divisoria e largura; nenhuma atualizacao automatica. Homologacao visual/acessivel e Android pendente; valores extensos precisam verificar largura real em360/390. N3: CHECK completo, E2E direcionado, Android fisico; regressao E2E integral obrigatoria CPD-07.5. Nenhum teste, sync/build/APK/commit/push/merge/deploy executado. DF3 PRE/POS e consumo observado indisponiveis; previsao operador+8-15/+1-3pp nao e consumo medido.

## CPD-07.3.1 - Refinamento visual financeiro - 19/12/2026

Escopo CSS Financeiro Meus Planos mobile. Causa cor confirmada estaticamente: --3 e Valor Pago; regra vermelha .resumo .campo:not(:first-child) .valor/label possui especificidade0,4,0 e superava regra verde0,3,0 mesmo posterior. Origem FIN-03 ajustada: Saldo e --3 compartilham exatamente #41ed86 via :is; vermelho exclui --3. Override verde anterior redundante removido, sem important/tokens globais. Acoes receita ainda tinham grade legada 1fr/52px/52px; override exclusivo mobile Meus Planos define duas colunas44%, gap8px, centro e stretch; botoes100% da coluna, flex centraliza icones e preserva altura minima36px, cores/bordas/gradientes/acoes. Divisoria horizontal usa borda superior existente1px com border-image90deg, stops transparent/#238d56/#72ffc0/#238d56/transparent iguais ao separador grafico; sem nova linha, sem alterar margem/padding. Referencia nao possui box-shadow adicional: nao introduzido brilho artificial. Reducao dos campos92% e divisoria vertical CPD-07.3 preservadas. Nenhum JS/teste/funcao/armazenamento/Android modificado nesta etapa.

Revisao estatica e git diff --check; nenhum teste/check/E2E/sync/build/commit/push/deploy/merge. Base435+492=927 mantida. Cor computada em runtime, alinhamento/altura e divisoria ainda aguardam Android/mobile360/390 pelo operador; causa especificidade demonstrada por fonte, sem alegar medicao de navegador. Snapshots financeiros podem divergir somente pelas tres correcoes visuais autorizadas; nao atualizados. DF3 PRE14/49 informado; previsao+2-5/+0-1pp, POS/consumo observado indisponiveis. GPT6.1 Baixo solicitado sem confirmacao efetiva. Prompt recebido termina no criterio2 incompleto; implementados os tres objetivos tecnicos completos anteriores, sem inferir criterios adicionais. CPD-07.4 nao iniciado.

## CPD-07.4 - Limpeza estrutural controlada - 19/12/2026

Homologacao anterior informada pelo operador: CHECK435/435; E2E38/38 consolidado em duas execucoes; Android CPD-07.3 12/12 e CPD-07.3.1 8/8; quatro snapshots atualizados pelo operador e reexecucao2/2 aprovada. Cobertura automatizada especifica dos refinamentos visuais permanece pendente para CPD-07.5, nao iniciada.

Leitura localizada rg e git grep: formatarPeriodo somente na declaracao privada, sem exportacao/consumidores; estadoFinanceiroGeral somente inicializado null, sem reatribuicao. Removidos em script.js: funcao privada, declaracao e bloco de montagem inalcan?avel, guarda de erro e bloco de atualizacao igualmente inalcan?aveis;29 linhas removidas, zero acrescentadas. Nenhum listener/persistencia/servico temporal protegido nesses blocos. Os acessos dependentes tambem removidos para nao deixar identificador indefinido.

CSS preservado integralmente nesta etapa:120px toolbar generica e100% toolbar contextual nao sao escopos equivalentes;120px seletor mensal protegido e100px cabecalho Rotina pertencem a elementos distintos. Nao comprovada redundancia removivel, nenhuma limpeza forcada. Infraestrutura financeiro-mes-card e consultas mensais futuras integralmente preservadas. Tres linhas de titulos em financeiro-renderizadores.test.cjs substituidas, incluindo titulo parametrizado pago=true/false; nenhuma fixture/assertion/cenario E2E alterado. Rotulo Receita recebida em financeiro-valores E2E e dado de fixture usado em selecao, nao titulo: preservado para evitar alterar contrato/evidencias.

Escopo funcional:29 remocoes JS +3 linhas antigas/3 novas de titulos=32 linhas removidas/3 acrescentadas, excluindo registros documentais. Base435 unitarios+492 E2E=927 mantida, nenhum teste executado. Quatro snapshots preservados e hashes SHA256 conferidos antes/depois. Revisao estatica e git diff --check; sem check/sync/build/commit/push/deploy/merge. Risco residual: reexecucao pelo operador ainda pendente; nenhuma alteracao funcional/visual intencional. DF3 PRE/POS/consumo atual indisponiveis; previsao+2-5/+0-1pp nao consumo observado; GPT6.1 Baixo solicitado, configuracao efetiva nao confirmada.

## CAL-04.1 - Simplificacao do nome do feriado - 19/12/2026

Alterado somente o nome da entrada11-20 em calendario/painel.js: Dia da Consciência Negra. Tabela fixa mes-dia compartilhada pelos anos disponibilizados; preservados data, classificacao nacional, regras temporais, indicadores, cores e demais feriados. git grep encontrou uma unica ocorrencia do nome antigo, sem expectativas literais em testes; cobertura existente de11-20 preservada, nenhum teste novo. Alteracoes locais CPD-07 intactas. Sem execucao de testes/check/sync/build/commit/push/merge; revisao estatica e git diff --check. DF3 PRE/POS/consumo observado indisponiveis; GPT6.1 Baixo solicitado, efetivo nao confirmado. Pendente homologacao operador.

## CAL-04.2 - Indicadores estaticos por modulo/data - 19/12/2026

Mobile exclusivo, implementacao pendente de testes e homologacao visual. calendario/painel.js reutiliza buscarRegistrosDaData e registroPendente sobre a colecao ja carregada, sem leitura adicional; quatro estados por modulo (ausente/normal/atrasado/misto), ordem RADIAL_MODULES. Datas e pendencias das bolinhas intactas, receitas legadas/pagos/concluidos sem atraso. Ciclo existente dados/tempo/selecao recupera indicadores; erro remove apresentacao antiga e preserva feedback, sem inferir ausencia. Cache por assinatura evita reconstruir SVGs quando estados iguais; componentes ficam fora da reserva/overlay.

clonarIconeModulo compartilhado com radial obtem SVG dos botoes #navegacao-global .botao-menu pelo nome original, sem redesenho; somente clones indicadores sao recoloridos. IDs preexistentes remapeados com referencias e sufixo de instancia; gradiente unico por modulo/instancia com coordenadas diagonais e stops0/42/50/58/100% verde#41ed86/escuro#17221d/vermelho#f06b6b. Preservados fill none, stroke none, masks/clipPath e defs; nao alterada espessura/viewBox. Span role img com nome/estado acessivel, SVG aria-hidden/focusable false, sem tabindex/click/button. CSS .check-calendario-indicadores absoluto a direita do centro, top14px, espaco26px apos centro, gap3px; icones clamp14px/4vw/16px para caber cinco. +, sua reserva e area de toque nao alterados; nenhuma altura adicional na grade.

Testes preparados:2 unitarios em calendario-painel.test.cjs cobrindo todos modulos/estados/datas, cache, erro/recuperacao/exclusao/receita legada e vencimento sem assinaturas extras;1 E2E por viewport em calendario-flutuante.spec.cjs cobrindo sequencia vazia/normal/dois/atrasado/misto/cinco, ordem, semantica, gradiente/IDs, geometria, overflow e radial. Fixture E2E injeta listar em CheckData somente no navegador de teste, sem gravacoes. Base prevista437 unitarios+494 E2E=931. Nenhum snapshot criado/alterado. Sem execucao de testes/check/E2E/sync/build/commit/push/deploy/merge. Revisao estatica e git diff --check; cores/proporcoes/legibilidade e toque Android precisam homologacao real, inclusive SVGs com recortes. Feriado CAL-04.1 e CPD-07 preservados. DF3 PRE/POS/consumo indisponiveis; previsao+5-9/+1-2pp nao consumo observado; GPT6.1 Baixo solicitado nao confirmado.

## CAL-04.3 - Estados transferidos ao radial - 19/12/2026

Substitui integralmente a apresentacao CAL-04.2, que nao recebeu homologacao fisica integral. Removidos spans, cache/assinatura e CSS check-calendario-indicador(es); classificarEstadosRadiais mantem a mesma agregacao por modulo de buscarRegistrosDaData/registroPendente e colecao carregada. Cinco botoes sempre ativos: ausente#216844, normal#41ed86, atrasado#f06b6b, misto; falha usa indisponivel neutro/ARIA e nao ausencia. Estados e nomes acessiveis atualizados somente quando mudam. Reutilizados botoes/SVGs/listeners/foco/selecao e ciclo dados/CheckClock; resumo pode atualizar sem limpar/reconstruir radial da mesma data. Sem timers/assinantes/leituras adicionais.

clonarIconeModulo e pintarIconeIndicador reaproveitados: geometria/viewBox/strokes/fill none/stroke none/masks/clipPath preservados. Gradiente userSpaceOnUse unico por SVG raiz com endpoints x/y de mesmo delta baseado no viewBox (45deg fisicos com escala uniforme); viewport interno Compromisso recebe alias herdando stops e coordenadas inversas x/y/escala meet, nao gradiente por path. IDs exclusivos uma vez na montagem, nao acumulados a cada classificacao. Pintura via custom property permite branco de selecao e restaura o estado ao desselecionar. Losango CSS gira45deg, contorno local0deg resulta45deg na tela; simbolo tem contrarrotacao original -45deg e gradiente raiz diagonal inferior esquerdo/superior direito. Misto conserva superficie escura e usa borda em camadas, com pseudo ::after luminoso derivado do mesmo gradiente, blur3px/opacidade.42, pointer-events none; sombras normais usam cor do estado. Raios, centro, backdrop, reserva, animacoes, retorno Android e navegacao mantidos.

Adaptados os2 unitarios CAL-04.2 e o E2E nos2 projetos mobile; base437+494=931 mantida. Ajustados seletores acessiveis e comparacoes SVG preexistentes estritamente para contrato novo de nome/pintura, mantendo geometria, fill none, nested Compromisso, selecao branca, foco e navegacao. Correcao de sintaxe feita pelo operador preservada como expressao valida no caso adaptado. Nenhum snapshot criado/alterado. Quatro ressalvas CPD-06 CAL-02.2/.3 preservadas sem tentativa de resolver. Revisao estatica e git diff --check apenas; nao executados CHECK/unitarios/E2E/sync/build/commit/push/deploy/merge. Riscos: validar fisicamente contraste ausente, equilibrio de degrad?/luz, SVG interno e atualizacao temporal com radial aberto nas duas larguras e Android.

DF3 PRE0/52 ultima leitura operador; previsao+4-8/+0-2pp nao consumo observado; POS/contexto/volumes indisponiveis. GPT6.1 Baixo solicitado, efetivo nao confirmado. Uma tentativa Node de edicao teve erro de parsing antes de qualquer escrita, corrigida sem perda de evidencias. Aguardando homologacao operador.

## CAL-04.3.1 - Invalidacao do radial em erro - 19/12/2026

Operador informou CHECK436/437, unica falha CAL-02.1: nova preservacao do radial em erro contrariava contrato anterior. mostrarSelecao agora preserva radial da mesma chave somente sem erroDeLeitura; erro reutiliza limparElemento -> limparMenuRadial -> fechar(false) imediato e finalizarFechamento, removendo overlay/reserva/acao central e restaurando inert anterior, assinaturas temporarias, retornoInterface e contexto/foco conforme politica existente (sem focar botao removido). Aviso check-calendario-erro permanece. Recuperacao volta a montar (+); reabertura calcula estados atuais. Atualizacoes validas da mesma data mantem botoes/SVGs e listeners.

Adaptado exclusivamente trecho falha/recuperacao do teste CAL-04.3: exige zero botoes/overlay/acao, erro visivel, cinco opcoes ao recuperar e estados exatos normal/atrasado/atrasado/atrasado/atrasado da fixture. Identidade dos nos segue exigida nas atualizacoes normais; nao apos erro. CAL-02.1 intacto. Nenhum CSS/SVG/geometria/classificacao/E2E/snapshot alterado nesta etapa, CPD-07 preservado. Base437 unitarios+494 E2E=931 mantida. Revisao estatica e git diff --check; nenhum teste/CHECK/sync/build/commit/push/deploy/merge executado. Homologacao pendente: verificar restauracao efetiva de foco/inert/retorno em Android e reexecutar pelo operador; nenhuma aprovacao inferida.

DF3 PRE13/54 informado; POS/consumo/contexto indisponiveis, sem metricas inventadas; GPT6.1 Baixo solicitado sem confirmacao efetiva.

## CAL-04.3.2 - Compatibilidade E2E - 19/12/2026

Operador confirmou CHECK437/437 e E2E15/30; estados radiais novos aprovados nos dois viewports. Evidencias lidas exclusivamente em test-evidence/cal-04-3-1-0cbb997b90144ffca207d47599e967f3, sem extracao/escrita nos artefatos. Alterado somente tests/e2e/calendario-flutuante.spec.cjs alem destes registros. CAL-03.3: seletor radio com nome exato antigo substituido por intersecao role radio e data-modulo, restrita ao body > overlay; exige contagem1, visibilidade e nome acessivel com modulo e estado. Instalado Playwright1.66.0; declaracao Locator.and confirmada no types.d.ts local. Demais seletores radiais do arquivo ja usam papel ou prefixo de nome compativel; assertions posteriores intactas.

CAL-02.2: coletor agora registra origem efetiva de fill e stroke subindo ancestrais ate o limite SVG. Pintura dinamica reconhecida exclusivamente por atributo de origem currentColor ou var(--cal-icon-paint,...), inclusive herdado; nunca pela cor observada. Na selecao exige branco para pintura dinamica, none permanece none, pintura nao dinamica conserva valor original. Mantidas geometria, integridade, Compromisso aninhado, raios, centralizacao e demais estados; ampliada verificacao de stroke sem alterar producao.

CAL-01.4 Mobile360: error-context registra timeout global30000ms; ultimas acoes do trace incluem cinco radios visiveis, cinco options, tap no backdrop4,4 e espera overlay hidden. Nao demonstrada incompatibilidade de nome nesse ponto. Causa nao determinada; teste preservado integralmente, sem elevar timeout/espera fixa/remocao de assertions; requer reexecucao isolada operador. CAL-02.3 nos dois traces: gesto/overlay aberto seguido tap backdrop4,4 e expect hidden falha; mesma assinatura anterior CPD-06, sem diferenca causal demonstrada. Teste e producao intocados. Aceite anterior nao homologa fisicamente versao atual.

Potencialmente tratadas12 falhas (10 seletores+2 pintura), nao resultados aprovados. Restam timeout e2 backdrop para reexecucao/diagnostico autorizado. Base437+494=931 mantida. node --check executado exclusivamente no E2E alterado, exit0; git diff --check sem erros. Nenhum CHECK/unitario/E2E/sync/build/commit/push/deploy/merge; snapshots/evidencias/CPD-07 intactos. DF3 PRE15/55 informado; POS/consumo/contexto/volumes indisponiveis sem invencao; GPT6.1 Baixo solicitado nao confirmado. Homologacao pendente do operador.

## CAL-04.3.3 - R01 sombra e R02 revisao logica - 19/12/2026

Base informada operador: CHECK437/437, E2E26/30, Android17/17; CAL-04.3 funcionalmente aprovada com R01/R02, CPD-07 aberto. Escopo R01 implementacao CSS e testes preparados; R02 somente leitura, calendario/painel.js e regras funcionais nao modificados nesta etapa. SOL GPT6.1 Medio solicitado, configuracao efetiva nao confirmada. DF3 PRE16/55 informado; POS/consumo/contexto/volumes indisponiveis, nao inferidos.

R01: comparacao com HEAD:mobile.css confirma sombra externa original0 0 6px com cor opaca e interna5px a20%; CAL-04.3 sobrescrevia externa por alfa22/38% e misto por none. Atenuacao confirmada por fonte; desaparecimento total no Android nao reproduzido pelo agente. Misto dependia de pseudo inset0 com centro opaco, blur3/opacity.42 e z-index-1; inadequacao visual e hipotese consistente com relato, nao medicao runtime. Regras ancestrais radiais consultadas nao declaram clipping (overflow hidden identificado apenas no seletor fonte1px, nao ancestral). Surface --ci-surface=#0b120e e isolamento local preservados. Restauradas cores opacas normal#41ed86/atrasado#f06b6b com raio externo6px original; ausente rgba33,104,68,.28 discreto; interna20% do brilho. Pseudo misto existente reutilizado inset-2px/blur4px/opacity.45, anel com mascara exclude/xor e centro transparente, z0 e SVG relativo z1 apenas no misto, sem alterar tamanho/area de toque. Mesma diagonal local0deg/rotacao45deg, stops0/42/50/58/100 verde/escuro/vermelho; sem camada extra, fundo escuro preservado. Aparencia efetiva/masking/blur em Android pendentes do operador.

### R02 - matriz de revisao estatica
| Area | Resultado | Evidencia localizada | Gravidade0-10 |
|---|---|---|---|
| Matriz e isolamento | Conforme estaticamente: zero/zero atraso/todos/parcial -> ausente/normal/atrasado/misto | buscarRegistrosDaData(dataDoRegistro) antes de classificarEstadosRadiais, filtro por modulo RADIAL_MODULES |0|
| Financeiro e conclusao | Conforme: receita inclusive pago=false e despesa paga nao vencem; concluidas/concluidos excluidos conforme modulo | registroPendente financeiro/estudo/rotina/compromisso/lembrete |0|
| Tempo e atualizacoes | Conforme no fluxo: fonte CheckClock, dados e selecao reaplicam estados; somente data-estado/pintura/ARIA mudam quando necessario | receberTempo -> atualizar -> mostrarSelecao -> aplicarEstados; sem recriar radial valido mesma chave |0|
| Mes/ano/reabertura | Conforme no fluxo: troca mensal limpa selecao/resumo; anual limpa menu/acao; abertura usa estados da selecao atual | navegacao setas e iniciarSelecaoAno; criarPlanoNaData/aplicarEstados |0|
| Erro/recuperacao | CAL-04.3.1 preservada: erro impede preservarRadial, remove overlay/reserva/acao e mostra erro; recuperacao monta acao e classifica | limparElemento -> limparMenuRadial -> fechar imediato -> finalizarFechamento |0|
| Recursos e navegacao | Conforme no fluxo: inicializacao unica; resize/viewport deduplicados na abertura e removidos; inert/scroll/retornoInterface restaurados; callback navega uma vez | inicializado, definirAberto, finalizarFechamento e navegacaoAoFechar zerada antes de invocar |0|
| SVG/estrutura | IDs remapeados e referencias atualizadas; gradientes criados uma vez por montagem, sem acumulo em aplicarEstados; none/defs/mask/clipPath preservados; alias por viewport interno Compromisso | clonarIconeModulo/pintarIconeIndicador; coordenadas viewBox e escala meet do SVG original; sem spans/cache CAL04.2 |0|
| Foco/fechamento | Fluxos existentes mantidos: X/backdrop/retornoInterface, foco/rolagem e animacoes; fechamento por gesto real ainda depende da homologacao da versao | definirAberto, handlers locais e finalizarFechamento |0|

Gravidade0 indica ausencia de defeito detectado na leitura, nao prova de ausencia de riscos. Nenhuma correcao funcional R02 implementada. Sem auditoria ampla.

### Divergencias E2E preservadas
Evidencias error-context CAL-02.2 e CAL-02.3 Mobile360 em test-evidence/cal-04-3-2-e17944dd5fed40bba188b6002ae86b3e consultadas sem alteracao. CAL-02.2 nos dois viewports: incompatibilidade de teste confirmada no contrato selecionado (espera verde138,240,174, recebe branco aprovado). Coletor atual procura origem de atributo fill/stroke, nao resolve todas origens de pintura via CSS; identidade exata do elemento/origem ainda nao determinada. Nao alteradas expectativas nem producao SVG para mascarar falha. CAL-02.3 nos dois viewports: causa inconclusiva, overlay permanece is-open apos toque; Android17/17 confirma gesto correto, mas nao determina causa do E2E nem dispensa homologacao atual. Nenhum defeito de producao confirmado nessas quatro divergencias nesta revisao.

### Testes e encerramento
Ampliado somente CAL-04.3 existente em tests/e2e/calendario-flutuante.spec.cjs, sem novo caso: estados solidos exigem sombra externa computada na cor correta/blur6px, visibilidade e hit-test; misto exige pseudo renderizado, inset negativo, blur/opacidade, mascara central, gradiente, camada abaixo SVG, ausencia de ancestral com overflow restritivo e hit-test; compara caixas de todos botoes antes/depois, verifica selecao branca visual e preserva cobertura funcional existente. Nao usa apenas existencia de declaracao CSS; aparencia/pixels nao avaliados pelo agente. CAL-02.2/.3 e unitarios intocados nesta etapa. Base437+494=931 mantida. Alterados mobile.css, E2E e quatro registros tecnicos; snapshots/evidencias/CPD-07 preservados. git diff --check sem erros. Nenhum teste/CHECK/sync/build/APK/commit/push/deploy/merge executado. Homologacao R01/versao atual pendente do proprietario. Texto recebido encerra no inicio da secao7; nao inferidas exigencias posteriores ausentes.

## CAL-04.3.4 - Homologacao visual residual - 19/12/2026

Evidencia fisica informada: Financeiro normal verde vivo e Lembrete atrasado vermelho com sombras aprovadas; Estudo/Compromisso ausentes verde escuro quase invisiveis; Rotina mista sem halo perceptivel. Escopo exclusivamente ausente/misto; normal e atrasado preservados. Sem nova revisao R02 e sem alteracao calendario/painel.js.

Ausente: variavel efetiva --cal-glow passa a #216844 em seletor explicito unico. Para preservar exatamente sombra interna anterior, --cal-inset-glow recebe rgba(33,104,68,.28) somente nesse estado, e expressao interna usa fallback var(--cal-inset-glow,var(--cal-glow)); normal/atrasado continuam com os mesmos valores e resultados. Externa0 0 6px solida, contorno/simbolo/fundo intactos.
Misto: causa exata da falha mascara+filtro+opacidade/empilhamento continua inconclusiva, nao comprovado recorte do blur pela mascara. Substituida implementacao de halo por duas sombras externas no proprio losango:0 3px 6px -1px rgba(65,237,134,.85) e0 -3px 6px -1px rgba(240,107,107,.85). Com rotacao45deg existente, +Y local aponta inferior esquerdo e -Y superior direito. Preservados gradiente de contorno/simbolo, stops e superficie escura. Removidos exclusivamente pseudo ::after com mascara/blur e isolamento/posicionamento de SVG usados apenas pela camada anterior. Nao ha duas implementacoes concorrentes; sem nova camada, geometria ou toque alterados. Equilibrio de cores/suavidade e ausencia de tons intermediarios indesejados dependem da homologacao fisica.

Adaptadas somente verificacoes de sombra do cenario CAL-04.3 E2E existente: ausente exige externa6px com alfa1; normal/atrasado mantem verificacoes; misto exige exatamente duas sombras, cores/alfa.85, offsets0,+3 e0,-3, blur6/spread-1, rotacao computada45deg e ausencia do pseudo concorrente. Preservadas verificacoes de gradientes, geometrias, hit-test/ausencia de recorte, selecao branca, IDs/SVGs e atualizacao. CAL-02.2/.3 intactos. Sem novos testes/snapshots: base437+494=931 mantida. node --check somente no arquivo E2E alterado aprovado; git diff --check sem erros. Nenhum CHECK/E2E/unitario/sync/build/commit/push/deploy/merge. Alterados mobile.css, tests/e2e/calendario-flutuante.spec.cjs e quatro registros tecnicos. CPD-07 e demais mudancas locais preservados.

DF3: nenhuma nova leitura PRE/POS informada nesta etapa;16/55 pertence a CAL-04.3.3 e nao e presumida como base atual. Consumo/contexto/tokens indisponiveis sem estimativa inventada. GPT6.1 Baixo solicitado, configuracao efetiva nao confirmada. Encerrado aguardando homologacao fisica; estilos computados nao representam aprovacao visual.

## CAL-04.3.5 - Ultima intervencao nas divergencias E2E - 19/12/2026

Contexto operador: CHECK437/437, calendario26/30, CAL-04.3.4 direcionado2/2, Android CAL-04.3 17/17 e CAL-04.3.4 7/7. Base437+494=931 mantida. Uma unica intervencao localizada no teste de pintura, sem producao ou alteracao do backdrop.

CAL-02.2: causa identificada diretamente no trace existente Mobile360: Financeiro/Estudo/Rotina passam coleta; ultima selecao e Compromisso, branco=true. SVG interno e seus rect/circle exibem atributo fill ausente e origem de atributo herdada none, dinamico=false, mas fill computado branco. CSS real tema-dark.css, regra global .rotina-status-svg, aplica fill:currentColor; no original herda a cor#8af0ae do menu superior, no radial selecionado herda branco. Coletor de atributos nao identifica essa origem CSS e comparava com verde138,240,174. Ajuste exclusivo: booleano preenchimentoPorCss identifica svg.rotina-status-svg e descendentes por estrutura, nao pela cor recebida; com original computado none continua exigindo none; caso pintado com essa origem CSS exige branco. Demais cores nao dinamicas, stroke none, estrutura, geometria, Compromisso, raios/centro mantidos. Sem ampliacao generica do coletor ou tolerancia a cores arbitrarias. Duas falhas potencialmente tratadas, ainda nao reexecutadas.

CAL-02.3: codigo existente ja aguarda touchStart/touchMove/touchEnd com touchPoints[] e detach no finally; hit-test comprova alvo em4,4 antes do tap. Traces360/390 consultados somente leitura em test-evidence/cal-04-3-3-710b4f79d022434ca7b51e008423c5a0: nao trazem os eventos CDP dispatchTouchEvent/touchEnd/touchCancel detalhados para demonstrar toque residual. Trace360 mostra tap nativo backdrop concluido, seguido de espera de fechamento que falha. Nao foi identificada condicao de transicao ou encerramento ausente que fundamente alteracao simples. Causa permanece inconclusiva; CAL-02.3 integralmente intocado. Nao duplicado touchEnd, nao removido gesto, nao simulada chamada de fechamento e nao alterados timeouts/retries. Nenhum defeito de producao demonstrado nesta intervencao.

Arquivos desta etapa: tests/e2e/calendario-flutuante.spec.cjs e quatro registros tecnicos. Producao/CSS/sombras/gradientes/geometria/snapshots/evidencias/CPD-07 intactos. node --check somente no E2E alterado aprovado; git diff --check sem erros. Nenhum CHECK/E2E/unitario/sync/build/commit/push/deploy/merge. Correcao implementada nao equivale a validacao funcional: aguardar execucao dos quatro casos pelo operador. DF3 atual PRE/POS/consumo/contexto/volumes indisponiveis; nenhuma leitura historica presumida como atual; GPT6.1 Baixo solicitado, efetivo nao confirmado. Encerrada ultima tentativa, sem aceite formal automatico das ressalvas.

## CAL-04.3.6 - Unificacao da simulacao de toque - 19/12/2026

Nova evidencia informada pelo operador: gravacao Android com indicadores fisicos de toque demonstra fechamento apos gesto vertical e toque escurecido; duas divergencias CAL-02.3 persistem. Hipotese de diferenca CDP gesto + Playwright tap nao comprovada.
Alterado exclusivamente CAL-02.3 em tests/e2e/calendario-flutuante.spec.cjs: mantidos touchStart4,180/touchMove4,100/touchEnd[] do gesto; toque posterior fundo.tap substituido por touchStart em boundingBox.x+4/y+4 e touchEnd[], na mesma sessao CDP. Coordenada equivalente ao hit-test existente getBoundingClientRect.left+4/top+4, origem viewport do frame principal; boundingBox nao nulo exigido. Nenhum touchEnd extra para o mesmo gesto: um encerra o gesto vertical, outro encerra o unico toque posterior. Sessao permanece ativa ate as assertions hidden/foco, detach no finally interno inclusive falha; diagnostico e remocao de instrumentacao permanecem no finally externo.
Preservados gesto, alvo, bloqueio/retorno da rolagem, geometrias, foco, fechamento efetivo, diagnostico e demais assertions. Teste continua falhando se overlay permanecer aberto. Sem esperas/retries/timeouts novos nem chamada direta de fechamento. CAL-02.2 e outros cenarios, producao/CSS/SVG/snapshots/evidencias/CPD-07 intactos. Base437+494=931 mantida.
node --check exclusivamente no E2E alterado aprovado; git diff --check sem erros. Nenhum CHECK/unitario/E2E/sync/build/commit/push/deploy/merge. Mudanca de simulacao implementada, nao validada: nao declara resolucao das duas falhas. Aguardar homologacao direcionada pelo operador. DF3 atual PRE/POS/consumo/contexto indisponiveis, sem inferir leituras anteriores; GPT6.1 Baixo solicitado, configuracao efetiva nao confirmada.

## CPD-07.5 - Preparacao da homologacao integral - 19/12/2026

Preparacao do encerramento, nao encerramento ou homologacao integral antecipada. Preservadas homologacoes CPD-07.1/.1.1/.2 e complementares/.3/.3.1/.4, CAL-04.1 e CAL-04.3 ate .6. Nenhuma nova alteracao funcional/visual. Cobertura consultada em financeiro.spec.cjs e financeiro-integridade.spec.cjs: matriz ja exercita operacoes, receita legada/comprovante e overflow dos valores. Ampliado somente o cenario CPD-07.3 existente em financeiro-integridade.spec.cjs, sem novos cenarios/snapshots: label/value campo--3 exigem rgb65,237,134; acoes receita exigem exatamente Editar/Excluir visiveis, larguras/alturas equivalentes, margens simetricas, gap8px, altura minima36px, SVGs centralizados, contencao e ausencia de overflow/sobreposicao. borderImageSource deve coincidir com backgroundImage do separador acima do grafico, eixo90deg/centro#72ffc0 e borda1px. Criterios geometricos tolerancia1px; cobertura anterior integralmente mantida.

Base mantida437 unitarios+494 E2E=931. node --check aprovado nos7 arquivos de testes alterados durante ciclo local, incluindo arquivo E2E novo nao rastreado: tests/calendario-painel.test.cjs, tests/e2e/calendario-flutuante.spec.cjs, tests/e2e/financeiro-integridade.spec.cjs, tests/financeiro-formulario.test.cjs, tests/financeiro-renderizadores.test.cjs, tests/financeiro-resumo.test.cjs e tests/formulario-generico.test.cjs. git diff --check sem erros. Nao executados CHECK/unitarios/E2E/sync/build/commit/push/deploy/merge. Producao/CSS/snapshots/evidencias anteriores intocados nesta etapa. Aguardar CHECK integral, E2E integral e consolidacao dos resultados pelo operador antes de fechar CPD-07.

### Ressalvas ativas com aceite formal do proprietario
Somente CAL-02.3 Mobile-360 e Mobile-390: overlay permanece aberto no teste apos gesto vertical/toque no backdrop. Funcao aprovada no Android fisico, inclusive gravacao com toques visiveis. CAL-04.3.6 unificou gesto/toque na mesma sessao CDP sem eliminar divergencias; ultima evidencia test-evidence/cal-04-3-6-3a3f0f4dc8c24d6395226b0770174fd9. Causa tecnica inconclusiva. Aceite formal informado nesta solicitacao, nao testes aprovados; preservar testes completos sem retries/desativacao/enfraquecimento. CAL-02.2 Mobile360/390 resolvida e aprovada conforme operador, nao ressalva ativa. Historicos/aceites de outros ciclos preservados, sem extensao automatica a falhas novas. Nenhuma reabertura CAL-02.3 nesta etapa.

### OBS-01 - Decisao de planejamento
Observabilidade, diagnostico e manutencao em producao e prioridade obrigatoria antes do lancamento comercial. Escopo canonico registrado em [FUT-IA-01](FUT-IA-01.md#obs-01---observabilidade-diagnostico-e-manutencao-em-producao). Avaliar infraestrutura existente antes de definir dependencias/servicos. Nenhuma implementacao OBS-01 autorizada ou executada no CPD-07.

DF3 atual PRE/POS/consumo/contexto/volumes indisponiveis, sem inventar metricas ou reutilizar leitura antiga como atual. GPT6.1 Baixo solicitado, efetivo nao confirmado. Cobertura preparada ainda depende da execucao e analise do operador; nenhuma aprovacao de cenarios novos inferida da sintaxe.

## CPD-07 - Homologacao final - 19/12/2026

Homologacao tecnica e fisica aprovada pelo proprietario.

- CHECK: 437/437.
- E2E direcionado: 38/38.
- E2E integral: 485/494.
- Estudo, repeticao isolada: 3/3.
- Painel de valores, revalidacao: 4/4.
- Meus Planos Financeiro, revalidacao: 2/2.
- E2E consolidado: 492/494.
- Total consolidado: 929/931 (99,79%).
- Android fisico final: 12/12.
- APK reconstruido e atualizado.
- 12 snapshots revisados e aprovados durante o ciclo.

Resultado consolidado entre execucoes, sem duplicar casos.

Ressalvas formalmente aceitas:
CAL-02.3 Mobile-360 e Mobile-390.
Fechamento do overlay apos gesto vertical e toque externo.
Comportamento aprovado no Android fisico.
Causa tecnica inconclusiva. Testes preservados.

Estudo MOB-04.9.1 Mobile-360:
Recorrencia da divergencia de rolagem de 379px.
Revalidacao isolada 3/3 e homologacao fisica aprovada.
Causa inconclusiva, sem declarar correcao definitiva.

OBS-01 permanece obrigatoria antes do lancamento comercial.
Nenhuma implementacao OBS-01 realizada neste ciclo.

Branch feat/android-apk.
Merge adiado.
Homologacao concluida, aguardando commit e push.

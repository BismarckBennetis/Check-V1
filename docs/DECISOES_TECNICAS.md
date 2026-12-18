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

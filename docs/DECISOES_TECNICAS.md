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

## CPD-08.1 - Ajuste tipografico Financeiro - 19/12/2026

Base local e05d3b5, branch feat/android-apk; nao publicado. mobile.css: seletor existente .card-financeiro .financeiro-acoes .botao-comprovantes > span:not(.comprovantes-reflexo), compartilhado pelos dois botoes conforme HTML: 14px para 16px. Somente font-size alterado. SVGs, geometria declarada, peso, estados, eventos, MOB-04 e mecanismo de ampliacao intocados. Impacto visual baixo e localizado; cortes e geometria efetiva aguardam homologacao do proprietario em Mobile-360/390, escala padrao e ampliacao existente. Somente git diff --check; sem CHECK, Playwright, testes novos, snapshots, Android sync/build ou commit/push/merge.

DF3 nova linha de base: pre/pos X/Y/Z, capacidade/crescimento do contexto, consumo 5h/semanal e logs em bytes indisponiveis. GPT-6.1 Baixo solicitado, modelo/effort efetivos nao confirmados. INPUT estimado 11000 tokens, OUTPUT visivel estimado 1500 incluindo comandos, proporcao 0,136; estimativa manual aproximada por volume textual, nao tokenizer/faturamento. Logs nao somados. Um ajuste implementado, homologacao pendente; retrabalho: primeira tentativa de substituicao abortada sem escrita por diferenca de quebra de linha, seguida de correspondencia unica. AT-01, Modelo Hibrido Adaptativo e evidencias preservados.

## CPD-08.2 - Extrato opcao 12 Consulta Financeira - 19/12/2026

Base e05d3b5, branch feat/android-apk; implementacao local nao publicada. index.html: SVG unico do button.botao-comprovantes.botao-extrato substituido pelo codigo-base opcao 12: documento com tres linhas, lupa circular inferior direita e cabo diagonal. viewBox 24x24 para 26x26, stroke-width 1.7 para 1.35, focusable=false acrescentado; classe icone-comprovantes, fill=none, currentColor, extremidades arredondadas e aria-hidden preservados. Opcao 10 nao encontrada localmente; opcao 12 e a unica implementacao desta etapa e substitui a autorizacao anterior.

CSS direto revisado: sem sobrescrita conflitante de fill/stroke identificada; caixa mobile existente 18x22px e alinhamento flex preservados, nenhum CSS alterado. Comprovantes, estado disabled, texto Extrato, eventos e demais componentes intocados. CPD-08.1 preservado em 16px e homologado conforme declaracao do proprietario nesta autorizacao. Impacto visual baixo e localizado. Apenas git diff --check como validacao; sem CHECK, Playwright, Android sync/build, testes novos, snapshots, commit/push/merge. Fidelidade percebida, centralizacao, cortes e sobreposicao aguardam homologacao do proprietario em Mobile-360/390.

DF3 nova linha de base CPD-08.2: X/Y/Z pre e pos, capacidade/crescimento de contexto, INPUT estimado, OUTPUT visivel estimado incluindo comandos, proporcao OUTPUT/INPUT, logs em bytes e consumo observado 5h/semanal indisponiveis; sem metodo quantitativo confiavel nesta etapa, campos numericos vazios. GPT-6.1 Baixo solicitado, configuracao efetiva nao confirmada. Um SVG substituido, nao homologado; nenhum retrabalho identificado nesta etapa. Historico, evidencias, AT-01 e Modelo Hibrido Adaptativo preservados.

## CPD-08.2.1 - Equilibrio visual do icone Extrato - 19/12/2026

Base informada e05d3b5, branch feat/android-apk; alteracao local nao publicada. Seletor confirmado pelo HTML: .card-financeiro .financeiro-acoes .botao-extrato > svg.icone-comprovantes. Regra especifica adicionada ao bloco mobile existente max-width:652px em mobile.css: scale:1.35 e transform-origin:center. Aumento linear visual de 35%, sem alterar caixa de layout 18x22px ou posicionamento do texto. Nenhuma escala anterior identificada para o SVG; transform:translateY(-50%) antigo e neutralizado pela regra posterior transform:none existente, preservada. Sem conflito cumulativo identificado na revisao CSS direta.

index.html intocado nesta etapa; opcao12, viewBox26x26, stroke1.35, fonte16px CPD-08.1 homologada, Comprovantes e disabled preservados. CPD-08.2 preservado sem inferir nova homologacao. Impacto visual baixo e localizado; equilibrio percebido, centralizacao, cortes e sobreposicao aguardam homologacao do proprietario Mobile-360/390. Validacao exclusiva git diff --check; sem CHECK, Playwright, Android sync/build, novos testes, snapshots, commit/push/merge.

DF3 nova linha de base: pre/pos X/Y/Z, capacidade/crescimento de contexto, consumo observado 5h/semanal, INPUT/OUTPUT visivel estimados incluindo comandos, proporcao e logs em bytes indisponiveis; campos numericos vazios por ausencia de metodo quantitativo confiavel. GPT-6.1 Baixo solicitado, configuracao efetiva nao confirmada. Um ajuste visual implementado, homologacao pendente; nenhum retrabalho identificado. Historico, evidencias, AT-01 e Modelo Hibrido Adaptativo preservados.

## CPD-08.3 - Interface unificada de Comprovantes - 19/12/2026

Implementacao local nao publicada. financeiro/comprovantes.js cria uma unica instancia dialog, chamada pelos dois acessos de script.js; index.html carrega o modulo. Origem explicita inicio/meus-planos, sem alterar pagina ativa, storage, historico ou DOM do painel de origem. Fechar restaura onlyReceipts/aria-pressed anterior e foco sem scroll. Pilha existente de dialogos em android-back.js atende retorno, sem segundo gerenciador; mobile.js intocado. Calendario e select nativos sobrepostos consomem fechamento prioritario pelo sistema; validar fisicamente.

Reuso: CheckApp.elemento/dataISO, manager.config.filterRecords/sort (consulta mensal e ordem anteriores preservadas), definirFiltroComprovantes, criarLinkComprovante e validacao de PDF/JPEG/PNG/WebP em financeiro/renderizadores.js. Nova linha visual unica neste renderizador, sem cartoes ou regras financeiras; cabecalho de data por registro sem novo agrupamento. Links continuam com download existente; nao introduz novo visualizador. Sem dados ficticios em producao. Leitura de dados apenas ao abrir, erro visivel sem alterar persistencia. Calendario input date/showPicker igual a consulta financeira existente e sprite icone-calendario-confirmacao; data civil local formatada sem UTC, sem HOJE nem segundo icone. Selecao inicial Mais recentes, quatro opcoes nativas exatas, sem efeito na consulta/ordem. Todos/Receitas/Despesas apenas estrutura visual MOB-04 com tokens verde/vermelho, sem filtragem ou estado funcional novo. Preferencias apenas em memoria da instancia, sem persistencia.

CPD-08.1 fonte16px e Extrato opcao12/escala manual1.25 preservados. Escopo CSS ate652px, superficie continua com rolagem interna sem scroll snap. Impacto medio: novo fluxo de interface, sem alteracao financeira. Pendente homologacao Mobile360/390, longos nomes/valores, arquivos reais, retorno Android, selecao de dias/meses/anos e rolagem do seletor nativo. Tests/e2e/financeiro.spec.cjs ampliado para dois acessos, instancia unica, retorno, calendario via stub de showPicker e mudanca civil, quatro opcoes, ausencia de efeitos sobre dados e filtro mensal, largura e repeticao de abertura. financeiro-integridade.spec.cjs adaptado ao dialogo preservando assertions de aria e link real. Navegacao interna do picker/rolagem nativa nao automatizada nem declarada coberta por stub; validacao manual obrigatoria. Nenhum teste/CHECK/sintaxe/build/sync/snapshot executado; proibicao especifica do operador prevalece sobre CHECK habitual apos JS. Somente git diff --check ao concluir. Sem commit/push.

DF3 nova linha de base: GPT6.1 Medio solicitado por excecao, modelo/effort efetivos nao confirmados. X/Y/Z pre/pos, capacidade/crescimento de contexto, consumo5h/semanal, INPUT/OUTPUT visivel estimados incluindo comandos e proporcao indisponiveis, sem metodo quantitativo confiavel; logs em bytes nao mensurados e nao convertidos/somados. Um objetivo implementado sem homologacao; retrabalho nao mensurado. Evidencias anteriores, AT-01 e Modelo Hibrido Adaptativo preservados. Nao inferir aprovacao dos testes anteriores para este fluxo novo.
## CPD-08.3.1 - Refinamento visual Comprovantes - 19/12/2026

Seis ajustes exclusivamente mobile em mobile.css, sem JS/HTML de producao: R01 reutiliza o grupo FIN-17.1 das fichas (largura min360px/viewport-32px, bordas14px, gradiente, sombra e backdrop), altura85dvh limitada por viewport/safe areas, padding14x12, flex e listagem interna. R02 data/ordenacao compartilham superficie continua com acabamento dos campos de cadastro (#09110d, borda rgba73/223/121 e raio10), sem wrapper novo; sequencia e superficie continua de registros preservadas. R03 icone documental esmeralda #41ed86 sem trocar SVG ou dimensoes. R04 Voltar44x44 com acabamento MOB04 em pseudo-elemento38x38, seta verde, titulo centralizado com colunas laterais simetricas; evento intacto. R05 Segoe UI, Arial, sans-serif global e heranca nos controles, sem novos tamanhos/pesos. R06 gradiente homologado extraido para --ci-divisoria-esmeralda e reutilizado na declaracao FIN17.1, cabecalho, linhas cronologicas e bordas dos registros, sem mudar posicao/espessura; barras verticais intocadas. Nao ha divisorias existentes nos controles/rodape nesta estrutura, portanto nao adicionadas, conforme proibicao de novas linhas.

Instancia financeiro/comprovantes.js, calendario, quatro opcoes, interacoes e regras CPD08.3 preservados; pendencia do acesso Meus Planos explicitamente intocada. Fonte16px e Extrato escala manual1.25 preservados. Tests/e2e/financeiro.spec.cjs: assertions incrementais no cenario existente para centro horizontal/vertical, altura85%, margens, titulo central, toque44px, limites lista/cabecalho/rodape, overflow interno e familias dos controles; interacoes anteriores mantidas. Nao executados CHECK/E2E/sintaxe/build/sync nem snapshots/commit/push. Validacao somente git diff --check. Risco residual: texto ampliado, safe areas fisicas, lista extensa, picker e equilibrio visual aguardam homologacao fisica Mobile360x800 e390x844; sem declaracao de aprovacao automatica.

DF3 nova linha de base CPD08.3.1: PRE11/2 informado pelo operador, registrado como X11/Y2 sem inferir Z ou equivalencia com tokenizer/faturamento. POS X/Y/Z, capacidade/crescimento de contexto, consumo5h/semanal separados, INPUT/OUTPUT visivel incluindo comandos, proporcao e logs bytes indisponiveis; estimativas numericas vazias por falta de metodo quantitativo confiavel. GPT6.1 Baixo solicitado, configuracao efetiva nao confirmada. Seis ajustes implementados nao homologados; retrabalho nao mensurado. Historico/evidencias, AT01 e Modelo Hibrido Adaptativo preservados; codigo apenas local nao publicado.
## CPD-08.3.2 - Correcoes visuais - 19/12/2026

CPD08.3.1: homologacao fisica parcial5/10, DF3 POS13/2, consumo observado +2pp/0pp informado pelo operador; sem homologacao integral. CPD08.3.2 PRE13/2 informado, POS e demais metricas indisponiveis. Baixo solicitado, configuracao efetiva nao confirmada. INPUT/OUTPUT incluindo comandos, proporcao, contexto/capacidade e logs bytes indisponiveis sem metodo confiavel; nao convertidos nem somados.

Cor branca: SVG clonado possui stroke=#ffffff nos paths/circle e fill=#ffffff no texto $, independentes de color herdado. CSS especifico apenas nos filhos diretos marcados com esses atributos usa currentColor, preservando fill=none. Voltar: pseudo anterior sem border-box com borda e inset3 gerava superficie diferente do tamanho nominal; raio19 e glifo textual dependente da fonte favoreciam aparencia deformada. Causa visual Android nao medida em runtime; corrigida geometria explicita44x44, pseudo36x36 border-box/inset4/raio9, seta SVG simetrica20x20 no mesmo botao, sem trocar listener. CSS restrito Comprovantes, controles compactados por padding8/6 e select32px/raio12, externo13px sem altura total fixa. Listagem, janela85dvh, regras compartilhadas FIN17.1/MOB04/divisoria e acesso Meus Planos intocados. Arquivos mobile.css, financeiro/comprovantes.js (somente markup da seta), tests/e2e/financeiro.spec.cjs (assertions existentes ampliadas). Sem testes/CHECK/build/sync/snapshots/commit/push; somente diff --check. Rolagem extensa, ampliacao tipografica, area nativa do select e geometria fisica Android aguardam homologacao. Tres ajustes implementados nao homologados; retrabalho quantitativo indisponivel.
## CPD-08.3.3 - Hierarquia visual da ordenacao - 19/12/2026

Somente mobile.css nos seletores existentes .comprovantes-ordem e .comprovantes-ordem select. Rotulo e texto direto do label, sem seletor tipografico proprio: antes font-size/peso herdados (valor computado nao medido), agora14px/400. Container recebe justify-content:space-between (antes padrao normal), mantendo rotulo esquerdo e extremidade direita do select. Select antes flex:1, width:auto implicito e fonte/peso herdados por font:inherit; agora flex:0 1 44%, width44%, max-width100%, font-size11px e peso400 apos shorthand para evitar sobrescrita. Familia Segoe UI/Arial/sans-serif herdada preservada, sem limitar text-size-adjust. Altura32px, raio12px, padding0/12px, bordas, cores e seta nativa intocados. Sem altura total fixa adicional; data, estrutura, controles, JS/HTML e acesso Meus Planos intocados. Assertions existentes32px/12px e familia continuam compativeis, sem novo caso ou alteracao de teste.

Validacao somente git diff --check; sem CHECK/E2E/build/sync/commit/push/snapshots. Legibilidade das quatro opcoes, ausencia de cortes e ampliacao tipografica aguardam homologacao fisica Mobile360/390; nao afirmar verificacao runtime sem execucao. Impacto visual baixo e localizado, implementacao local nao publicada.

DF3: CPD08.3.2 POS14/2, consumo observado +1pp/0pp informados pelo operador, sem homologacao integral. CPD08.3.3 PRE14/2 informado, POS/Z/capacidade/crescimento contexto e consumo5h/semanal separado indisponiveis. GPT6.1 Baixo solicitado, modelo/effort efetivos nao confirmados. INPUT/OUTPUT visivel incluindo comandos, proporcao e logs bytes indisponiveis sem metodo quantitativo confiavel; campos numericos nao inventados. Um objetivo implementado nao homologado; retrabalho nao mensurado. Historico/evidencias preservados.
## CPD-08.3.4 - Guardar e controles

Alteracoes locais mobile em financeiro/comprovantes.js, mobile.css e tests/e2e/financeiro.spec.cjs. Guardar imediatamente apos Despesas, SVG-base do operador (nao encontrado equivalente na busca dirigida), branco14px, disabled sem listener/acao e sem semantica de filtro. Select acrescenta adicionados/Adicionados ao final preservando quatro valores e inicial recentes; somente selecao visual, sem regra de ordenacao.

Seletores existentes .comprovantes-tipos e button: grid4 colunas iguais/gap5px, fonte11px/500 herdando Segoe UI, raio8px, conjunto central com gap4px. Acabamento anterior transferido para unico pseudo-elemento por botao com tokens MOB04, verde/vermelho preservados, superficie nominal36px dentro de area minima44px. Sem altura fixa total: texto ampliado pode aumentar superficie para evitar cortes. Guardar disabled mantem opacity1 e verde. Janela85dvh, data/ordenacao44%/11px/32px/12px, retorno, icone, listagem, persistencia, fonte16px e Extrato1.25 intocados; acesso Meus Planos fora de escopo. Assertions existentes ampliadas: sequencia4, disabled/SVG, geometria e sequencia5/inicial/Adicionados; assertions de dados persistidos e ordem mantidas. Sem execucao de testes/CHECK/build/sync/snapshots/commit/push; somente git diff --check. Legibilidade fisica360/390 e ampliacao tipografica pendentes, nao homologadas.

DF3: ultima leitura confirmada14/2 de CPD08.3.2, nao reutilizada como PRE medido desta etapa. POS08.3.3 e PRE/POS08.3.4 indisponiveis. Baixo solicitado nao confirmado. INPUT/OUTPUT visivel incluindo comandos, proporcao, contexto/capacidade/crescimento, consumo e logs bytes indisponiveis sem metodo quantitativo confiavel. Um objetivo implementado nao homologado; retrabalho nao mensurado. Historico preservado.
## CPD-08.3.5 - Seletor personalizado

Arquivos financeiro/comprovantes.js, mobile.css e tests/e2e/financeiro.spec.cjs. Select original hidden/aria-hidden/tabindex-1 conserva opcoes/valores e e fonte unica: lista gerada uma vez, sincronizada por change unico por selecao alterada, atualizando estado existente sem consulta/sort/persistencia. Label estrutural convertido em div para nao ativar select oculto; combobox nomeado, listbox/option com IDs, expanded/selected/activedescendant, teclado setas/Enter/Espaco/Escape/Tab e foco. Estado de selecao em memoria entre aberturas preservado. Guardar e demais controles intocados.

Campo44%/32px minimo/11px400/raio12, popup absoluto sobreposto mesma largura, acima quando necessario, max-height no espaco da janela com scroll. ResizeObserver local unico acompanha viewport/texto, sem listener global ou temporarios. Fechamento por toque/foco externo; Voltar excluido desse fechamento antecipado para consumir somente lista no proprio click. cancel preventDefault integra Android existente sem modificar android-back.js ou historico; close limpa abertura sem roubar foco. Listeners instalados somente na criacao unica. Cores homologadas, divisorias token com opacidade25%, transicoes160ms com display allow-discrete/starting-style, reduced-motion sem transicoes; WebView sem suporte discrete pode fechar instantaneamente, sem bloquear interacao.

Teste existente adaptado ao combobox visivel e estado interno, cinco opcoes, selecao de todas, teclado/cancel/toque externo/Tab e assertions anteriores de dados/persistencia. Sem execucao de CHECK/E2E/build/sync/snapshots/commit/push; somente diff --check. Homologacao fisica Mobile360/390, zoom/ampliacao, reduced-motion, limites do popup, leitores de tela e retorno Android reais pendentes. Acesso Meus Planos intocado; nao declarar testes preparados como aprovados.

DF3 conjunto CPD08.3.3 e .4: referencia14/2, POS acumulado17/3, consumo observado+3pp/+1pp informado pelo operador; consumos individuais indisponiveis, nao atribuidos separadamente. CPD08.3.5 PRE17/3 informado; POS/Z/contexto/capacidade/crescimento e consumo5h/semanal separado indisponiveis. GPT6.1 Baixo solicitado nao confirmado. INPUT/OUTPUT visivel incluindo comandos, proporcao e logs bytes indisponiveis sem metodo quantitativo confiavel; nao convertidos/somados. Um objetivo implementado nao homologado; retrabalho nao mensurado.
## CPD-08.3.6 - Refinamento dos quatro botoes

Somente mobile.css no bloco existente CPD08.3.4: .comprovantes-tipos gap5 para8px, quatro colunas iguais preservadas; button fonte11 para12px, raio8 para11px; button::before inset4 para3px vertical e raio8 para11px, superficie nominal36 para38px em toque minimo44px. Demais propriedades, peso500, SVG Guardar14px branco, disabled sem listener, tokens MOB04 e cores intocados. Sem altura total fixa; ampliacao tipografica pode aumentar altura. JS e seletor CPD08.3.5 intocados. Teste existente altera somente assertions superficie38/raio11/gap minimo7, preservando largura igual/ordem/disabled e toque44.

Conferencia estatica de Guardar: sem safe areas laterais, largura da janela328px em360 e358px em390; descontando bordas2/padding24/gaps24, colunas69.5px/77px, conteudo63.5px/71px apos padding horizontal6. Icone14+gap4 deixam45.5px/53px para texto12px. Sem medida runtime de glifos; legibilidade/cortes continuam dependentes da homologacao fisica. Nao reduzir fonte ou declarar aprovacao fisica. Escopo Mobile360x800/390x844. Impacto isolado N1; E2E isolado dispensado pelo operador, validacao acumulada obrigatoria. Somente git diff --check; sem CHECK/E2E/build/sync/snapshots/commit/push.

DF3 CPD08.3.5 PRE17/3 POS18/3 consumo observado+1pp/+0pp conforme operador, sem inferir homologacao. CPD08.3.6 PRE18/3; estimativa do operador+1-2pp/+0-1pp, nao consumo medido nem contagem de tokenizer/faturamento; POS indisponivel. Modelo GPT6.1 Baixo solicitado, configuracao efetiva nao confirmada. Z, capacidade/crescimento contexto, INPUT/OUTPUT visivel estimados incluindo comandos, proporcao e logs bytes indisponiveis sem metodo confiavel. Um refinamento implementado nao homologado; retrabalho nao mensurado. Historico e evidencias preservados.
## CPD-08.3.7 - Correcao tecnica acumulada

Resultados anteriores informados pelo operador: Android30/30 (visual CPD08.3 ate.6 preservado), CHECK436/437 e E2E direcionado40/44; nao sao resultados desta correcao. F01 teste/fixture: createRealPanel nao injetava escopo.CheckComprovantes requerido pelo handler mobile. Fixture agora injeta espiao de abrir(manager,origem), sem simular implementacao de producao; teste separa chamadas definirFiltroComprovantes(true/false) e ARIA da delegacao abrir(manager,meus-planos), sem restaurar toggle antigo. F02 teste desatualizado: estados visuais mobile e filtro capturava painel antigo e clicava botao bloqueado pelo modal. Fluxos vazio/preenchido agora usam dialogo real/data-origem, linhas elegiveis e links dentro dele, fechando com data-voltar e verificando ARIA anterior false confirmado neste cenario; verificacoes de integridade de storage e registros mantidas.

F03 producao: opcoes div nao focaveis recebiam pointerdown padrao; transferencia de foco ao dialogo podia disparar focusin externo (!caixa.contains(target)) e hidden antes do click. Correcao localizada em instalarOrdenacao: preventDefault no pointerdown da opcao preserva foco no gatilho, click reutiliza confirmar existente, atualiza select e dispara change unico quando alterado antes de fechar. Sem segunda fonte, listener global, alteracao CSS ou layout. Mecanismo identificado estaticamente, reproducao/runtime e resolucao das falhas dependem dos testes do operador. Teste existente financeiro.spec acrescenta assertions de rotulo, aria-selected e expanded apos cada selecao, mantendo teclado/Escape/retorno/retencao/dados.

Arquivos: financeiro/comprovantes.js, tests/formulario-generico.test.cjs, tests/e2e/comprovantes.spec.cjs, tests/e2e/financeiro.spec.cjs e documentos de acompanhamento. Snapshots sem atualizacao/exclusao/aprovacao automatica. Referencias comprovantes-lista-vazia-filtro-ativo.png, comprovantes-despesa-disponivel.png, comprovantes-despesa-indisponivel.png e comprovantes-receita-disponivel.png em Mobile360/390 requerem revisao visual por mudanca semantica do alvo para ficha/linhas atuais. Filtro-ativo e filtro-desativado mantem capturas de evidencia sem referencia comparativa neste teste. Nenhuma evidencia anterior removida.

Validacao somente git diff --check. Sem CHECK/E2E/build/sync/snapshots/commit/push. Nao declarar homologacao ou regressao resolvida antes de reexecucao. DF3 CPD08.3.6 PRE18/3 POS19/3 +1pp/0pp informado; CPD08.3.7 PRE19/3, estimativa operador+3-6pp/0-1pp nao medida, POS indisponivel. Baixo solicitado nao confirmado. INPUT/OUTPUT incluindo comandos, proporcao, contexto/capacidade/crescimento e logs bytes indisponiveis sem metodo confiavel. Tres grupos tratados, aprovacao pendente; retrabalho nao mensurado.

## CPD-08.4 - Comprovante no cadastro de despesas - 20/12/2026
CPD-08.3.7 homologada pelo operador: CHECK 437/437; E2E direcionado consolidado 44/44; total automatizado 481/481; snapshots 8/8 revisados e aprovados; fisico 8/8 apos correcao e anterior 30/30. DF3 PRE19/3 POS22/3, consumo +3pp/0pp; nenhuma nova ressalva.
Causa: formulario proprio em financeiro/formulario.js nao usava criarCampo de script.js. Dependencias criarCampo/lerArquivoComprovante injetadas; mesmo DOM fin13-anexo e regras CSS de comprovante compartilhadas por :is, sem segunda implementacao visual. Ordem dos demais campos preservada. Snapshot Object.freeze dos valores e identidade/arquivo capturados antes do await; token de operacao, bloqueio duplicado, fase persistencia e finally liberam tentativa. Cancelar/cancel nativo Android invalidam operacao e limpam arquivo; callback obsoleto nao grava nem limpa operacao nova. Edicao preserva comprovante anterior quando nenhum novo arquivo e escolhido; substituicao usa mesmo esquema. X remove apenas arquivo selecionado nesta etapa.
Nao localizada regra de associacao a parcelas: novo anexo parcelado bloqueia salvamento com mensagem; sem anexo fluxo parcelado original preservado. Mensal/avista aceitam anexo sem marcar pago. Totais, prioridade, vencimento, geracao, armazenamento e elegibilidade Boolean(comprovante) && (tipo === receita || pago) intactos; renderizadores/comprovantes sem mudancas nesta etapa.
Unitarios existentes ampliados para sucesso, erros, nova tentativa, cancelamento tardio e bloqueio parcelado; E2E integridade ampliado para ordem, substituicao, remocao, sem arquivo, cancel/back e rejeicoes. Cobertura anterior de receitas/elegibilidade reutilizada; Android real e ampliacao tipografica dependem do operador. Nenhum snapshot atualizado; formulario-financeiro-aberto Mobile360/390 pode exigir revisao manual. Evidencias anteriores preservadas; nenhuma execucao Playwright pelo agente.
DF3 PRE22/3/Z indisponivel; estimativa operador +3-5pp/+0-1pp; POS e consumo efetivo indisponiveis. GPT-6.1 Baixo solicitado, configuracao efetiva nao verificavel. INPUT/OUTPUT incluindo comandos e proporcao indisponiveis sem estimativa confiavel; capacidade/contexto/crescimento, logs bytes e retrabalho indisponiveis, sem conversao bytes/tokens. Objetivo localizado implementado, homologacao pendente. Restricao expressa desta etapa prevalece sobre npm run check: somente git diff --check como validacao final.

Comando preparado para o operador (nao executado):
```powershell
$runCpd084 = "test-evidence/cpd-08.4-" + [guid]::NewGuid().ToString("N")
New-Item -ItemType Directory -Path $runCpd084 | Out-Null
$env:PLAYWRIGHT_JSON_OUTPUT_NAME = "$runCpd084/report.json"
npx.cmd playwright test tests/e2e/financeiro-integridade.spec.cjs tests/e2e/comprovantes.spec.cjs --project=Mobile-360 --project=Mobile-390 --output="$runCpd084/artifacts" --reporter=json
```
CHECK separado pelo operador: `npm.cmd run check`. Nao atualizar snapshots automaticamente.

Revisao final: diff --check inicial apontou whitespace em mobile.css linhas12074/12308, removido sem efeito visual. Git tambem sinalizou arquivos Android fora desta etapa; preservados, sem build/sync pelo agente. Reexecucao de diff --check registrada no retorno da tarefa.


## CPD-08.5 - Correcao da invariante - 20/12/2026
Regra CPD08.4 de despesa pendente com anexo revogada. Novo cadastro nao parcelado: sem anexo pendente, com anexo valido pago na mesma operacao. Edicao pendente rejeita novo arquivo fora do pagamento; paga permite adicionar/substituir/remover sem mudar pago. Parcelado continua sem associacao coletiva, usando fluxo existente sem mudar geracao.
Protecao nao visual em validarIntegridadeDespesas, chamada por salvarColecao e definirMetadado (ambos caminhos de escrita do envelope). Estado invalido bloqueia escrita com IDs e mensagem de decisao do proprietario; leitura legada preservada, sem migracao automatica. As duas acoes alternar-pagamento (Inicio e Meus Planos) confirmam somente reversao de paga com arquivo e persistem pago:false/comprovante:null juntos. Recusar confirmacao nao grava nem pede confirmacao adicional. Nao ha pop-up novo de pagamento na base local; nenhum comportamento adicional presumido de um prompt CPD08.5 nao fornecido. Dados reais do dispositivo nao inspecionados: quantidade de legados desconhecida.
Builder existente atualizado para X temporario tambem na edicao paga da despesa, sem segunda implementacao; receitas mantidas. Tests/check-data adiciona bloqueio CRUD, reversao atomica e legado preservado. Unitarios/formulario e E2E financeiro-integridade adaptam expectativa de cadastro com arquivo para paga e cobrem edicao/reversao. Nenhum teste executado; apenas git diff --check. CHECK/E2E mobile e homologacao fisica pelo operador obrigatorios; snapshots nao alterados.
DF3 nova baseline: consumo atual nao informado, ultima leitura22/3 CPD08.4 nao reutilizada como medicao atual. POS/Z/contexto/capacidade/logs/crescimento/retrabalho indisponiveis; configuracao efetiva de modelo/effort nao confirmada. Estimativa manual de volume (nao tokenizer/faturamento): INPUT 8-14 mil tokens, OUTPUT visivel incluindo comandos 4-7 mil, proporcao estimada 0.29-0.88; baseada em extensao textual aproximada, sem somar logs como OUTPUT.


## CPD-08.5.1 - Pagamento e comprovantes individuais - 20/12/2026
CPD08.5 corrigido pelo operador: PRE5/14 POS9/15, +4pp/+1pp, implementacao parcial e homologacao pendente. CPD08.5.1 PRE9/15; estimativa operador+6-10pp/+1-2pp, SOL GPT-6.1 Medio solicitado (configuracao efetiva nao confirmada), triagem7.4, impactoN3; POS indisponivel.
F01/F03: financeiroFormulario.alternarPagamento centraliza os dois handlers em script.js. Dialogo proprio reutiliza superficie/backdrop FIN17.5 e classes de titulo/botoes, com clipe verde/upload e confirmacao vermelha. Pendente abre escolha sem escrever: Nao atualiza somente ID alvo com pago:true/comprovante:null; Anexar fecha escolha e abre editarDespesaFinanceira existente. Paga sem arquivo reverte diretamente; com arquivo exige Confirmar personalizado e uma atualizacao pago:false/comprovante:null. Escape/cancel nao grava. Comparacao de estado pago e nome/tipo/dados impede confirmacao obsoleta. Legado pendente com arquivo mostra ID em dialogo e interrompe somente essa acao, sem expor conteudo.
F02: manager.financeiroContextoPagamento Object.freeze nao persistido; Salvar vira Pagar e somente arquivo e botoes ficam ativos. Valores, tipo, quantidade, vencimento, descricao e prioridade bloqueados. Pagar captura identidade/arquivo, exige leitor compartilhado valido, verifica token e contexto depois do await, rel? estado atual e atualiza exclusivamente pago/comprovante; nao insere registros nem gera parcelas. Cadastro parcelado orienta Anexe o comprovante individualmente ao pagar cada parcela. Edicao convencional paga pode trocar comprovante inclusive de parcela; pendente permanece restrita ao contexto de pagamento. Campo compartilhado reposicionado depois da montagem final da linha tipo/data e antes de Descricao, corrigindo a ordem DOM anterior.
Cancelamento: invalida manager.financeiroOperacao antes de limpar contexto/arquivo, restaura Salvar e campos; callback antigo nao grava nem limpa operacao nova. close tambem limpa contexto, sem apagar contexto de dialogo reaberto. Retorno Android usa pilha/cancel existentes sem alterar android-back.js. Foco tenta gatilho original ou botao re-renderizado da conta visivel, sem scroll, historico artificial, timers ou listener global novo.
F04: validarIntegridadeDespesas compara campos normalizados por ID, incluindo nome/tipo/dados do arquivo, sem JSON dependente de ordem ou identidade de objeto. salvarColecao compara com lerColecao antes da escrita; definirMetadado valida registros inalterados. Nova inconsistencia ou mudanca de legado ainda inconsistente e rejeitada com IDs. Legado intocado pode acompanhar inclusao/atualizacao/remocao valida de outro registro ou metadados. API CheckData existente possui CRUD e metadados; nao foram encontrados caminhos dedicados de importacao/restauracao nesse contrato. Normalizacao e validacao de arquivos continuam existentes. Nao houve inspecao do storage real do aparelho; quantidade de legados desconhecida.
Garantia real: CheckData valida e serializa envelope antes de um setItem sincrono; pago/comprovante chegam juntos ao mesmo atualizar. Falha de setItem mantem valor anterior conforme contrato localStorage; nao ha transacao distribuida, sincronizacao Android ou atomicidade entre registros alegada. Erro de leitura/grava??o libera token e nova tentativa, mantendo dialogo/arquivo temporario quando aplicavel. Indicadores continuam derivados dos eventos existentes: pagamento apenas transfere Pendente/Pago, sem alterar saldo, despesa total ou demais parcelas.
Arquivos desta etapa: script.js, financeiro/formulario.js, mobile.css, tests/check-data.test.cjs, tests/financeiro-formulario.test.cjs, tests/e2e/financeiro-integridade.spec.cjs, tests/e2e/financeiro.spec.cjs e quatro documentos DF3. Renderizadores, comprovantes.js, Android, evidencias e snapshots nao alterados nesta etapa. Snapshots de formulario podem exigir revisao manual; nao atualizar automaticamente.
Previsao por declaracoes e expansoes dos casos adicionados (nao coletada/executada pelo runner): 14 novos unitarios (13 formulario +1 dados), 9 novos cenarios E2E x2 projetos =18 execucoes; total novo32. Casos anteriores adaptados de pagamento imediato/reversao nativa permanecem parte da regressao. Reutilizada cobertura de tipos/limite do leitor, fluxo financeiro e elegibilidade; nao se infere aprovacao desses numeros. cancel sintetico cobre contrato do gesto, nao homologacao fisica Android. Validacao final somente git diff --check; nenhuma execucao CHECK/E2E/build/sync/commit/push/merge pelo agente.
DF3 volume desta atividade: INPUT/OUTPUT visivel incluindo comandos e proporcao indisponiveis com confiabilidade suficiente para nova estimativa; estimativa anterior CPD08.5 nao reaproveitada como medicao. Logs bytes, contexto/capacidade/crescimento e retrabalho indisponiveis. Consumo PRE9/15 informado; POS e variacao reais aguardam operador. Nenhuma conversao bytes/tokens ou alegacao de faturamento.

Comandos preparados para o operador, nao executados:
```powershell
npm.cmd run check
$runCpd0851 = "test-evidence/cpd-08.5.1-" + [guid]::NewGuid().ToString("N")
New-Item -ItemType Directory -Path $runCpd0851 | Out-Null
$env:PLAYWRIGHT_JSON_OUTPUT_NAME = "$runCpd0851/report.json"
npx.cmd playwright test tests/e2e/financeiro-integridade.spec.cjs tests/e2e/financeiro.spec.cjs tests/e2e/comprovantes.spec.cjs --project=Mobile-360 --project=Mobile-390 --output="$runCpd0851/artifacts" --reporter=json
```

Consulta opcional de inconsistencias pelo operador, sem alterar dados nem expor arquivos: `CheckData.listar("financeiro").filter(r => r.tipo !== "receita" && r.pago !== true && Boolean(r.comprovante)).map(r => r.id)`. Registros reais nao inspecionados pelo agente.


## CPD-08.5.2 - Consolidacao funcional - 20/12/2026
CPD08.5.1 PRE9/15 POS18/16, +9pp/+1pp informado pelo operador, dentro da estimativa+6-10pp/+1-2pp. Implementacao local concluida e homologacao parcial interrompida:7 aprovados,9 reprovados,2 bloqueados,19 pendentes,total37. Nao extrapolar aprovacao.
CPD08.5.2 ultima leitura18/16; PRE efetivo nao confirmado, POS indisponivel; estimativa operador+7-12pp/+1-3pp, SOL GPT-6.1 Medio solicitado sem confirmacao da configuracao efetiva, triagem7.8,N3.
Reaproveitamento: financeiro/formulario.js, script.js e financeiro/renderizadores.js alterados incrementalmente; mobile.css ajusta cancelamento cinza/hidden e metadado discreto. Sem mudancas em financeiro/comprovantes.js, android-back.js, arquivos Android, snapshots ou evidencias nesta etapa. CheckData/invariante e leitura de legados da CPD08.5.1 preservados, sem migracao automatica.
Mudancas de requisito: popup passa a Anexar/Pagar com titulo Anexar Comprovante de Pagamento; Pagar direto grava pago:true/comprovante:null somente no ID selecionado. Contexto Pagar sem arquivo abre aviso Nao foi anexado comprovante com unico OK; Escape/cancel fecha somente aviso. Arquivo presente sempre passa pelo leitor, inclusive se invalido; invalidez nao e ausencia voluntaria. Novo cadastro nao parcelado atualiza texto/nome acessivel Salvar/Pagar ao change/X/tipo e so paga na confirmacao. Parcelado inicial continua recusando arquivo coletivo com mensagem orientativa. Edicao convencional paga continua Salvar.
Reversao substituida: cartoes pagos nao possuem alternar-pagamento, mantendo Paga, prioridade, Editar e Excluir. Edicao de despesa originalmente paga exibe Situacao Paga/Pendente temporaria. Selecionar Pendente desabilita input de arquivo sem apagar original nem flags; arquivo novo ja selecionado exige remocao ou retorno para Paga. Salvar pendente sem original grava direto; com original abre Desfazer pagamento / Ha comprovante, deseja excluir? / Confirmar vermelho / Cancelar cinza. Confirmacao recebe snapshot das demais alteracoes validas e faz uma unica atualizacao com pago:false/comprovante:null. X previo nao contorna confirmacao, pois verificacao usa original capturado, nao o estado visual. Cancelar aviso preserva ficha; cancelar ficha descarta tudo.
Defeito de bloqueio tratado: bloquearEstruturaPagamento captura disabled de todos os controles reais, incluindo input auxiliar de quantidade/Situacao, e inert dos grupos estruturais. Desabilita controles e grupos, guardas adicionais impedem abertura/submissao/reabertura do seletor de parcelas no contexto. Apenas comprovante/acoes ficam interativos; estados anteriores sao restaurados, nao forcados todos para enabled. Campo auxiliar fora da ficha tambem bloqueado. Validacao estrutural preparada; runtime/teclado/Android fisico dependem do operador.
Persistencia/concorrencia: capturarConta congela copia de valores e comprovante; contexto/estado de edicao ficam temporarios. revalidarConta compara campos e recibo por valores antes de atualizar, inclusive depois do await ou ao confirmar aviso. manager.financeiroOperacao continua sendo o unico token; save nao reentra com dialogo aberto; close/cancel invalida preparacao e limpa flags sem sobrescrever ficha reaberta. Falha de leitura/grava??o libera tentativa, preserva dados persistidos e arquivo temporario aplicavel. Avisos verificam ID/contexto e selecao pretendida. Uma atualizacao por acao, garantias reais do setItem localStorage, sem transacao entre registros alegada. Receita/legados/indicadores e elegibilidade existentes preservados. Conta legada tipo conta tambem usa formulario convencional compartilhado sem converter tipo indevidamente.
PARCELAS - limite comprovado por leitura dirigida: script.js normaliza somente tipoLancamento e quantidadeParcelas; financeiro/formulario.js chama CheckData.adicionar uma vez no cadastro. Nao ha indice ordinal, grupo/origem ou gerador de N competencias nesses caminhos. index.html carrega os modulos conhecidos, sem gerador inline identificado; mobile.js/financeiro-agenda.js nao fornecem esses metadados. Criar um gerador exigiria decidir valor por parcela vs total, distribuicao e datas, fora de uma simples identificacao. Pergunta enviada ao operador para indicar fonte; nenhuma resposta registrada nesta intervencao. Nao se criou numeroParcela/totalParcelas ou agrupamento ficticio. descreverParcela reutilizado em cartao/ficha exibe Parcela: posicao nao identificada e quantidade total comprovada; nunca calcula ordinal pela data do aparelho. Exibicao 3 de 5, indices para novas parcelas e teste de transicao ordinal entre meses/anos estao BLOQUEADOS por falta dessa fonte/definicao, nao declarados concluidos.
Refinamento visual: somente cancelamento cinza e identificacao discreta junto aos metadados; nenhum redesign de cartao. CPD08.6 reservado para redesign conforme referencia aprovada. Nova checklist nao gerada aqui; PROT-HOM-01 em AGENTS.md define identificador/local/pre-condicao/acao/resultado detalhado, sequencia/reuso, estados/observacoes/envio parcial/contadores e etapas expansiveis interativas. Os9 reprovados anteriores nao foram todos classificados como defeitos: esta consolidacao inclui mudancas de requisito, refinamento visual e correcao de bloqueio, exigindo nova verificacao.
Testes: formulario unitario adapta pagamento sem arquivo e reversao via edicao, preserva falha de leitura/escrita, duplo clique e callback tardio; mock de file input passa a limpar files ao value vazio, reproduzindo contrato DOM. Novos casos para rotulos, OK, cancelar aviso, X antes de reversao, retorno Paga, obsolescencia externa e controles auxiliares. Renderizadores remove somente expectativa de acao paga substituida, preservando demais assercoes; teste explicita que total conhecido nao autoriza inventar ordinal nem usar data atual. E2E integridade/financeiro adapta fluxos anteriores e acrescenta aviso OK/cancel/escape, bloqueios reais, invalidade distinta de ausencia e reversao X com edicao conjunta.
Previsao por declaracoes/expansoes estaticas, NAO coletada pelo runner:8 novos unitarios (7 formulario +1 renderizador),8 novos cenarios E2E x2 projetos=16 execucoes;24 novos casos/executacoes, alem dos anteriores adaptados. Testes de invariante/dados/receitas/indicadores existentes reutilizados. Nenhuma execucao CHECK/E2E/build/sync, nenhuma atualizacao de snapshots,commit,push ou merge pelo agente. Snapshot de cartao pago/formulario pode ser afetado; revisar manualmente antes de qualquer atualizacao autorizada. Dados reais do dispositivo e quantidade de legados nao inspecionados.
DF3 v2.7: INPUT/OUTPUT visivel incluindo comandos, proporcao, logs bytes, capacidade/contexto/crescimento liquido e retrabalho indisponiveis com metodo confiavel nesta atividade; nao confundir estimativa de consumo do operador com tokenizer/faturamento nem reaproveitar estimativas de volume anteriores. PRE efetivo/POS/consumo observado atuais aguardam operador; ultima leitura18/16 nao tratada como PRE confirmado.

Comandos preparados para o operador, nao executados:
```powershell
npm.cmd run check
$runCpd0852 = "test-evidence/cpd-08.5.2-" + [guid]::NewGuid().ToString("N")
New-Item -ItemType Directory -Path $runCpd0852 | Out-Null
$env:PLAYWRIGHT_JSON_OUTPUT_NAME = "$runCpd0852/report.json"
npx.cmd playwright test tests/e2e/financeiro-integridade.spec.cjs tests/e2e/financeiro.spec.cjs tests/e2e/comprovantes.spec.cjs --project=Mobile-360 --project=Mobile-390 --output="$runCpd0852/artifacts" --reporter=json
```


## CPD-08.5.3 - Geracao mensal independente - 20/12/2026
CPD08.5.2 corrigido pelo operador: PRE5/19 POS18/20, consumo+13pp/+1pp; estimativa+7-12pp/+1-3pp. Franquia5h ficou1pp acima do maximo previsto; semanal dentro da previsao. Implementacao parcial, ordinal nao concluido naquela etapa, homologacao pendente.
CPD08.5.3 ultima leitura18/20, PRE efetivo/POS atuais nao medidos; estimativa operador+8-14pp/+1-3pp, SOL GPT-6.1 Medio solicitado sem confirmacao efetiva, triagem8.4,N3.
Diagnostico dirigido: script.js normalizava tipoLancamento/quantidadeParcelas sem expandir serie; financeiro/formulario.js inseria um registro com CheckData.adicionar. financeiro/resumo.js filtra data.slice(0,7) e soma valorCentavos por registro; financeiro-agenda.js planeja registros por data exata, sem multiplicar por quantidade. Nenhum mecanismo mensal equivalente nesses caminhos: implementado somente CheckData.adicionarParcelamento(dados,dataCadastro). Resumo/agenda/calendario nao precisaram de alteracao.
Regras aprovadas: valor da entrada e o valor INDIVIDUAL em centavos inteiros, nunca dividido; N parcelas resultam N despesas desse valor. Data do primeiro vencimento usa ano/mes da data civil local do cadastro e dia do vencimento escolhido: antes/no dia, mes corrente; depois, mes seguinte. Mes/ano da data escolhida nao substitui essa regra. Datas validadas pelo dataValida existente; dias de cada mes calculados localmente ao meio-dia e formatados AAAA-MM-DD sem toISOString para vencimentos. Dia31 e ajustado para28/29/30 e preservado separadamente para voltar31. Timestamp de auditoria continua contrato ISO existente.
Estrutura efetiva: cada registro financeiro normalizado possui id individual pelo criarIdentificador existente, grupoParcelamentoId comum (ID do mesmo gerador, sem registro contabil adicional), numeroParcela1..N, quantidadeParcelasN, diaVencimentoOriginal, data propria, valorCentavos individual, titulo/descricao/prioritaria existentes, pago:false e comprovante:null. Normalizacao valida conjunto de metadados opcional e preserva-os em leitura/edicao. Quantidade segue minimo2 ja definido no produto; nao havia maximo comercial e nenhum foi criado. Limite tecnico impede ultrapassar ano9999, imposto pelo contrato de datas existente. Valor segue validacao monetaria existente; armazenamento e testado na escrita real, sem estimativa ficticia de capacidade.
Persistencia integral: novos registros e colecao pretendida sao normalizados em memoria antes de salvarColecao uma unica vez; IDs unicos conferidos contra registros/grupos existentes e dentro do lote, com erro antes de gravar se colidirem. Um setItem do envelope financeiro, mantendo metadados e evento existente uma vez apos sucesso. Erro de validacao/quota antes ou durante setItem nao grava parte da serie conforme contrato localStorage; nao ha transacao distribuida ou promessa alem dessa garantia. Excecao mantem ficha e libera tentativa. Nao ha loop de N chamadas adicionar. Invariante de despesas e excecao de legados intactos continuam em salvarColecao. Nao se cria recibo coletivo nem registro do valor total.
Formulario: injeta obterDataCadastro=obterDataCivilFinanceiro, separado da competencia navegada e da data-referencia do formulario. Captura essa data antes de operacao potencialmente assincrona; usa novo metodo exclusivamente para novo cadastro parcelado, sob manager.financeiroOperacao/fase persistencia existentes. Atualizar de parcela continua individual. Edicao de parcela com grupo bloqueia tipo/quantidade e controles auxiliares; normalizacao tambem rejeita mudanca/remocao de grupo,numero,total,dia original e tipoLancamento. Dados convencionais, inclusive vencimento/valor individual, continuam editaveis, sem propagar nem renumerar. Reabrir novo cadastro restaura controles. Reaproveitados snapshot imutavel, exclusividade, cancelamento e guarda de callback; nenhum segundo token ou timer.
Identificacao visual: descreverParcela usa numeroParcela e quantidadeParcelas validados com grupo comprovado, mostrando Parcela:3 de10 em metadados do cartao e campo informativo nas fichas existentes de edicao/pagamento. Alterar vencimento individual, pagar atrasado, excluir outra parcela ou mudar relogio nao renumera. Legado sem metadados permanece com posicao nao identificada e total conhecido, sem migracao/inferencia. CPD08.5.2 (Anexar/Pagar, aviso OK sem arquivo, comprovante individual e reversao via Situacao com confirmacao) preservada. Sem redesign ou CSS novo nesta etapa.
Indicadores: uma despesa por competencia significa valor individual somado uma vez naquele mes. Nao multiplicar por quantidade, nao lancar compra-total no primeiro mes, nao pagar por passagem do mes. Preservados saldo=receitas-despesas e despesas=pagas+pendentes; testes usam fonte resumo real e verificam transferencia apenas da parcela alvo. Prioridade, comprovante, exclusao e reversao continuam por ID.
Testes preparados:21 novos casos na suite CheckData (8 datas/limites mensais,7 entradas invalidas,6 de estrutura/escrita/quota/independencia/identidade/resumo/legados agrupados conforme declaracoes),1 formulario real geracao/duplo clique/edicao/retorno e1 ordinal em renderizadores. Previsao total23 novos unitarios. Um novo E2E consolidado em Mobile360/390 =2 execucoes, cobrindo criar serie, dezembro/janeiro, mes/ordinal/valor, pagamentos com/sem recibo, anexar na edicao paga, reverter com exclusao confirmada, outras parcelas intactas, indicadores e reload sem duplicacao. Previsao25 novos casos/execucoes, nao coletados nem executados pelo runner. Suites anteriores adaptadas onde exigiam uma unica despesa parcelada; cobertura legada mantida. Fixture de armazenamento permite falha controlada antes do setItem para comprovar ausencia de lote parcial, sem modificar producao para o teste.
Arquivos desta etapa: script.js (normalizarRegistro/adicionarParcelamento/API/injecao), financeiro/formulario.js (cadastro/edicao/guardas), financeiro/renderizadores.js (descreverParcela), tests/check-data.test.cjs, tests/financeiro-formulario.test.cjs, tests/financeiro-renderizadores.test.cjs, tests/e2e/financeiro-integridade.spec.cjs, tests/support/check-data-environment.cjs e quatro documentos. Nenhuma alteracao Android,Resumo,Agenda,Comprovantes,CSS,snapshots ou evidencias nesta etapa; financeiro.spec existente sera incluido na regressao, sem alteracao necessaria. Referencias de cartao/ficha podem requerer revisao visual do ordinal, nunca atualizacao automatica.
PROT-HOM-01 preservado. Nova homologacao conjunta08.5.2/.3 sera elaborada pelo assistente responsavel apos este retorno; nao foi criada nem executada aqui. Somente git diff --check como validacao final; sem CHECK/E2E/build/sync/snapshots/commit/push/merge. Limites: legados nao convertidos, limite de capacidade depende da quota real do dispositivo, validacao funcional/fisica pendente e nenhuma homologacao declarada.
DF3 volume: INPUT/OUTPUT visivel incluindo comandos/proporcao indisponiveis com metodo confiavel; logs bytes/contexto/capacidade/crescimento/retrabalho igualmente indisponiveis, sem conversao bytes/tokens ou alegacao de faturamento. Consumo observado da etapa anterior veio do operador, nao do tokenizer; ultimo18/20 nao convertido em PRE atual confirmado.

Comandos para o operador (nao executados):
```powershell
npm.cmd run check
$runCpd0853 = "test-evidence/cpd-08.5.3-" + [guid]::NewGuid().ToString("N")
New-Item -ItemType Directory -Path $runCpd0853 | Out-Null
$env:PLAYWRIGHT_JSON_OUTPUT_NAME = "$runCpd0853/report.json"
npx.cmd playwright test tests/e2e/financeiro-integridade.spec.cjs tests/e2e/financeiro.spec.cjs tests/e2e/comprovantes.spec.cjs --project=Mobile-360 --project=Mobile-390 --output="$runCpd0853/artifacts" --reporter=json
```


## CPD-08.5.4 - Tres falhas do CHECK
CPD08.5.3 PRE18/20 POS28/22, +10pp/+2pp dentro estimativa8-14pp/1-3pp; CHECK operador487/490,3 falhas,0 cancelados/ignorados/TODO, homologacao pendente. CPD08.5.4 PRE referencia28/22, estimativa3-6pp/0-1pp, SOL Baixo solicitado nao confirmado, triagem5.8,N2 com acumuladoN3.
F01 teste obsoleto: negava input file especializado anterior a CPD08.4. Mesmo teste agora verifica existencia, opcionalidade, accept, nome, instancia compartilhada e ausencia de persistencia. Cobertura de coletivo/pagamento/edicao existente preservada. F02 fixture incompativel: tipo=tipo nao era categoria valida e, com novo anexo sem existente, prepareForm aplicava pago:true de cadastro. Fixture passa a receitaExtra com tipo receita valido: pagamento recebido e prioridade falsa sao semantica real, nao inversao arbitraria. Muta campos/dataset e troca files enquanto promise esta pendente; verifica dados originais e identidade exata do arquivo entregue ao leitor. Producao JavaScript e protecoes de snapshot/token/cancelamento/callback inalteradas. F03 erro estrutural: diff mostra trecho FIN13.9.7 concatenado apos fechamento de media do componente, sem reabertura do bloco que o fechamento11403 esperava encerrar. Contexto inclui media999px e media652px internos ja fechados. Restaurada abertura externa max-width652px antes de FIN13.9.7; chave final preservada, seletores/especificidade e escopo mobile mantidos. Sem reformata??o global; teste project-integrity intocado.
Arquivos funcionais alterados nesta etapa: tests/financeiro-formulario.test.cjs e mobile.css; quatro documentos incrementais. Nenhuma regra financeira/parcelamento/migracao/snapshot alterada. Previsao490 testes, sem adicao/remocao/skip/TODO; meta490/490 nao e resultado. Apenas git diff --check executado como validacao final; operador executa `npm.cmd run check`. Homologacao e E2E completo antes de encerramento CPD08 continuam pendentes. DF3 POS atual, INPUT/OUTPUT/proporcao/logs bytes/contexto/capacidade/crescimento e retrabalho indisponiveis com metodo confiavel; consumo do operador nao e tokenizer/faturamento.


## CPD-08.5.5 - Caixa e sincronizacao
CHECK operador490/490 sem falhas/skips/TODO; CPD08.5.4 PRE28/22 POS31/23 +3pp/+1pp. HOM08.5:54 criterios,40 aprovados,2 reprovados,11 bloqueados,1 pendente; nao concluida. CPD08.5.5 PRE referencia31/23 estimativa12-20pp/2-4pp SOL Medio solicitado nao confirmado, complexidade9/10 triagem9.1,N3.
A01 novo requisito: bloquearEstruturaPagamento limita disabled a tipo/quantidade/Situacao, sem inert amplo. Titulo,valor,vencimento,descricao,prioridade e arquivo editaveis; captura imutavel antes de await e aviso sem arquivo carregam as mesmas alteracoes para uma atualizacao. A02 formulario especifico/generico usam mensagem Comprovante anexado em conta pendente de pagamento, sem alterar outros avisos.
A03 diagnostico estatico: dataCadastro ja provinha de obterDataCivilFinanceiro, nao do vencimento. Hipotese de troca de referencias NAO confirmada. Leitura agora atualiza CheckClock antes de obter data de cadastro; teste real formulario20/12 com dia10 exige Jan/Fev/Mar. A04 bloqueio indiscriminado era comprovado no pagamento; estados estruturais novos/edicao de serie preservados, mas causa fisica de seletor travado no novo cadastro nao reproduzida nem declarada comprovada.
A05 regra substituida expressamente: normalizarRegistro preserva dataPagamento opcional, adicionar/atualizar chamam prepararDataPagamento para pagamento novo com data civil local, preservacao da data de paga, reversao nula e novo pagamento com nova data. Leitura legada permanece null sem migracao. calcularResumoFinanceiro deriva saldo acumulado de receitas ate limite e despesas pagas pela data efetiva, separado dos demonstrativos mensais por vencimento. Futuro limitado a hoje; historico ate fim do mes. Pagos sem data retornam saldo:null e IDs pagamentosSemData, UI mostra indisponibilidade em vez de zero/exatidao ficticia. Datas de legado nao inferidas.
A06-A09: escritor ja emitia check:dados-alterados apos setItem e ambos paineis ja tinham assinante. Nao confirmada falta de evento nem cache obsoleto por leitura. Assinante agora le uma colecao atual e compartilha com manager.render e renderizarFinanceiroInicio; finally preserva tentativa de atualizar Inicio se render do painel falhar. Grafico continua pendencias por competencia (pagas excluidas, sem mudar para caixa). Erros de leitura mantem caminhos de indisponibilidade existentes. Calendario mantem seu assinante. Nenhum evento adicional, polling, timer de sincronizacao ou colecao paralela. Causas fisicas reais de grafico/paineis divergentes precisam de evidencias runtime do operador; nao sao declaradas resolvidas apenas pela leitura.
Testes:4 novos unitarios (data efetiva, saldo/legados, formulario20/12, snapshot de campos editados no pagamento) e1 E2E Mobile360/390=2 execucoes previstas, nao executadas. Ajustadas fixtures/assertivas de saldo e bloqueio para novos requisitos; cobertura anterior continua sujeita a regressao integral. Quantidade total nao coletada. Somente git diff --check como verificacao final; nenhuma publicacao ou CHECK/E2E/build/sync/snapshots executados. Risco residual: testes antigos adicionais podem precisar adequacao a nova semantica; todas as expectativas nao foram homologadas.
Arquivos: script.js, financeiro/formulario.js, financeiro/resumo.js, testes correspondentes, AGENTS e quatro docs. Resumo de alteracoes/localizacoes e limitacoes nao substitui homologacao PROT-HOM01. DF3 POS/INPUT/OUTPUT/proporcao/contexto/logs bytes indisponiveis sem metodo confiavel; nao inventar medidas.
Operador: `npm.cmd run check`. E2E: criar pasta exclusiva test-evidence/cpd0855-GUID, configurar PLAYWRIGHT_JSON_OUTPUT_NAME para report.json nessa pasta e executar specs financeiro-integridade,financeiro,comprovantes com --project=Mobile-360 --project=Mobile-390 --output=pasta/artifacts --reporter=json. E2E completo antes do encerramento CPD08, sem atualizar snapshots automaticamente.


## CPD-08.5.6 - Tres falhas direcionadas do CHECK
CPD08.5.5 operador: DF331/23 para41/24,+10pp/+1pp; CHECK491/494,3 falhas,0 cancelados/skipped/TODO,10132.3774ms, sintaxe e quatro novos testes aprovados. Homologacao pendente. CPD08.5.6 PRE41/24, previsao+2-4pp/+0-1pp, Baixo solicitado sem confirmacao de configuracao efetiva, complexidade3.5 triagem3.8, impacto isoladoN1 (somente testes/documentacao), acumuladoN3.
Causas confirmadas: F01 disabled do Valor nao inicializado no construtor do DOM simulado, pois bloqueio de pagamento afeta somente controles estruturais. F02 mesma origem na verificacao depois do cancelamento. Nao e evidenciada regressao funcional: bloquearEstruturaPagamento nao aplica inert aos grupos (estadosGrupos vazio) nem disabled aos campos individuais. Helper de assercao percorre ancestralidade e exige ausencia de inert, aria-disabled=true e fieldset disabled; testa Valor em F01, campos individuais/comprovante em F02 e restauracao/proximo cadastro. Nao houve inicializacao global do mock nem troca indiscriminada de assertivas. Auxiliares estruturais continuam true, eventos click/Enter continuam sem abrir seletor no pagamento; novo cadastro permite escolher4 parcelas e cancelar com storage identico.
F03 teste obsoleto na etapa de reversao e fixture incompleta ao repagar: manter data antiga apos reversao nao representava contrato definitivo. Hoje fixo2026-03-15 ja existente; reversao agora explicitamente pago:false/dataPagamento:null, novo pagamento dataPagamento2026-03-15. Nenhuma data foi inventada para registros legados reais. Matriz recalculada manualmente em centavos, sem consultar resultados de execucao: receita inicial200000; tres pendencias total50000 mantem saldo200000; pagar20000 resulta180000; reverter retorna200000; excluir pendente20000 preserva200000 com despesas30000; repagar conta editada30000 resulta170000/despesas40000; editar outra pendente para20000 preserva170000/despesas50000; excluir paga restaura200000/despesas20000; editar receita para10000 resulta10000; excluir receita resulta0; nova receita40000 resulta40000 e leitura repetida nao duplica. Demais indicadores/assertivas preservados.
Arquivos alterados nesta etapa: tests/financeiro-formulario.test.cjs, tests/financeiro-resumo.test.cjs e tres documentos solicitados. Nenhuma funcao de producao, regra financeira, layout, snapshot ou evidencia alterada. Helper nao e teste adicional: quantidade prevista494, sem remocao/skip/TODO. CHECK/E2E nao executados, nenhuma publicacao/build/sync/commit/push/merge/deploy. Apenas git diff --check como validacao final; aprovacao e riscos residuais dependem da reexecucao. Comando do operador: `npm.cmd run check`; E2E completo continua obrigatorio antes do encerramento CPD08.
DF3 POS desta etapa, INPUT/OUTPUT visivel/proporcao, contexto/capacidade/crescimento, logs bytes e retrabalho indisponiveis sem metodo confiavel; nao tratados como tokenizer/faturamento.


## AUT-AND-01.3 - Variante Android isolada
Operador confirmou CHECK494/494 e AUT-AND01.1/.2 aprovadas: Samsung M55 SM-M556B Android16, ADB WiFi, Node26.13.1 NPM11.20 Java21.0.13 Appium4.1 UiAutomator2 10.8.8 e Doctor sem correcoes obrigatorias. CPD08/HOM08.5.6 permanecem abertos. PRE44/25, previsao4-7pp/0-2pp; GPT6.1 Medio solicitado, configuracao efetiva nao confirmada; POS indisponivel.
Inspecao dirigida: app Gradle AGP8.13, compile/target36,min24; manifest principal label app_name/title_activity_main, provider nao exportado com authority ja baseada em applicationId, sem sharedUserId nem intent-filter de scheme. MainActivity unica com.checking.app.MainActivity apenas estende BridgeActivity. Capacitor config continua com.checking.app e www. Preparar-android copia lista publica identica para ambos sabores; scripts/testes/evidencias nao entram em www. Nao alterados JS funcional, layout, persistencia financeira ou arquivos CPD08.
Mudancas: dimension ambiente com flavors pessoal (ID/versionamento originais) e homologacao (applicationIdSuffix.test, versionNameSuffix-hom). Recursos homologacao sobrescrevem app_name e title_activity_main para Check.ing Test, package_name/custom_url_scheme para pacote.test. Icone original reutilizado, nome distinto aprovado como suficiente. Namespace/MainActivity unicos preservados; Appium deve usar appPackage com.checking.app.test mas appActivity com.checking.app.MainActivity, nao com.checking.app.test.MainActivity.
Isolamento esperado pelo modelo Android: IDs diferentes sem sharedUserId recebem armazenamento privado/UIDs distintos, incluindo dados WebView/localStorage, ainda que codigo/origem local sejam iguais. Nao existe copia/migracao de dados implementada. Authority efetiva pessoal com.checking.app.fileprovider e homologacao com.checking.app.test.fileprovider. Recurso file_paths de homologacao troca external-path global por external-files-path do proprio pacote, mantendo cache proprio; pessoal intocado. Grants explicitos de FileProvider continuam mecanismo Android, sem compartilhamento automatico novo. Nao e restricao de seguranca contra operador ADB manual/root; e isolamento de aplicativos e disciplina do runner.
Backup pessoal allowBackup true intocado. Overlay homologacao allowBackup=false (tools:replace somente desse atributo), fullBackupContent=false para versoes antigas e dataExtractionRules com todos os dominios excluidos em cloud-backup/device-transfer para Android12+. Documentacao oficial alerta que somente allowBackup false pode nao impedir D2D em alguns fabricantes. Fonte: https://developer.android.com/identity/data/autobackup (consultada nesta etapa). Nao foi implementado mecanismo de importacao/exportacao ou sincronizacao entre apps. Validacao do manifest merged/APK e comportamento efetivo Samsung ainda pendentes, nao garantidos por teste executado.
Protecao futura: scripts/android/pacote-homologacao.cjs exporta constante test, activity existente e validarPacoteHomologacao estrito, rejeitando pessoal,ausente,vazio,espacos,prefixos e variacoes. Nenhuma operacao ADB embutida. Futuro runner deve chamar essa funcao com pacote explicito imediatamente antes de toda operacao destrutiva e construir capabilities somente para test; nao ha runner Appium nesta etapa nem fallback implementado. Teste unitario unico preparado com positivo e sete rejeicoes; nao executado. Nao se alega que helper nao integrado bloqueia todo programa externo.
Nomes PREVISTOS pela DSL, nao confirmados por Gradle: assemblePessoalDebug, assembleHomologacaoDebug, assemblePessoalRelease e assembleHomologacaoRelease. APKs debug previstos android/app/build/outputs/apk/pessoal/debug/app-pessoal-debug.apk e android/app/build/outputs/apk/homologacao/debug/app-homologacao-debug.apk. Tarefas genericas assembleDebug passam a agregar variantes; futuros comandos de instalacao devem escolher explicitamente homologacao para nao atingir pessoal. Nenhum script generico de build/instalacao adicionado; package.json e android:sync existentes preservados ate receber a continuacao do prompt.
Comandos somente preparados, NAO executados, sujeitos ao restante da autorizacao:
```powershell
npm.cmd run android:sync
Push-Location android
.\gradlew.bat :app:tasks --all
.\gradlew.bat :app:assembleHomologacaoDebug
Pop-Location
```
Nao executar instalacao ou limpeza como consequencia automatica desses comandos. Para build pessoal explicito, tarefa prevista assemblePessoalDebug mantendo ID/namespace/versionCode/versionName e configuracao de assinatura originais; compatibilidade de atualizacao pessoal ainda requer comparar assinatura do APK anterior, sem tocar seu armazenamento.
Arquivos: android/app/build.gradle; source set homologacao (manifest,strings,file_paths,regras de backup); helper scripts/android; tests/android-homologacao.test.cjs; quatro documentos. Nenhum arquivo pessoal de main ou capacitor.config alterado. Nenhum build/sync/check/teste/ADB/device cleanup/instalacao/reset/desinstalacao/commit/push/publicacao. Validacao final restrita a git diff --check. A solicitacao terminou truncada na secao8, solicitada continuacao via pergunta; etapas faltantes e homologacao permanecem pendentes. DF3 INPUT/OUTPUT/proporcao/capacidade/contexto/logs bytes/crescimento/retrabalho indisponiveis com metodo confiavel; nao inferir tokens/faturamento.


## AUT-AND-01.4 - Mapeamento de cobertura - 21/12/2026
AUT-AND01.3 homologada pelo operador: CHECK495/495,sync aprovado,build pessoal19s e homologacao11s, IDs dos APKs confirmados, instalacao simultanea e isolamento fisico5/5. DF3 PRE44/25 POS48/25 +4/+0pp. Nao confundir com sessao Appium, ainda nao validada. CPD08 aberto, HOM08.5.6 parcial.
AUT-AND01.4 PRE48/25, previsao2-5pp/0-1pp, GPT6.1 Baixo solicitado sem confirmacao efetiva; POS indisponivel.
Decisao: cobertura classificada pelo recorte de comportamento e assertivas verificadas, nao pela existencia do arquivo.24 grupos distintos (nao24 testes), distribuicao A7 B6 C8 D2 E1.8 cenarios logicos estimados: lifecycle,Back,persistencia processo,picker,IME,financeiro fisico/sync,gestos,retomada. Nao replicar matrizes de caixa/datas/validacao/snapshot ja Node nem toda regressao HTML. B04 cobre somente edicao pendente especifica; lacunas de outras mutacoes web explicitadas, sem alegar completude. Mock de Back, cancel sintetico, CDP e nova pagina no mesmo contexto nao equivalem ao APK real.
Estrategia futura condicional: UiAutomator2 para nativo e WebView para HTML; descobrir contexto vinculado ao pacote.test e inspecionar controles OEM. Cliente/runner, inspecionabilidade WebView e Chromedriver compativel nao comprovados pela instalacao do driver. Nenhum componente instalado. Proteger setup/teardown e operacoes destrutivas com scripts/android/pacote-homologacao.cjs e ID explicito, sem fallback pessoal; helper isolado nao bloqueia ADB manual. Fixtures reais sinteticas preparadas na futura etapa autorizada, nao injecao de resultados. Evidencias exclusivas test-evidence por execucao e validacao PROT-HOM01 mantidas.
Inventario, matriz completa, prioridades/dependencias, cenarios, ordem e criterios de aceite em AUT-AND-01-MATRIZ.md. Checklist individual HOM08.5.6 nao localizado na consulta dirigida por identificador; somente contexto agregado conhecido, sem inferir status por criterio. Consulta externa de documentacao hibrida sem conteudo utilizavel nao foi tratada como certificacao tecnica. Nenhuma execucao Appium/ADB/CHECK/E2E/Gradle, nenhum teste novo/modificado, codigo funcional/snapshot intactos, nenhuma publicacao. Somente git diff --check final. DF3 INPUT/OUTPUT/proporcao/logs bytes/contexto/capacidade/crescimento/retrabalho/POS indisponiveis sem metodo confiavel, sem contagem ficticia.


## AUT-AND-01.5.2 - Executor tecnico hibrido - 21/12/2026
AUT-AND01.4 concluida:24 grupos A7/B6/C8/D2/E1 e8 cenarios futuros, DF348/25 para56/26,+8/+1pp operador. AUT-AND01.5.1 homologada9/9 pelo operador, sem intervencao Codex ou nova medicao DF3 na sessao manual. Samsung SM-M556B Android16 API36,1080x2400,450dpi; Appium4.1.0 UiAutomator2 10.8.8 WebView159.0.8154.107 Chromedriver159.0.8154.112. Sessao local127.0.0.1:4723, NATIVE_APP e WEBVIEW_com.checking.app.test, troca bidirecional, titulo Check.ing/origemhttps://localhost confirmados. Contagens96/52 somente historicas. Timeout DevTools superado por reinicio exclusivo test, causa indeterminada; download anterior autorizado por uiautomator2:chromedriver_autodownload. Evidencias fisicas informadas por relato, sem caminhos de artefatos fornecidos. CHECK anterior495/495, CPD08 aberto.
PRE referencia56/26, previsao6-10pp/1-2pp, triagem7.05, SOL GPT6.1 Medio solicitado sem confirmacao efetiva, POS indisponivel.
Arquitetura: scripts/android/appium-client.cjs encapsula W3C fetch local com AbortSignal, restricao de options e guardas existentes; appium-runner.cjs rejeita CLI desconhecida/duplicada/incompleta e coordena etapas/finally; cenarios/smoke.cjs valida nativo-WebView-titulo-origem-body-nativo, sem JS injetado ou dados financeiros. package.json recebe somente android:smoke, sem dependencias. Fixture compartilhada em tests/support evita importar um .test.cjs e registrar testes em duplicidade. .gitignore ja exclui test-evidence, mantido intacto.
Identidade retornada precisa pacote/UDID coincidentes; se divergir, DELETE somente do sessionId criado. Timeout de criacao marca remoto desconhecido, sem buscar/supor sessoes ou tentar indefinidamente. Contexto permitido exato, descoberta limitada por deadline e verificacao apos POST. Encerramento idempotente inclusive em falha; erro de teardown bloqueia aprovacao. Metodos de elemento HTML exigem contexto WebView e IDs obtidos no mesmo cliente. Nenhuma operacao de limpeza/reset/desinstalacao/ADB ou download.
Relatorio por pasta nova data-UUID com wx: estados APROVADO/REPROVADO/BLOQUEADO/PENDENTE, tempos reais na execucao, pacote/UDID, versoes disponiveis e capabilities filtradas. Mensagem remota/W3C e AssertionError actual/expected nao sao registrados. Falha de evidencia nao mascara original; finalmente preserva JSON inclusive erro de sessao/teardown. Sem garantia fisica se filesystem falhar ou processo for morto abruptamente. Captura conservadora exige inspecao sem valores, ausencia de registros/indicadores/inputs, contexto/pacote autorizados e PNG; pode ser suprimida na tela normal mesmo para elementos ocultos, priorizando privacidade. Interferencia manual/notificacoes e conteudo arbitrario fora dos componentes conhecidos permanecem risco a evitar no ambiente sintetico. Decisao e dependencia de validacao fisica documentadas, sem alegar screenshot real aprovado.
Testes novos por contagem estatica de declaracoes/expansoes:18 cliente +10 runner=28, sem execucao; expectativa CHECK523 se base495 preservada. Casos agrupam todas as rejeicoes de pacote/UDID, status/HTTP/W3C/JSON/timeout, identidade divergente, contexto pessoal/ausente, troca, elementos, teardown idempotente e falhas/privacidade/relatorios. Smoke real e distinto de runner testado com fetch simulado; nem ambos foram executados pelo agente. Nao instalar componentes. Instrucao segura do servidor, CLI exata e classificacoes em AUT-AND-01-EXECUTOR.md; futuro AND01-08 permanece fora deste escopo.
Atualizacoes desta etapa: tres scripts, dois testes, uma fixture de suporte, package.json e documento do executor, CHECKPOINT/DECISOES/DF3. Nenhum codigo funcional/layout/regra financeira/snapshot alterado. Apenas git diff --check final; sem publicacao. PROT-TEST/MOBILE/PROMPT/HOM preservados. INPUT/OUTPUT/proporcao/logs bytes/contexto/capacidade/crescimento/retrabalho/POS indisponiveis com metodo confiavel, sem contagem ficticia.


## AUT-AND-01.5.4 - Timeouts e diagnostico - 21/12/2026
Operador: CHECK523/523 aprovado. Smoke fisico no Samsung: validacao/ready/sessao aprovados(3.744s), NATIVE_APP aprovado, descoberta/selecao BLOQUEADA por TIMEOUT em10.014s, captura secundaria~10s, teardown aprovado, identidadeConfirmada=true, estadoRemotoDesconhecido=false, total24.548s. WebView159.0.8154.107 e Chromedriver159.0.8154.112 previamente homologados em01.5.1(9/9). Causa real da demora indeterminada; aumento do limite nao e prova de resolucao.
AUT01.5.2 POS14/29 informado, semanal+3pp; delta5h indeterminado por possivel reset, nao calcular56 para14 como consumo. AUT01.5.4 PRE referencia14/29, previsao2-4pp/0-1pp, Baixo solicitado nao confirmado, triagem3.3; POS indisponivel.
Causa estatica confirmada do bloqueio observado: orcamento anterior de descoberta10s e nova tentativa da mesma descoberta na captura adicionavam espera secundaria. Isso explica os limites temporais do cliente, NAO a origem da demora da WebView/DevTools no servidor. Nenhuma causa Chromedriver inferida sem mensagem explicita do servidor e nenhuma reinstalacao/reconfiguracao externa feita.
F01: configuracao aceita timeoutTrocaContexto e max120000ms para os quatro limites, preservando inteiro positivo. Padroes HTTP30s/criacao120s/descoberta60s/troca90s; nao aumentado HTTPgenerico. F02: descobrir usa restante real sem Math.min com HTTP; verifica deadline antes/depois do GET e array de strings, cadencia limitada apenas entre respostas validas sem contexto. Timeout nao gera retry. F03: descoberta retorna somente literal autorizado; selecionar aceita resultado comprovado na mesma instancia para evitar segundo GETcontexts. Chamada antiga sem argumento continua descobrindo e validando, preservando compatibilidade. Selecionar confirma GETcontext apos POST90s; smoke cria terceira etapa de confirmacao explicita via GET adicional, nao uma segunda descoberta.
requisitar registra metodo, endpoint com session/element IDs anonimizados, timeoutMs, duracao monotonic e resultado de transporte. ErroTIMEOUT+GET/contexts difere deTIMEOUT+POST/context; ausencia WEBVIEW_AUSENTE apos respostas validas; lista/mudanca invalida CONTEXTO; CHROMEDRIVER somente classifica mencao remota, sem armazenar mensagem/stacktrace privados. Operacao HTTP APROVADA pode coexistir com validacao semantica de contexto BLOQUEADA. Runner exporta operacoes e diagnostico no erro, sem respostas HTTP completas.
F04: timeoutObservado e operacaoPossivelmenteAtiva vedam comandos novos de recuperacao; captura nao descobre nem troca WebView, somente verifica contexto atual antes da inspecao de privacidade. Runner suprime qualquer captura depois de timeout ou falha de contexto, com motivo tecnico. Encerramento da sessao propria em finally e a unica excecao deliberada, exigida pelo protocolo; DELETE nao prova retroativamente que o comando anterior ja havia terminado. Se DELETE falhar, estado remoto desconhecido e JSON preservado; erro primario permanece. Nenhum polling permanente, sessao alternativa, pacote pessoal ou restart automatico.
Testes:6 casos novos cliente +4 runner (incluindo duas expansoes descoberta/troca)=10, total previsto533 sobre base523 do operador. Injetados relogio monotonic, espera virtual e fabrica de sinal SOMENTE em dependencias programaticas de teste, nunca CLI. Budget60s/90s e duracoes40s/50s sao virtuais, sem aguardar esses tempos; deadline ausente termina virtualmente e nao tenta novamente apos timeout. Adaptados testes antigos de captura para selecionar primeiro WebView, sem enfraquecer guarda pessoal/privacidade, e ausencia de contexto1ms usa tempo virtual. Nenhum teste executado, contagem estatica e nao coleta do runner.
Arquivos: cliente,runner,smoke, testes cliente/runner, fixture tests/support/android-appium-environment.cjs e quatro documentos (incluindo executor). Guardas/servidorlocal/capabilities fechadas/privacidade preservados; nenhum codigo funcional,APK/Gradle/Capacitor/layout/financeiro alterado. Apenas git diff --check final; nenhuma publicacao nem CHECK/E2E/Appium/ADB/build/sync/instalacao/snapshots. Homologacao depende do operador executar CHECK e novo smoke real, nao garantida pelo aumento de timeout. DF3 INPUT/OUTPUT/proporcao/contexto/capacidade/logs bytes/crescimento/retrabalho/POS indisponiveis com metodo confiavel.


## AUT-AND-01.5.7 - AND01
Operador confirmou CHECK533/533 e cinco smokes fisicos consecutivos aprovados; Appium4.1.0/UiAutomator2 10.8.8, executor e isolamento homologados. Causa inicial da demora WebView permanece indeterminada. AND01 ainda nao homologado. PRE22/30, SOL GPT6.1 Baixo solicitado sem confirmacao efetiva; POS/previsao nao informados nesta etapa, sem inferencia.
Compatibilidade consultada diretamente nos mapas e implementacao do driver instalado em .appium/node_modules/appium-uiautomator2-driver/node_modules/appium-android-driver/lib: method-map.ts declara POST press_keycode e app_state; execute-method-map.ts declara mobile: activateApp com appId obrigatorio. Rota activate_app legada nao encontrada nesses mapas: usada exclusivamente POST execute/sync com script fixo mobile: activateApp e args appId.test. Isso e comando nativo Appium, nao injecao JS, sem executor arbitrario exportado. Nenhum comando Appium/ADB foi executado para essa verificacao. queryAppState implementado verifica instalacao/isAppRunning e foco:0 nao instalado,1 nao executando,3 background,4 foreground. Nao alegar PID/processo destruido a partir somente da perda de foco.
Cliente reutilizado adiciona voltarNativo (keycode4, exige pacote foreground), estadoAplicativo, ativarAplicativo fixo, confirmarActivityHomologacao e elementoVisivel CSS/W3C displayed; esperaCondicao usa cadencia/deadline existentes sem sleeps de sincronizacao arbitrarios. Nenhum timeout de configuracao alterado nem forceAppLaunch. App_state e somente leitura do pacote autorizado; nenhum reset/limpeza/install/uninstall. Activity atual aceita nome completo com.checking.app.MainActivity ou relativo.MainActivity, somente apos confirmar pacote.test.
AND01 primeiro reutiliza smoke tecnico, depois navega por Back ate dialogo de saida com limite12 camadas, observando mudanca de camada ou dialogo. Nao clica em confirmacoes de outros dialogs nem salva registros; pode descartar rascunhos ao cancelar/voltar. Seletores reais android-back.js: .android-saida-dialog[open], [data-saida-cancelar], [data-saida-confirmar]; raiz auxiliar por dialog[open],body.pagina-meus-planos-ativa,[aria-expanded=true]. Fases de Cancelar verificam dialogo fechado e app_state4; Fechar exige estado1 ou3, registra estadoAposSaida/processo/activityForaDoPrimeiroPlano; estado0/inesperado bloqueia ou reprova, nunca assume encerramento. Depois ativa somente.test e valida activity,WebView,titulo,origem/body e ausencia do dialogo.
Se clique Fechar perde conexao WebView com erro HTTP_W3C, aceita transicao somente apos observar estado nativo1/3; timeout nao e tratado como transicao bem-sucedida nem repetido. Recuperacao de contexto apos ativacao usa descoberta limitada existente; nenhum fallback pessoal. Estados e limite de camadas dependem da UI real, e estado3 comprova background mas NAO destruicao da activity; observacao de processo e a semantica do driver, nao coleta de PID independente.
Runner recebe --cenario opcional fechado em AND01 ou SMOKE-ANDROID-01; nao repassa cenario como capability. Smoke permanece padrao, relatorio cenario correto e cicloVida tecnico sem dados financeiros. Try/finally/privacidade/identidade e teardown sao os anteriores. Quatro novos unitarios: dois estados de saida1/3, estado inesperado e selecao/pacote invalidos; fetch simulado observa cancelar-fechar-ativar e DELETE proprio. Demais testes533 preservados, total previsto537, nenhum executado. Nenhum codigo funcional/layout/financeiro/APK/Gradle/Capacitor modificado.
Arquivos: scripts/android/appium-client.cjs,appium-runner.cjs,cenarios/and01.cjs,tests/android-appium-runner.test.cjs,documentacao executor e registros CHECKPOINT/DECISOES/DF3. Comando operador: npm.cmd run android:smoke -- --udid "UDID_ATUAL" --package com.checking.app.test --cenario AND01. Nenhuma publicacao/check/E2E/Appium/ADB/build/sync/snapshot nesta etapa. Homologacao depende do operador. DF3 volume/contexto/capacidade/logs bytes/proporcao/crescimento/retrabalho indisponiveis sem metodo confiavel.


## AUT-AND-01.5.8 - Inicializacao e reconexao - 21/12/2026
Referencia operador CHECK537/537, cinco smokes anteriores aprovados, CPD08 aberto. PRE30/31, SOL GPT6.1 Medio solicitado sem confirmacao efetiva; POS aguardando operador, previsao nao fornecida.
Evidencia local lida sem modificar: test-evidence/aut-and/2026-12-21T05-55-59-045Z-c056d955-2320-4142-a34e-3dd583aee4dd/report.json. Confirma AND01 BLOQUEADO,29339ms,15/16 etapas aprovadas, identidade=true, estado3/background apos saida, teardown aprovado, GET/session/:id/title falhou apos reativacao, sem timeout. Mensagem no such window/web view not found foi fornecida pelo operador; o relatorio anterior sanitizado classificava HTTP_W3C. Outras duas tentativas nao possuem IDs/relatorios individuais fornecidos nesta retomada; operador informou duas recuperacoes manuais de inicializacao. Nao inventar detalhes nem afirmar que correspondem aos outros dois AND01. Alvo de janela invalido e comprovado pelo erro relatado; reutilizacao do objeto Chromedriver e hipotese sustentada pelo cache do driver, sem trace do objeto nessa execucao. Causa raiz da indisponibilidade inicial continua indeterminada.
Verificacao instalada localizada: .appium/node_modules/appium-uiautomator2-driver/lib/commands/aut.ts121-139 ignora processo existente apenas quando noReset e !forceAppLaunch; startApp recebe stopApp forceAppLaunch. Nenhuma limpeza acrescentada pelo executor, noReset=true/fullReset=false mantidos. appium-android-driver/lib/commands/context/exports.ts264 em diante reutiliza sessionChromedrivers[context]; em switchContext174-181, recreateChromeDriverSessions chama stopChromedriverProxies ao sair do WebView; esta funcao380+ para cd.stop e remove cache. Na proxima conexao, opts.chromeUseRunningApp=true e setupNewChromedriver; helpers.ts679 traduz para androidUseRunningApp. Nao ha reinicio do app nessa troca. Nos mapas publicos de comandos consultados nao foi localizado comando para invalidacao pontual de Chromedriver; APIs privadas nao sao chamadas.
Escolha unica: capabilities oficiais forceAppLaunch e recreateChromeDriverSessions no construtor central protegido. Recriacao e GLOBAL para toda saida WebView->NATIVE_APP, nao localizada; pode aumentar tempo/CPU/processos Chromedriver nas varias trocas do smoke/AND01. Nao criadas sessao Appium secundaria, estrategia alternativa ou force-stop adicional. ForceAppLaunch vale somente na criacao da sessao; reativacao continua mobile: activateApp sem novo restart nem limpeza. Validacao fisica de dados preservados ainda obrigatoria.
Cliente centraliza validarInterfaceReativada: confirma pacote/Activity, entra no contexto autorizado e reutiliza validarInterface exportada por smoke. IDs DOM sao descartados em troca/ativacao/janela invalida. Primeira leitura no such window permite UMA transicao nativo-WebView (driver descarta cache pela capability), reconfirma identidade e le titulo/origem/body/dialogo de novo. Se falhar novamente, BLOQUEADO. Descoberta/troca que falhem nao sao repetidas por essa regra; somente leitura pos-reativacao. Nenhum clique/Back/ativacao repetido, nenhuma recuperacao para identidade/timeouts/sessao invalida. AND01 continua aceitando estados1/3, preserva sua observacao antes da reativacao e nao aprova apenas POSTcontext200.
ClassificarErroW3C prioriza codigos no such window,invalid session id,stale element reference,session not created, com fallbackHTTP_W3C. HTTP500 nao viraADB; sem evidencia inequivoca ADB nesta etapa, nao foi acrescentado codigo causal ficticio. Registro de operacao agrega statusHttp e fase; estado/relatorio agrega estrategiaReconexao e renovacoes com resultado,contagem e motivo sanitizado. Mensagens brutas/stack/corpos nao persistidos. Timeout/transporte/Chromedriver explicito existentes preservados. Captura apos janela/sessao invalida e suprimida; cliente conserva flag ate validar interface; runner preserva erro primario e teardown proprio.
Arquivos: scripts/android/pacote-homologacao.cjs (contexto central), appium-client.cjs,appium-runner.cjs,cenarios/and01.cjs,cenarios/smoke.cjs; testes cliente/runner; docs executor,CHECKPOINT,DECISOES e CSV DF3. Registro DF3 mantido em docs/DF3_METRICAS.csv (fonte canonica existente), sem criar .md duplicado.9 novos testes:2 cliente de capabilities/classificador +5 variantes de reconexao,2 runner de supressao/teardown;546 previstos sobre537. Agrupados A01-A04,B01-B08,C01-C07 com testes anteriores (isolamento,Back/Fechar unicos,estados1/3,timeouts/teardown) preservados. Nenhum teste executado nem quantidade coletada por runner.
Limites: recriacao oficial nao prova por si so estabilizacao em Android real; causa inicial ainda desconhecida; duas evidencias individuais restantes ausentes. Exigir CHECK,smoke sem reinicio manual, AND01 integral e tres consecutivos aprovados, mais execucao apos reiniciar servidor. Nenhuma alteracao funcional/financeira/layout/APK/Capacitor/Gradle/manifest ou dependencias. Nenhum Appium/ADB/teste/build/instalacao/commit/push/merge/deploy executado. Apenas git diff --check final. DF3 POS/INPUT/OUTPUT/proporcao/contexto/capacidade/logs/crescimento/retrabalho indisponiveis, sem inferir medidas.


## AUT-AND-01.5.9 — AND02 — 21/12/2026
AUT-AND01.5.8/AND01 homologados pelo proprietário21/12: CHECK546/546,smoke sem reinício manual,três AND01 consecutivos e quarto após reiniciar servidor,preservação de dados e reconexão confirmadas,sem intervenção manual no app. DF330/31→42/33,+12/+2pp,previsão anterior5-9/1-2pp. Causa raiz da indisponibilidade inicial WebView continua indeterminada; solução homologada nas condições testadas. Referência publicada e05d3b5aa537a489497ecbf9d97e7bafa5b33cfe; alterações locais preservadas, CPD08 aberto.
AND02 PRE42/33,previsão5-8pp/1-2pp,complexidade7/transversalidade6/abrangência6/triagem6.4,N2 isolado/N3 acumulado. Baixo solicitado sem confirmação efetiva de modelo; POS aguardando operador.
Arquitetura mantida: novo scripts/android/cenarios/and02.cjs, registro Object.freeze no runner com SMOKE-ANDROID01/AND01/AND02; parser único,capabilities/timeouts/localhost/UDID/guarda e teardown homologados intocados. Quarto argumento interno fornece ID de execução,sem nova capability. Reportagem AND02 fica em relatorio.and02,sem alterar cicloVida do AND01.
Seletores confirmados por leitura dirigida: mobile.js usa [data-menu-lateral-toggle],#painel-esquerdo,body.menu-lateral-aberto; navegação #navegacao-global .botao-menu por texto exato e .botao-detalhes nos cards financeiro/estudo/#painel-rotina/#painel-compromisso/#painel-lembrete. Painéis .meus-planos-painel[data-painel=modulo]; ficha financeira .financeiro-novo-dialog[open],outras .check-module-dialog[open] no painel; add financeiro aria-label Adicionar nova despesa financeira e demais .check-module-add. Campos financeiros reais #financeiro-despesa-visual/#financeiro-valor-visual/#financeiro-vencimento-visual,seletor #financeiro-tipo-lancamento-visual e option parcelado; diálogo .financeiro-parcelas-dialog[open]. Saída .android-saida-dialog[open] e [data-saida-cancelar]; não aciona Fechar.
executarBackVerificado confirma camada superior,envia keycode4 uma vez,verifica app ainda foreground e espera superior ausente/inferior presente/saída ausente; fechamento duplo ou saída antecipada REPROVADO (BACK_HIERARQUIA_INVALIDA),pré-condição ausente BLOQUEADO. Inferior pode estar inerte antes,logo só atividade posterior é exigida. Não reutiliza W3C IDs após trocar contexto. Teclado é observado por is_keyboard_shown; se aberto, Back específico da IME é registrado separadamente e confirma ficha preservada antes do Back do caso. Não há repetição cega de Back: cada acionamento decorre de camada confirmada. Contadores backs/backsIME/backsTotal deixam explícita essa preparação.
Sequência: Smoke técnico e identidade; preparação bloqueia caso haja diálogo prévio para não descartar rascunhos alheios; menu e Meus Planos; cadastro financeiro cancelado; quantidade sobre ficha,Back e segundoBack reaproveitando ficha; criar único registro1,00 pela UI,editar título sem salvar,Back,reabrir e comparar original; limpeza; quatro cadastros não salvos pelo mesmo helper; retorno raiz e confirmação saída somente ali,Cancelar e foreground/interface. Uma falha interrompe expansão e não aprova etapas não executadas. Nenhum eventoJS/history.back/fechamento direto de dialogo para simular Back.
Persistência: consulta fixa read-only via WebDriver execute/sync chama CheckData.listar(modulo) e filtra APENAS título exato do marcador atual ou sua versão-editado; retorna somente contagens total/originais/editados/inalterados. Não retorna coleções,IDs de terceiros,conteúdo ou valores preexistentes. Consulta serve para provar ausência fora da lista filtrada,não para cadastrar/editar/apagar ou mascarar divergência UI. Registro fictício é AUT-AND02-IDEXEC-edicao,ID lido de data-record-id por XPath de título exato no article/header/h3 real. Título original reaberto pela UI; contagens de1 original/0 editados com valor/data/pago originais reforçam descarte. Sem navegação mensal artificial; se registro criado não estiver acessível no painel consultado,caso bloqueia e registra limpeza pendente.
Limpeza: cliente exige prefixo da própria execução recebido internamente pelo runner,título exato único e ID coincidente,confirma pacote/Activity,testa identidade outra vez após troca nativa/WebView e relocaliza IDs. Somente então clica excluir no article exato e aceita alerta real apenas se texto Deseja excluir este registro?. Confirmação não suportada/ambígua ou timeout nunca provoca nova tentativa,reset ou exclusão por posição. Registro fica PENDENTE se qualquer prova faltar; marcador de limpeza é sintético e gravado no relatório para resolução pelo operador. Exclusão não ocorre automaticamente em finally ou após falha; finally apenas registra estatísticas e runner encerra sessão própria. Não há alegação de comparação global de todos os registros alheios: preservação é garantida por ausência de ações sobre eles e alvo restrito.
Cliente ganhou somente helpers necessários: localizarXPathUnico,preencherCampo,atributoElemento restrito,consultarMarcadorExecucao,excluirRegistroExecucao e tecladoVisivel. Execução de script é fixa/readonly,não interface arbitrária de CLI. APIs mutáveis financeiras internas não utilizadas. Privacidade/screenshot anterior preservada e nenhuma nova dependência. Evidências novas em pasta exclusiva do runner,com etapas/módulo/pré-condição/transição/tempos/resultados,balanceamento de Back,provas de descarte e limpeza,sem títulos/valores de registros anteriores. Metadados de etapa que falha permanecem não comprovados; posteriores dependentes não são regressões independentes.
10 novos testes por contagem estática:8 runner/cenário (sequência completa parametrizada,5 falhas dirigidas,parser/isolaçao,teardown) e2 cliente (limpeza ambígua/ID divergente/marcador anterior e consulta somente leitura). Base546→556 prevista,não coletada nem executada. Modelo de UI é acionado pelas ações do cenário,não retorna aprovação fixa; contrato fechamento duplo/marker persistido falha efetivamente. Auxiliares e guardas HTTP reais têm testes separados. Mantidos testes smoke/AND01,estados1/3,teardown e rejeição de pacote pessoal existentes.
Arquivos: novo and02,cliente,runner,dois testes existentes,matriz/executor/CHECKPOINT/DECISOES/CSV. Sem alterações em produção,financeiro/layout,APK/Manifest/Gradle/Capacitor,sem instalar/executar testes/Appium/ADB/build/sync ou publicar. Apenas git diff --check final. Limitações: comportamento IME/option select/alerta de exclusão no Samsung depende de execução real; falta de visibilidade/competência pode BLOQUEAR e deixar dado fictício preservado. Operador deve resolver limpeza pendente antes de homologar e executar duas passagens completas consecutivas. Causa inicial WebView permanece indeterminada. DF3 POS/INPUT/OUTPUT/proporção/contexto/capacidade/logs/crescimento/retrabalho indisponíveis,sem métricas fictícias.


## AUT-AND-01.5.10 — Retorno após exclusão
Operador confirmou CHECK556/556. Primeiro AND02 físico:00–06 aprovados,descarte comprovado,limpeza concluída,falha posterior BACK_HIERARQUIA_INVALIDA,etapa agregada70112ms,sem timeoutHTTP,teardown aprovado,07–09 bloqueados. PRE59/36,previsão3–6pp/1–2pp,Baixo solicitado sem confirmação efetiva,triagem3.4,N2 isolado/N3 acumulado. POS aguardando operador.
Leitura dirigida: script.js exclusão confirma alerta,remove por CheckData e atualiza status; android-back.js documenta IME/seletores nativos antes do evento e prioriza diálogo,ficha,menu,MeusPlanos,raiz. Nada nesses trechos prova a presença física de teclado/camada residual na ocorrência. Causa confirmada no executor: retorno era agregado à limpeza e verificava somente seletor do painel,sem examinar camada realmente ativa. Isso não é prova de regressão do aplicativo nem de qual hipótese física ocorreu.
Limpeza agora termina APROVADA assim que ausência do marcador confirma exclusão; stats.limpeza CONCLUIDA nunca é rebaixado por falha posterior. Nova etapa AND02 Retorno apos limpeza chama retornarAposLimpeza/estadoPosLimpeza,registra apenas booleanos meusPlanos/principal/dialogo/formulario/menu/teclado/saida,exige painel ativo sem camadas superiores e usa o mesmo executarBackVerificado. Pré-condição residual é BLOQUEADA sem pressionar Back. Após última conexão WebView,IME é medido outra vez no contexto nativo antes da única ação; não se reconecta WebView entre essa medida e o Back. Não fecha camada residual por conta própria nem repete Back. Transição válida exige painel inativo,principal visível e nenhuma camada/saída/IME residual. Hierarquia incorreta continua REPROVADA. Em falha funcional,pode observar estado posterior sem operações mutáveis; erro de leitura secundário não mascara erro primário. Sem recuperação após timeout/identidade.
Arquivos funcionais desta intervenção restritos a scripts/android/cenarios/and02.cjs e tests/android-appium-runner.test.cjs; cliente e produção não alterados. Quatro testes novos: limpeza preservada quando navegação falha,transição válida com um Back,pré-condições residuais parametrizadas sem Back e IME surgido após reconexão. Mock anterior reutilizado e ampliado para falha pós-limpeza. Base556→560 prevista,não executada/coletada. Capabilities,timeouts,isolamento,Smoke,AND01 e política de evidências intactos. Apenas git diff --check; sem testes/Appium/ADB/build/publicação. Limitação: sem estados físicos antes/depois da falha original,causa concreta permanece indeterminada; se novo relatório mostrar regressão real,aguardar autorização de correção separada.
AUT01.5.9 corrigido: PRE42/33 POS59/36,+17/+3pp operador. Nesta etapa POS/INPUT/OUTPUT/proporção/contexto/capacidade/logs bytes/crescimento/retrabalho indisponíveis com método confiável. Operador: npm.cmd run check e comando AND02 já documentado,no pacote.test com UDID explícito.


### AUT-AND-01.5.10 - Sequencia refinada pelo operador
Aplicado pseudocodigo fornecido: exigir limpeza CONCLUIDA, capturar DOM sem troca de contexto, validar camadas, confirmar identidade em nativo, consultar IME/foreground, enviar um Back, verificar foreground/IME, reconectar WebView e comprovar transicao DOM. Removida a consulta nativo-WebView inicial redundante do snapshot, que podia invalidar a observacao de foco antes da acao. Teclado null no snapshot significa nao consultado, nunca falso inferido; valores nativos reais sao acrescentados no checkpoint e aposBack. Sem retry ou aumento de limites. Testes existentes adaptados e ordem DOM-identidade-IME-Back-WebView explicitamente verificada; quantidade560 prevista mantida, sem execucao. Causa fisica anterior continua indeterminada. Sem nova medicao DF3 fornecida para esta continuacao; referencia anterior59/36 nao tratada como nova leitura.

## AUT-AND-01.5.13 - Diagnostico dirigido - 21/12/2026
Regularizacao incremental: o refinamento anteriormente rotulado como continuacao AUT-AND-01.5.10 corresponde a AUT-AND-01.5.11. Preservado o historico; DF3 operador .10 59/36 -> 64/36; .11 00/36 -> 18/39. AUT-AND-01.5.12 ocorreu sem acionamento do Codex e reuniu diagnosticos fisicos; nao atribuir implementacao a essa etapa.
Evidencias informadas pelo operador: HOM-AND02-01 (exclusao/Back manuais), DIAG-01 (segunda tentativa valida, exclusao manual/um ADB Back), DIAG-02 (exclusao manual/Appium ativo/voltarNativo) APROVADOS. DIAG-03 (cadastro manual/exclusao automatizada/retornarAposLimpeza) REPROVADO com limpeza CONCLUIDA, um Back, BACK_HIERARQUIA_INVALIDA; DIAG-04 Back ADB apos encerrar sessao APROVADO sem reiniciar app; DIAG-05 exclusao automatizada/ADB Back/sessao ativa REPROVADO, limpeza confirmada, CONDICAO_AUSENTE. DIAG-06 NAO EXECUTADO.
DIAG-03: meusPlanos=true/principal=false antes/depois; dialogo/formulario/menu/saida=false; IME=false, foreground=true, sem timeout HTTP/estado remoto desconhecido. Falha isolada, nao exclusivamente press_keycode nem leitura DOM; ADB nao resolveu. Foreground nao prova foco e dialog[open] nao observa confirmacao nativa.
Leitura tecnica: excluirRegistroExecucao aceita uma vez /alert/accept no contexto WebView e nao comprova encerramento nativo. script.js confirma, remove e atualiza status, sem retorno automatico. MainActivity apenas herda BridgeActivity. android-back.js prioriza dialogos, managers com formulario visivel, retornoInterface.menuAberto e Meus Planos. Executor usa classe body.menu-lateral-aberto; mobile.js usa painelLateral.hidden. Divergencia de observacao comprovada, nao causa fisica comprovada. Driver Android instalado context/exports.ts:174-181 encerra Chromedriver ao sair da WebView com recreateChromeDriverSessions=true. Sucesso da troca nao prova entrega do Back. Codigo de proxy Chromedriver nao prova estado interno do binario/WebView.
Decisao: causa raiz INDETERMINADA; hipoteses restantes confirmacao nativa/foco/estado Chromedriver-WebView. Sem correcao especulativa, mudanca de producao, APK, dependencias, capacidades ou timeouts globais. Excluir/confirmar permanece em Meus Planos; um Back deve retornar a principal sem camada superior.
Novo scripts/android/diagnostico-confirmacao.cjs e opt-in, isolado do AND02 completo: smoke/identidade, cadastro sintetico pela UI, exclusao original com marcador/ID, comprovacao independente de limpeza e retornarAposLimpeza original. Nenhum Back de preparacao: IME residual bloqueia pelo contrato existente. Sem retries ou recuperacao mutavel. Falha preserva limpeza e registro pendente; finally encerra somente sessao propria, sem excluir novamente. Nao captura telas. Pasta UUID exclusiva em test-evidence/aut-and-diagnostico, report.json e foco.json com flag wx. Incluir nos backups.
Coleta read-only ADB dumpsys window windows antes/depois de accept, troca de contexto e Back, apenas foco/appFocado HOMOLOGACAO/OUTRO/NULO/INDISPONIVEL; nao salva dumpsys, titulos, IDs de janelas ou mensagens remotas. Falha de coleta nao substitui erro original. Limite local5s por leitura, sem sleeps. Coleta altera timing e consome parte do deadline HTTP existente: nao usar como homologacao nem inferir causa de resultado isolado. Foco HOMOLOGACAO nao diferencia janela de confirmacao do mesmo pacote.
Evidencia ainda necessaria: foco efetivo sincronizado com accept/context/Back, ausencia real de confirmacao nativa e rastreio da entrega do unico Back ao Capacitor. Este diagnostico cobre somente o primeiro item; nenhum mecanismo confiavel de observacao dos outros dois foi comprovado nesta leitura. Se o foco continuar HOMOLOGACAO, nao repetir ADB/Back como correcao; avaliar captura dirigida do fluxo nativo/Chromium sob nova autorizacao. Nao afirmar que falta de alerta DOM resolve esses itens.
Lacuna separada capturarTela(): pacote e verificado antes de screenshot, mas nao atomicamente junto a captura nem identidade da janela/Activity; possivel TOCTOU, nao incidente comprovado. Politica atual nao alterada e nao ampliada nesta intervencao.
CHECK560/560 e referencia informada, nao executada pelo agente. Nenhum teste adicionado/adaptado, pois nao ha correcao comprovada; testes existentes preservados. Novo diagnostico apenas revisado estaticamente, execucao pendente do operador. CPD08 permanece aberto. Sem teste/Appium/ADB/Gradle/build/commit/push/merge pelo agente.
DF3 PRE00/39 operador; POS nao fornecido. SOL6.1 Baixo solicitado, modelo/effort efetivos nao confirmados. X/Y/Z completo, capacidade/contexto/crescimento liquido, consumo5h/semanal e logs bytes indisponiveis. INPUT~18000/OUTPUT visivel~15000 tokens, razao~0,83: estimativa manual de ordem de grandeza do texto/comandos/saidas, nao tokenizer/faturamento; logs nao somados. Zero causas corrigidas, zero novas homologacoes; retrabalho quantitativo indisponivel.

## AUT-AND-01.5.14 — Investigação do Back Android

**Resultado:** causa raiz indeterminada. Branch `feat/android-apk` confirmada localmente, CKP-369, CPD-08 aberto. Nenhuma homologação funcional ou mudança de produção, executor ou testes. CHECK 560/560 é histórico, não reexecutado.

### A–F. Evidências, primeira divergência e hipóteses

- **Manual:** HOM-AND02-01 confirma exclusão pela UI, permanência em Meus Planos e retorno com um Back manual; DIAG-01 e DIAG-02 mostram que ADB e Appium, respectivamente, também entregam o retorno após exclusão manual nas condições observadas. DIAG-03 reproduz a falha sem a sequência inicial completa do AND02. DIAG-05 reproduz com ADB durante a sessão ativa: trocar o emissor não resolve. DIAG-04 foi um segundo Back, após teardown; não separa efeito do teardown de uma camada consumida no primeiro Back. DIAG-06 não foi executado.
- **Automatizado:** no [relatório AND02 materializado](../test-evidence/aut-and/2026-12-21T21-43-42-180Z-02783b5b-dddc-4733-9126-a1a7e1ee8fbe/report.json), `GET /alert/text` e um `POST /alert/accept` têm HTTP 200. A consulta do marcador confirma ausência; a etapa de limpeza é aprovada. A WebView muda para nativo, Activity/pacote são validados, IME está falso e foreground verdadeiro; há um `press_keycode` na etapa pós-limpeza, com HTTP 200, e retorno à WebView para verificar DOM. Meus Planos permanece ativo; principal não visível; `BACK_HIERARQUIA_INVALIDA`; teardown aprovado. O total de Back do cenário inclui etapas anteriores e não representa repetição no pós-limpeza.
- **Primeira diferença observável:** aquisição/acionamento de Excluir pela WebView e aceitação W3C, versus toque e confirmação manual. A remoção converge nos dois fluxos. O primeiro desfecho divergente comprovado é a navegação após Back; não há observação entre a resolução de `confirm()` e a entrega do Back que localize a fronteira da falha. HTTP 200 do UiAutomator2 não confirma execução do callback nem do listener JS.
- **Cadeia local:** [excluirRegistroExecucao](../scripts/android/appium-client.cjs#L212) relocaliza registro/ID após identidade e troca, clica, valida texto e aceita. O [handler Meus Planos](../script.js#L3070) confirma, [remove](../script.js#L1124), [persiste e emite evento](../script.js#L949); o [assinante](../script.js#L4141) recompõe Financeiro e início, e [atribuirStatus](../script.js#L1731) muda texto/classes. Esses trechos não ordenam navegação. O [handler dashboard](../script.js#L4084) é distinto e não é acionado pelo XPath restrito ao painel.
- **Fronteira nativa:** [MainActivity](../android/app/src/main/java/com/checking/app/MainActivity.java#L5) só herda BridgeActivity. O [Bridge local](../node_modules/@capacitor/android/capacitor/src/main/java/com/getcapacitor/Bridge.java#L287) instala o WebChromeClient cujo [onJsConfirm](../node_modules/@capacitor/android/capacitor/src/main/java/com/getcapacitor/BridgeWebChromeClient.java#L173) exibe AlertDialog; o botão positivo fecha a janela antes de resolver JsResult. O [código público do ChromeDriver](https://chromium.googlesource.com/chromium/src/%2B/main/chrome/test/chromedriver/chrome/devtools_client_impl.cc) aceita via `Page.handleJavaScriptDialog`. Essas são rotas diferentes; falta provar o que o binário e a WebView efetivos fizeram com a janela nativa. O driver local, em `appium-android-driver/lib/commands/context/exports.ts:174,380`, suspende o proxy e tenta parar Chromedriver com a capacidade atual; absorve falha de parada, logo HTTP 200 não prova o descarte efetivo. O [AppPlugin local](../node_modules/@capacitor/app/android/src/main/java/com/capacitorjs/plugins/app/AppPlugin.java#L46), quando recebe Back com listener, emite `backButton` e evento DOM `backbutton`.
- **Controlador:** [android-back.js](../android-back.js#L82) prioriza pilha de diálogos abertos/conectados, formulário dos managers, menu por `!painelLateral.hidden`, Meus Planos e saída. O [snapshot do executor](../scripts/android/cenarios/and02.cjs#L9) usa visibilidade de `dialog[open]`, seletores de fichas e classe do corpo para menu. O [setter](../mobile.js#L194) normalmente atualiza juntos `hidden` e classe, mas regras diferentes não provam igualdade em runtime. [retornarPaginaInicial](../mobile.js#L305) remove as classes e a chave persistida e emite `check:inicio-retornado`; o [listener de recomposição](../mobile.js#L1501) ajusta carrossel, sem reabrir Meus Planos.
- **Bloqueio independente .13.1:** [report.json](../test-evidence/aut-and-diagnostico/2026-12-22T03-18-26-206Z-6da8fd80-c384-4d28-aaa8-62824c7a724c/report.json) e [foco.json](../test-evidence/aut-and-diagnostico/2026-12-22T03-18-26-206Z-6da8fd80-c384-4d28-aaa8-62824c7a724c/foco.json) mostram smoke/identidade, leitura de visibilidade negativa, zero mutações/Back, foco vazio e DELETE 200. A [guarda](../scripts/android/diagnostico-confirmacao.cjs#L22) para na primeira leitura de `.grade-cards` e não observa o restante pelo curto-circuito. `noReset` não impede relançamento com `forceAppLaunch`; a [restauração pré-render](../index.html#L51) e [restaurar página](../mobile.js#L256) podem ocultar a grade por estado persistido; o [CSS](../style.css#L6968) também a oculta em Meus Planos. A sequência real não registra chave/classes ou uma série temporal para separar restauração, outra tela e carregamento. O [smoke](../scripts/android/cenarios/smoke.cjs#L10) confirma título/origem/body, não prontidão da tela inicial. Ao contrário do [AND02-00](../scripts/android/cenarios/and02.cjs#L93), o isolado não tenta preparar a raiz via Back, e não deve passar a fazê-lo nessa comparação.
- **Limites:** a [coleta antiga](../scripts/android/diagnostico-confirmacao.cjs#L59) só inicia em `/alert/accept`, não distingue janela do mesmo pacote de Activity, não confirma foco da WebView e não registra chegada ao bridge. ADB síncrono antes do fetch e depois dos headers altera cadência, inclusive dentro do prazo HTTP; o instante anotado antecede a leitura. Não usar sucesso com a sonda como prova de correção. Os [mocks](../tests/android-appium-runner.test.cjs#L153) simulam remoção e mudança de camada em memória; [testes de contrato](../tests/android-appium-runner.test.cjs#L222) validam ordem/Back único/limpeza, não reproduzem AlertDialog, foco ou despacho físico. Seis recursos relevantes no staging local de Android são byte a byte iguais aos arquivos fonte; não há atestado do APK instalado. Versões confirmadas na .13.1: Android 16, Appium 4.1.0 e UDID histórico; versões efetivas da WebView, ChromeDriver e arquivo instalado não confirmadas nesta intervenção.

| Hipótese | Classificação | Evidência ou lacuna |
| --- | --- | --- |
| H01 — confirmação automatizada produz estado diferente | PROVÁVEL | Rotas distintas no código e diferencial físico ligado à exclusão; clique e aceitação ainda estão confundidos. |
| H02 — camada/janela nativa residual | INDETERMINADA | Remoção confirma resolução JS, não dispensa janela; sem identidade da janela antes do Back. |
| H03 — WebView não recupera foco | INDETERMINADA | Foreground e IME negativo não medem foco da janela/controlador WebView. |
| H04 — troca WebView → nativo interfere | INDETERMINADA | Troca/teardown de proxy reais no código; HTTP 200 e sucesso em controles não descartam interação com o alerta. |
| H05 — consumo anterior ao Capacitor | INDETERMINADA | ADB e Appium falham no fluxo automatizado; falta o sinal do callback/bridge. |
| H06 — ramo de diálogo/ficha/menu | INDETERMINADA | Leituras negativas do executor não equivalem aos predicados completos do controlador. |
| H07 — retorno ocorre e depois é revertido | INDETERMINADA | Não encontrado caminho direto de reabertura nos trechos lidos, nem trilha de evento/classe durante o Back. |
| H08 — falso negativo de seletor como explicação exclusiva | DESCARTADA COM EVIDÊNCIA | DIAG-03/05 também permaneceram visualmente em Meus Planos; lacuna de leitura das camadas permanece em H06. |
| H09 — corrida após aceitar/renderizar | INDETERMINADA | Persistência e publicação do evento são síncronas no código local; foco, composição e despacho nativo não foram sincronizados nas evidências. |
| H10 — pré-condição inicial incompatível nesta rodada | CONFIRMADA | `.grade-cards` não visível na única leitura; causa da não visibilidade não confirmada. |
| H11 — diferença de arquivos instalados | INDETERMINADA | Staging local confere, mas não foi comparado ao APK efetivamente instalado. |

### G. Um experimento prioritário, não autorizado para execução

**DIAG-AND02-06, comparação emparelhada.** Mesmo aparelho/APK, configuração, navegação e alvo, com uma sessão por braço e um marcador sintético distinto por braço; reutilizar os helpers de identidade, clique de exclusão/validação do texto, consulta do marcador e retorno verificado. A única ação experimental que muda é a aceitação: braço manual toca “OK” enquanto a sessão permanece na WebView, sem `/alert/accept`; controle usa um `/alert/accept`, sem toque. Um clique Excluir e no máximo um Back medido por braço, nunca um segundo Back. O controle é necessário para não comparar com uma rodada histórica sem o mesmo APK atestado e sem a mesma coleta. Se o braço manual já ficar bloqueado, interromper, não executar o controle. Não substituir o Back por clique, evento ou código de navegação.

**Comando proposto, ainda não implementado, não executar com o script atual** (a opção abaixo requer aprovação e preparação separadas; a CLI atual a rejeita):

```powershell
$udidHom = Read-Host 'UDID atual confirmado do Galaxy M55 de homologação'
node scripts/android/diagnostico-confirmacao.cjs --udid $udidHom --package com.checking.app.test --cenario AND02 --experimento DIAG-AND02-06
```

| ID/local | Pré-condição e ação autorizável | Evidência e resultado esperado |
| --- | --- | --- |
| D06-01 / sessão e painel | Appium pronto, aparelho desbloqueado, identidade retorno+pacote+Activity, WebView e origem autorizadas. Validar após criação, sem Back preparatório: raiz pronta ou painel Financeiro já aberto, sem qualquer camada/IME; transição inicial somente pelas condições existentes e navegação oficial. Verificar mesma versão/identidade de instalação nos dois braços; iniciar sondas antes do clique. | Registrar contexto efetivo e bits separados de raiz, Meus Planos, restauração, painel e camadas. Em estado indefinido, homônimo, transferência de contexto não confirmada ou pacote divergente, parar antes de criar/excluir. |
| D06-02 / confirmação | Um registro exclusivo de baixo valor criado na UI por braço. Validar marcador/ID e texto exato antes de aceitar, sem trocar contexto enquanto confirmação pendente. Somente o operador toca OK no braço manual; no controle somente o executor aceita. Não aceitar alerta desconhecido. | Instantes do clique/aceitação e contagem zero do marcador; observar presença/ausência da janela nativa pelo identificador discriminante, não apenas pacote, e foco antes/depois. Se o sinal não for confiável, registrar indisponível, nunca inferir ausência. |
| D06-03 / Back e navegação | Mesma sequência WebView → nativo dos dois braços, limpeza confirmada, sem camada/IME, identidade segura e janela correta. Se houver janela residual ou foco inseguro, bloquear o Back. Caso seguro, emitir um Back original e não repetir. | Registrar envio/HTTP, foco perto do despacho, evento DOM `backbutton` (sinal do caminho do plugin local, não entrada direta no handler), `check:inicio-retornado` e mudanças de classe do painel na própria página; sondas passivas e temporárias, sem modificar DOM/handler, sinais indisponíveis explícitos. Comparar estado final e permanência antes da ação. |
| D06-04 / encerramento | Confirmar zero do marcador ou registrar `PENDENTE`; cancelar manualmente confirmação que permaneça aberta apenas se claramente pertencer ao registro exclusivo e sem usar Back. Nunca repetir exclusão nem tentar limpeza automática depois de operação incerta. Encerrar somente a sessão própria em finally. | Relatar teardown separadamente e preservar marcador sintético se pendente para limpeza manual após verificar estado. Dois JSON sanitizados por braço em pasta exclusiva, com tempos de coleta, versão/identidade técnica, códigos, contagens e bits; sem dumpsys, HTML, conteúdo financeiro, IDs de janelas ou logs brutos persistidos. |

**Interpretação pré-definida:** manual passa e W3C falha sob o mesmo protocolo → confirma diferencial ligado à aceitação nessas condições; ainda não identifica sozinho o mecanismo. Janela de confirmação persiste só no W3C ou foco diverge antes/depois da troca → localizar H02/H03/H04; não enviar Back com camada visível. Ambos falham → aceitação W3C não é necessária nessas condições; investigar etapa comum e primeiro sinal divergente. Ambos passam → não reprodução; não declarar correção, pois a sonda/cadência pode alterar H09. Com Back emitido, evento DOM presente separa o caminho do plugin de um bloqueio antes dele; evento ausente com sonda íntegra não distingue por si só callback Android de entrega à WebView. Evento presente sem retorno orienta H06; retorno observado e classe reaparece orienta H07. Coleta passiva deve marcar instantes de início/fim e não interpor chamadas síncronas no wrapper HTTP; sua presença deve ser igual nos dois braços. Se a janela/evento não puderem ser observados de forma confiável ou se a versão não puder ser atestada, registrar o limite sem inventar mecanismo.

### H–L. Correção condicional, regressões e DF3

**Correção possível, sem autorização de implementação:** se o contraste comprovar que apenas o aceite W3C resolve JS sem dispensar a janela que consome Back, restringir ao [excluirRegistroExecucao](../scripts/android/appium-client.cjs#L212) o acionamento nativo verificável do botão de confirmação da janela pertencente à Activity autorizada (identidade, texto exato e botão único, sem fallback). Antes de propor como implementável, comprovar disponibilidade do alvo **sem fechar o alerta na troca de contexto**, e comprovar dispensa/foco e limpeza independentemente. Se a divergência só surgir na troca, investigar/ajustar somente o handoff em [selecionar](../scripts/android/appium-client.cjs#L115) e [retornarAposLimpeza](../scripts/android/cenarios/and02.cjs#L15); nada autoriza alterar capacidade global. Se ramo interno for comprovado, corrigir apenas o predicado/ramo causador e validar com novas evidências; produção está fora desta fase. Se só houver o bloqueio inicial, desambiguar a [pré-condição](../scripts/android/diagnostico-confirmacao.cjs#L22) com leituras e motivo específico, sem normalizar a interface via Back artificial. Nenhum caminho introduz navegação automática pós-exclusão.

**Impacto estimado:** baixo e localizado para melhorar observabilidade inicial; médio a alto para substituir aceite e verificar foco/identidade (dependência de UI nativa e driver); potencial transversal se o defeito estiver no handoff compartilhado entre cenários. Sem previsão numérica de consumo ou alteração global. Ver [executarBackVerificado](../scripts/android/cenarios/and02.cjs#L37), [tecladoVisivel](../scripts/android/appium-client.cjs#L226), [voltarNativo](../scripts/android/appium-client.cjs#L238), [confirmarActivityHomologacao](../scripts/android/appium-client.cjs#L249) e [classificação do runner](../scripts/android/appium-runner.cjs#L27). Não ampliar para layout/scroll snap sem trilha que justifique.

| ID/local | Pré-condição e ação futura | Esperado / observação |
| --- | --- | --- |
| R01 / Financeiro físico | Registro sintético, sem superior; excluir manualmente, confirmar, observar antes de Back, enviar um Back. | Registro ausente, painel permanece até Back; principal depois, sem saída. Controle manual. |
| R02 / Executor físico + cliente | Mesmas condições; excluir pela UI automatizada e enviar um Back, monitorar a ordem. | Identidade, confirmação única, ausência do marcador, janela dispensada, painel até Back, principal após Back. Sem retry. |
| R03 / Confirmação nativa | Abrir confirmação do sintético, cancelar. | Registro e painel preservados, sem retorno automático, sem aceite. |
| R04 / Camadas e IME | Cada condição isolada: confirmação nativa, diálogo HTML, ficha, menu ou IME. | Verificador bloqueia sem Back quando superior ativa; não confunde origem/foreground com foco. |
| R05 / Persistência | Marcador único e controle sintético distinto; executar exclusão e cenário de falha após limpeza. | Apenas marcador alvo some; controle preservado; falha de navegação não rebaixa limpeza. |
| R06 / Outros módulos | Painéis Estudo, Rotina, Compromisso e Lembrete, com rascunhos fictícios; repetir hierarquia homologada. | Fechar apenas camada esperada, manter isolamento de dados e saída somente na raiz. |
| R07 / Identidade | Em mock, pacote pessoal/Activity/ID divergentes; no físico somente variante test. | Bloqueio anterior a ação mutável/Back; nenhum acesso físico ao pacote pessoal. |
| R08 / Diagnóstico | Raiz pronta, Financeiro já aberto, e estado incompatível demonstrado. | Estados elegíveis distinguidos; incompatível bloqueia com motivo, zero mutações/Back e teardown próprio. |

Todos os critérios propostos: **Pendentes (0/8 executados)**. Preservar CHECK 560/560 e cenários existentes; rodar apenas testes afetados quando a causa orientar, executar regressão do escopo autorizado na homologação, mobile 360×800/390×844 quando aplicável, execução física e Playwright pelo operador até nova autorização. Nenhum teste criado ou executado aqui.

**DF3:** PRE de referência 06/40, não confirmado; POS não informado. Raciocínio Alto solicitado; modelo efetivo GPT-6.2-sol informado pelo ambiente, esforço efetivo indisponível. X/Y/Z completo, capacidade, ocupação/crescimento líquido, consumo observado, logs e retrabalho quantitativo indisponíveis; zero causas corrigidas e zero homologações. Estimativa textual arredondada: INPUT lido ~15 mil tokens, OUTPUT visível incluindo comandos ~8 mil, razão ~0,53; ordem de grandeza por volume de texto, não tokenizer/faturamento. Logs separados, não somados.


## AUT-AND-01.5.15 — Implementação do experimento
Somente diagnóstico opt-in implementado; nenhuma correção de produção ou mudança de capacidades. Reuso de identidade, exclusão por marcador/ID, consulta de limpeza e retorno verificado. No braço manual não há /alert/accept; no controle há um e a resolução W3C é checada sem nova ação. Back é contabilizado apenas depois da guarda observacional. Identidade de instalação é comparada por hashes dos APKs via ADB somente leitura. Janela de confirmação é correlacionada por troca de janela focada/visível da mesma Activity enquanto o alerta conhecido está pendente, nunca só por pacote. Sonda de DOM é passiva, com expiração independente se o contexto não permitir remoção.
Quatro testes unitários preparados, não executados: modalidades/texto inválido/encerramento, seleção/classificação, guarda de Back e pré-condição/parser. CHECK histórico 560/560; nenhum novo total homologado. Operação e riscos em [AUT-AND-01-EXECUTOR](AUT-AND-01-EXECUTOR.md#aut-and-01515--diag-and02-06). CPD-08 aberto.


## AUT-AND-01.5.17 — Fonte da sonda de foco
A evidência física do operador distingue ausência dos campos em `dumpsys window windows` de presença em `dumpsys window`. Mudança restrita à leitura/parser do DIAG-AND02-06; sem inferir ausência de janela residual pela Activity ou por nome de pacote. Visibilidade e display precisam corroborar o token na lista de janelas. Formatos ainda não evidenciados em execução, conflitos e nulos bloqueiam. [Procedimento](AUT-AND-01-EXECUTOR.md#aut-and-01517--consulta-de-foco-do-diag-and02-06); causa do Back não reavaliada.


## AUT-AND-01.5.19 — Confirmação nativa: bloqueio de implementação
O [comparativo DIAG-AND02-06](../test-evidence/aut-and-diagnostico/2026-12-22T03-57-46-234Z-6c18d3a0-077b-4efe-95ae-bec6362db407/comparacao.json) confirma mesmo APK: A manual encerrou janela, limpou registro e voltou com um Back; B W3C limpou registro, teve HTTP 200 no aceite e 404 no alerta posterior, mas manteve janela residual em NATIVE_APP, bloqueando antes de Back. A causa interna não foi estabelecida. O sinal de reativação do painel em A não é necessário para esta conclusão.
O Capacitor local instala AlertDialog com mensagem e ação positiva que dispensa a janela antes de confirmar JsResult. UiAutomator2 local oferece `mobile: listWindows` e documenta `window-id` em XML. Isso não comprova `android:id/message` ou `android:id/button1` no APK/aparelho nem demonstra vínculo com o token de foco da sonda. Em A e B a troca nativa ocorreu depois da confirmação; em operação com o alerta pendente, a capacidade atual recria a sessão ChromeDriver ao sair da WebView, e não há evidência de sobrevivência do alerta à troca.
Decisão: não implementar clique, seletor, fallback, alteração de capability ou mudança no AND02 operacional. Próxima evidência, apenas sob autorização própria: pré-sonda física sobre um sintético exclusivo, abrir Excluir, verificar texto W3C sem aceitar, registrar janela focada, trocar para NATIVE_APP e verificar se a mesma janela continua focada. Inspecionar somente a janela nativa de homologação (sem capturas), obter assinatura sanitizada da mensagem e do botão positivo único, pacote exato, identificação comum de janela/display e estados visível/habilitado; se não houver prova, parar. Não clicar, não enviar Back; cancelar manualmente apenas o alerta conhecido se ainda aberto, registrar o sintético pendente e encerrar a sessão própria. Reaproveitar o parser de foco já homologado, sem persistir XML/dumpsys bruto.


## AUT-AND-01.5.21 — Confirmação nativa operacional
AUT-AND-01.5.20 (operador, sem acionamento Codex, consumo zero reportado): no M55/Android 16 o alerta sobreviveu à troca nativa mantendo o token ADB, Activity e display. A fonte nativa confirmou `android:id/message`, `button1` e `button2`, texto/classes/pacote exatos e WindowId comum. Houve cancelamento manual, não clique positivo automatizado. Não reutilizar, nem excluir automaticamente, AUT-DIAG20-NATIVO; permanência ainda não comprovada.
O executor usa `dumpsys window` via módulo compartilhado, captura referência principal, revalida o token da confirmação ao trocar de contexto e antes do clique; cruza o WindowId dos controles com a janela do pacote ativo/focado no mesmo display via `mobile: listWindows`, sem capturas. O modelo do APK UiAutomator2 server 11.7.14 instalado foi inspecionado e contém displayId/windowId/isActive/isFocused. Token ADB e WindowId nunca se igualam diretamente. Consultas separadas deixam uma pequena janela de corrida; campos ausentes, elemento obsoleto ou identidade conflituosa bloqueiam, sem fallback.
Após um único clique positivo, exige janela principal novamente única e focada (token e WindowId de referência), reconecta a WebView e verifica o marcador antes do Back já existente. Timeout/resultado não comprovado preserva limpeza pendente, não repete ação e encerra sessão própria. W3C explícito permanece exclusivo da via diagnóstica histórica. Nenhuma mudança em produção, APK, capabilities ou tempos. Quatro testes unitários novos preparados, testes anteriores adaptados à separação W3C e ao metadado ADB; CHECK esperado 574, não executado. Homologação física uma vez sob autorização.

## AUT-AND-01.5.25 — Homologação formal do AND02

Em 22/12/2026, o operador confirmou e autorizou consolidar o encerramento do AND02: **formalmente homologado**, com confirmação nativa operacional aprovada. [Evidências e métricas consolidadas](AUT-AND-01-EXECUTOR.md#aut-and-01525--evidências-homologadas-do-and02). Este aceite atualiza as pendências históricas de homologação, sem eliminar falhas ou bloqueios anteriormente registrados.

Preservar o isolamento do caminho comparativo W3C: a causa interna da janela residual W3C permanece **indeterminada**. A estabilidade observada nas quatro execuções aprovadas não constitui garantia absoluta de ausência de regressões. Não repetir diagnósticos ou execuções aprovadas sem nova evidência concreta.

AND01 e AND02 homologados (2/8); AND03–AND08 pendentes. Permanecem os critérios e dependências da [matriz](AUT-AND-01-MATRIZ.md#aut-and-01525--estado-consolidado-e-próxima-etapa), inclusive o ciclo nativo/WebView previsto no AND04. CPD-08 continua aberto e a regressão acumulada permanece pendente. PROT-TEST-01: N1 documental, E2E dispensado somente nesta intervenção; nenhuma dispensa da regressão acumulada do CPD-08. Nenhum código, executor, teste ou evidência alterado; nenhuma nova execução autorizada por este encerramento. [Base e registro DF3 desta intervenção](CHECKPOINT.md#aut-and-01525--encerramento-formal-do-and02--22122026).

## AUT-AND-01.5.27 — BUG-AND04-01: cancelamento do picker

**Implementado localmente, aguardando validação; não homologado. AND04 bloqueado.** Escopo Mobile, CPD-08 aberto. Falha física 3/3 informada pelo operador; picker `com.google.android.documentsui` / `com.android.documentsui.picker.PickActivity`. Seleção real de PDF/PNG, nome, X, substituição e reabertura previamente aprovados; preservar esses resultados sem inferir aceite do cancelamento.

### Causa funcional e solução localizada

Em [criarCampo](../script.js), o input `arquivoComprovante` tinha tratamento de `change`, mas não de `cancel`. O evento `cancel` do input file propaga aos ancestrais. O handler de `manager.financeiroReceitaDialog` no mesmo arquivo sempre executa `manager.closeForm()`. Em [financeiro/formulario.js](../financeiro/formulario.js), o input compartilhado é criado pela mesma função; o handler `cancel` de `manager.financeiroNovoDialog` sempre chama `cancelarFormularioFinanceiro()`. Ambos interpretavam o cancelamento do descendente como cancelamento do próprio diálogo. Isso explica a convergência da falha entre receita e despesa, independentemente de comprovante anterior.

Correção: listener `cancel` exclusivamente no input compartilhado chama apenas `stopPropagation()`. Não usa `preventDefault`, não altera FileList, comprovante original, campos, tokens financeiros ou persistência; não simula `change`. O evento deixa de alcançar o handler que fecha o formulário. Não foi introduzido estado de picker: um listener por campo, sem novo listener por abertura, token global, timer, debounce ou histórico artificial. Seleção, X e substituição mantêm os handlers existentes. O próximo Back legítimo continua na hierarquia Android existente e pode cancelar o diálogo normalmente, pois esse evento não nasce no input.

Leituras dirigidas: [android-back.js](../android-back.js) registra apenas `App.backButton`, sem ouvir também o evento Cordova; despesa cancela pelo botão existente e receita pelo manager. [MainActivity.java](../android/app/src/main/java/com/checking/app/MainActivity.java) somente estende BridgeActivity. No Capacitor instalado, `BridgeWebChromeClient.showFilePicker` entrega `parseResult` ao callback do arquivo; não chama navegação financeira. `AppPlugin.handleOnBackPressed` emite eventos de Back, não trata resultado do picker. Rotinas de retomada inspecionadas não fornecem um fechamento financeiro direto equivalente. Nenhum desses arquivos foi alterado. Não há evidência física nesta intervenção para afirmar a ordem nativa dos eventos nem excluir um segundo problema de Back; não se presume duplicação de Back como causa.

### Cobertura preparada e limites

[financeiro-formulario.test.cjs](../tests/financeiro-formulario.test.cjs): três casos parametrizados (despesa sem/com comprovante e receita sem comprovante) mais um de isolamento entre formulários. Reutilizam `criarCampo` real extraído e infraestrutura existente; despesa usa o formulário real, receita usa campo real e handler real de cancelamento com fechamento simplificado. A propagação DOM é modelada localmente, sem alterar o dispatch dos testes anteriores. Cobrem três cancelamentos consecutivos, campos intactos, comprovante original/arquivo anterior, nenhuma chamada a adicionar/atualizar/excluir nem mudança de storage, seleção posterior, substituição, X, um listener por input, cancelamento legítimo posterior e ausência de interferência entre formulários. **Nenhum teste executado.** O modelo não comprova DocumentsUI, ordem de eventos da WebView, preservação real de FileList pelo navegador nem Back físico/IME.

### Homologação física preparada — operador

Estado inicial: **0/9 Aprovados, 0/9 Reprovados, 9/9 Pendentes, 0/9 Bloqueados**. Estados aceitos por critério: Aprovado, Reprovado, Pendente ou Bloqueado; envio parcial permitido. Somente após autorização própria e artefato contendo a correção; não fazer build/sync nesta intervenção.

<details><summary>Etapa 1 — cancelamento e integridade (H01–H04)</summary>

| ID / local | Pré-condição | Ação do operador | Resultado esperado | Estado / observações |
|---|---|---|---|---|
| H01 / Meus Planos → Financeiro → Despesa | Nova despesa, campos preenchidos, sem comprovante | Abrir anexo; um Back Android | Fecha somente DocumentsUI; ficha e todos os campos intactos, sem registro gravado | Pendente; defeito funcional |
| H02 / mesma ficha → edição de despesa | Registro de teste com comprovante anterior e valores anotados | Abrir substituição; um Back | Ficha aberta; original/nome/valores preservados; nenhuma atualização/exclusão | Pendente; usar somente registro de teste autorizado |
| H03 / Meus Planos → Financeiro → Receita | Receita não salva, campos preenchidos, sem comprovante | Abrir anexo; um Back | Fecha somente picker; receita e valores intactos, sem gravação | Pendente; fluxo compartilhado |
| H04 / fichas de H01–H03 | Cada picker já cancelado | Próximo Back legítimo; se IME aberto, observar seu consumo primeiro | Hierarquia AND02 preservada; fecha apenas camada esperada, sem saída antecipada | Pendente; não inferir aceite pelo teste DOM |

</details>

<details><summary>Etapa 2 — seleção, reabertura e regressão (H05–H09)</summary>

| ID / local | Pré-condição | Ação do operador | Resultado esperado | Estado / observações |
|---|---|---|---|---|
| H05 / anexo em receita e despesa | Cancelamento anterior, ficha ainda aberta | Reabrir; selecionar PDF e depois PNG sintéticos | Retorno automático, nome correto, campos preservados; seleção não salva ficha | Pendente; validar picker real |
| H06 / mesmo campo | Arquivo selecionado ou comprovante anterior | Cancelar substituição; depois substituir diretamente e remover pelo X | Cancelar mantém anterior; substituir exibe novo; X remove só na ficha sem persistir | Pendente; repetir em receita/despesa aplicáveis |
| H07 / fichas independentes | Formulário com rascunho | Abrir/cancelar picker três vezes; cancelar ficha explicitamente; abrir outra | Sem acúmulo de eventos, ficha fantasma ou estado residual; cancelamento explícito funciona | Pendente; dados alheios preservados |
| H08 / camadas e raiz Android | Pacote de teste e dados seguros | Revalidar AND01/AND02, IME, confirmação de saída/Cancelar/reativação e exclusão autorizada | Uma ação por camada; confirmação e integridade preservadas | Pendente; regressão exigida pelo impacto compartilhado |
| H09 / financeiro → pagamento/comprovantes | Registros sintéticos autorizados e fluxos assíncronos existentes | Revalidar pagamento, anexo, cancelamento e tokens; conferir registros antes/depois | Nenhuma persistência pelo cancelamento do picker; regras e operações assíncronas intactas; pacote pessoal intocado | Pendente; regressão acumulada CPD-08 continua pendente |

</details>

### Comandos PowerShell recomendados — não executados

Executar CHECK antes de avançar. Os comandos abaixo preservam logs/evidências em diretório novo por execução; não substituem a homologação nativa. Não reutilizar diretório anterior. E2E é regressão web Mobile, não prova de seleção/cancelamento Android.

```powershell
$evidenciaAnd04 = Join-Path 'test-evidence' ('bug-and04-01-' + [guid]::NewGuid().ToString())
New-Item -ItemType Directory -Path $evidenciaAnd04 -ErrorAction Stop | Out-Null
npm.cmd run check 2>&1 | Tee-Object -FilePath (Join-Path $evidenciaAnd04 'check.log')
if ($LASTEXITCODE -ne 0) { throw 'CHECK reprovado; não avançar.' }
$env:PLAYWRIGHT_JSON_OUTPUT_FILE = Join-Path $evidenciaAnd04 'e2e-report.json'
try {
    npx.cmd playwright test --project=Mobile-360 --project=Mobile-390 --output (Join-Path $evidenciaAnd04 'artifacts') --reporter=list,json
    if ($LASTEXITCODE -ne 0) { throw 'E2E reprovado; preservar evidências e não homologar.' }
} finally {
    Remove-Item Env:PLAYWRIGHT_JSON_OUTPUT_FILE -ErrorAction SilentlyContinue
}
```

PROT-TEST-01: alteração funcional localizada, não N1 documental; cobertura JS e regressão web Mobile pelo operador, além da validação física específica. Não dispensar regressão acumulada do CPD-08. Riscos residuais: comportamento real da WebView/Activity e eventual emissão independente de Back ainda não observados com a correção; falha persistente exige evidência concreta, não bloqueio global do Back. Nenhum teste/build/sync ou avanço de CPD executado. [DF3 e estado da intervenção](CHECKPOINT.md#aut-and-01527--bug-and04-01--22122026).

## AUT-AND-01.5.35.2 — Integridade dos comprovantes nas fixtures

Preservar a preparação via localStorage do legado inconsistente. Para substituir o recibo, regularizar a despesa na mesma atualização; para novos recibos válidos, cadastrar já como paga. A remoção não exige pagamento. [Estado e limites](CHECKPOINT.md#aut-and-015352--saneamento-e2e-de-comprovantes).

## AUT-AND-01.5.35.4 — Oráculo de saldo nos testes Mobile

A fixture usa 12/12/2026 como data civil de corte: receita em 10/12, pagamento efetivo em 12/12 (vencimento em 11/12) e despesa vencida pendente fora do caixa. O painel principal verifica saldo, não receita bruta; Meus Planos mantém as despesas por competência. As duas superfícies usam a mesma expectativa independente em centavos. [Resultados e pendências](CHECKPOINT.md#aut-and-015354--saneamento-e2e-do-saldo-financeiro).

## AUT-AND-01.5.35.9 — Contratos E2E dos formulários

Usar ordem visual em vez de adjacência DOM para o comprovante e relógio civil para expor cada competência corrente, sem simular navegação indisponível. Preservar o teste da origem Início enquanto o controle de pagamento estiver ausente. [Diagnóstico e cobertura](CHECKPOINT.md#aut-and-015359--integridade-dos-formulários-financeiros).

## AUT-AND-01.5.35.13 — Pagamento somente em Meus Planos

Por decisão expressa do proprietário, o painel principal do Financeiro no Início é de consulta e não oferece pagamento direto. Substitui a expectativa anterior de pagamento nas duas origens. A .14 adequa somente o teste. [Estado](CHECKPOINT.md#aut-and-0153510-a-14--pagamento-somente-em-meus-planos).

## AUT-AND-01.5.35.30 — Respeitar hidden na identificação da parcela

Restringir a correção Mobile à identificação marcada como hidden, sem mudar a regra compartilhada dos rótulos ou a aparência do input de arquivo. [Evidências e estado](CHECKPOINT.md#aut-and-0153530--artefato-visual-no-formulário-de-despesas).


## PROT-FLUXO-01 - Decisão de governança técnica

Data: 23/12/2026.
Estado: aprovado pelo proprietário.

Motivação: evitar dispersão de tarefas, acúmulo de alterações não versionadas, consumo desproporcional de recursos e perda de continuidade.

Decisão: estabelecer fila única de resolução, com critérios objetivos de encerramento, controle de dependências, preservação incremental e validação proporcional ao impacto.

Estados operacionais:
- Em execução: tarefa ativa.
- Concluída: critérios de aceite satisfeitos e progresso preservado.
- Adiada: justificativa, progresso e condição de retomada registrados.
- Cancelada: decisão autorizada e justificada.

Dependências bloqueadoras exigem documentação e autorização antes de interromper a tarefa ativa.

Falhas encontradas durante testes devem ser classificadas e tratadas sem expansão automática do escopo.

A condução técnica, a sequência operacional e o controle de dependências cabem ao assistente. Regras de negócio, mudanças de escopo, aceites e publicações permanecem sob autoridade do proprietário.


## CPD-08.5.8 — Consulta mensal Mobile em Meus Planos

- Reutiliza criarMesSelect (janela móvel centrada na competência selecionada), filterRecords, o gráfico e renderizarResumoFinanceiro. A competência é de sessão no painel; o Início permanece na data civil atual. Filtro e ordem são de sessão e aplicados somente à lista por cópia, com empate por ID.
- Os seletores usam dialog modal, foco no item atual e retorno ao acionador. A camada Android existente consome Back pelo diálogo superior; nenhuma mudança em android-back.js.
- O resumo mantém competência de vencimento e caixa por dataPagamento; operações existentes disparam a renderização sem redefinir competência. Comprovantes, Extrato e Guardar não foram modificados.
- Teste direcionado: financeiro-consulta.spec.cjs, com Back simulado; financeiro-integridade.spec.cjs adaptado para selecionar Receitas onde necessário. Conferência física do Back e capturas Mobile ainda pendentes. As referências visuais de Meus Planos podem divergir pela barra intencional; não atualizar automaticamente.

### Validação do operador

Primeiro, npm.cmd run check. Depois, somente Mobile-360 e Mobile-390, com execução exclusiva:

```powershell
$evidencia = Join-Path 'test-evidence' ('CPD-08.5.8-' + [guid]::NewGuid().ToString('N'))
New-Item -ItemType Directory -Path $evidencia -ErrorAction Stop | Out-Null
$env:PLAYWRIGHT_JSON_OUTPUT_FILE = Join-Path $evidencia 'resultado.json'
try {
    npx.cmd playwright test financeiro-consulta.spec.cjs financeiro-integridade.spec.cjs --project=Mobile-360 --project=Mobile-390 --output "$evidencia/artefatos" --reporter=list,json
} finally {
    Remove-Item Env:PLAYWRIGHT_JSON_OUTPUT_FILE
}
```

Checklist físico (0/4 aprovados, 4 pendentes; repetir nos dois viewports e Android quando o pacote estiver autorizado):

| ID | Local e precondição | Ação | Resultado esperado | Estado/observação |
|---|---|---|---|---|
| M01 | Meus Planos → Financeiro, painel aberto em 360×800 e 390×844 | Inspecionar barra após o gráfico e tocar os quatro controles | Linha esmeralda preservada, quatro controles na mesma linha, alvos acessíveis, sem corte, e estado de filtro nítido | Pendente; refinamento visual |
| M02 | Financeiro, com parcelas de dezembro e janeiro e mês vazio conhecido | Abrir calendário, escolher janeiro, mês vazio e dezembro; alternar filtro e cada uma das quatro ordens | Painel, gráfico e progresso acompanham o mês; lista sem mistura de tipos, desempate estável e saldo independente dos controles da lista | Pendente; requisito novo |
| M03 | Financeiro em mês diferente do atual, despesa pendente com outra parcela no cadastro | Editar, pagar, reverter e excluir um registro de teste | Competência preservada; só a parcela alvo muda; saída de caixa pela data efetiva; Início continua consulta atual, sem pagamento | Pendente; regressão funcional |
| M04 | Financeiro Android, seletor de competência ou ordem aberto | Pressionar Voltar uma vez para cada seletor; repetir com formulário aberto | Fecha apenas a camada superior, retorna foco ao acionador e conserva filtro, ordem e contexto; cancelamento do formulário continua funcionando | Pendente; Back físico não substituído pelo teste simulado |

## CPD-08.5.8.1 — Centro e seleção independentes

A competência selecionada não recentra a janela compartilhada. Só o calendário financeiro passa centro explícito. [Estado](CHECKPOINT.md#cpd-08581--compatibilidade-do-check).

## CPD-08.5.10 — Correções dos testes direcionados
- Fixture de financeiro-consulta.spec.cjs corrigida com prioritaria: false nas duas operações de cadastro.
- A validação obrigatória de prioridade do código de produção foi preservada.
- Medição geométrica inicialmente executada durante a animação meusPlanosRotacao3D de 550 ms.
- Teste sincronizado com a conclusão da animação específica por getAnimations e finished, sem espera fixa.
- Todas as exigências geométricas originais preservadas.
- Nenhuma alteração de CSS ou código de produção para resolver essas reprovações.
- Mobile-360 e Mobile-390 aprovados na reexecução: 2/2 em 21,7 segundos.
- Os 68 testes anteriormente aprovados foram preservados.
### HOM-085-F01
Falso positivo decorrente da interpretação incorreta do fluxo de pagamento.
Marcar paga seguido de Pagar realiza pagamento direto. O aviso adicional de ausência de comprovante pertence ao formulário aberto pela opção Anexar.
Nenhuma alteração da regra de negócio foi necessária.
### Aceite técnico
Homologação aprovada no escopo executado. CHECK 578/578 e E2E direcionado consolidado 70/70. A regressão integral permanece obrigatória antes do encerramento da CPD-08.

## CPD-08.6.2 — Cartões de despesas Mobile

Base feat/android-apk / 71ab2ab. A apresentação Mobile reutiliza os SVGs de edição, exclusão e comprovante e o símbolo de calendário existente. O valor usa o formatador BRL com centavos negativos apenas na exibição. O container, o título e a faixa informativa seguem as dimensões da receita; o valor mantém raio 12px e largura intrínseca limitada (sem a margem fixa da receita), para suportar valores extensos. Divisória e padding das ações seguem o alinhamento homologado, com colunas compactas e os estados calculados pelo renderer. Sem alterações de handlers, atributos de ação ou dados.

Validação do operador (0/4 aprovados; 4 pendentes):
- D01 — Meus Planos → Financeiro Mobile-360/390, com parcela pendente de título e valor extensos: abrir o painel e aguardar a rotação; verificar quatro ações na mesma linha, sinal único, estado vermelho, ordinal, descrição e ausência de corte.
- D02 — Mesmo local, com despesa paga, prioritária e com comprovante: verificar três ações, estado verde, download e remoção do comprovante existentes, sem reversão direta. Alternar prioridade e conferir o ID da despesa.
- D03 — Mesmo local, com despesa atrasada sem comprovante e uma receita: conferir o estado vermelho e alternar para Receitas; comparar o cartão de receita com a referência homologada, sem substituir snapshots.
- D04 — Com duas despesas no painel: abrir pagamento, edição e confirmação de exclusão, cancelar e conferir que o registro e sua parcela irmã não mudaram. Back e persistência não tiveram mudanças nesta etapa.

Comandos para o operador, em sequência:

```powershell
npm.cmd run check
# Após aprovação do CHECK:
$evidencia = Join-Path 'test-evidence' ('CPD-08.6.2-' + [guid]::NewGuid().ToString('N'))
New-Item -ItemType Directory -Path $evidencia -ErrorAction Stop | Out-Null
$env:PLAYWRIGHT_JSON_OUTPUT_FILE = Join-Path $evidencia 'resultado.json'
try {
    npx.cmd playwright test financeiro-cartoes.spec.cjs financeiro-integridade.spec.cjs --project=Mobile-360 --project=Mobile-390 --output "$evidencia/artefatos" --reporter=list,json
} finally {
    Remove-Item Env:PLAYWRIGHT_JSON_OUTPUT_FILE
}
```

## CPD-08.6.3 — Identificação e situação visual da despesa

Reutilizar a validação do ordinal e conservar o seletor check-record-parcela; alterar só a apresentação Mobile. Testes dos cartões, consulta e integridade foram adaptados. Antes de homologar, operador executa CHECK e os três specs em Mobile-360/390 em saída exclusiva, seguindo o roteiro da CPD-08.6.2 (incluir financeiro-consulta.spec.cjs). Confirmar superfícies, quebra da faixa e ícones após a animação, sem atualizar snapshots.

## CPD-08.6.10 — Estado vazio do comprovante

Manter o parágrafo existente, com ícone decorativo apenas nas despesas Mobile, sem contêiner ou lógica adicional. [Estado](CHECKPOINT.md#cpd-08610--sem-comprovante-em-despesas-mobile).

## CPD-08.6.14 — Link único no cartão de despesa

Reutilizar criarLinkComprovante, sem mudar validação, conteúdo ou nome de download. Remoção apenas por Editar no Mobile; manter os handlers compartilhados. [Estado](CHECKPOINT.md#cpd-08614--comprovante-no-cartão-de-despesa-mobile).

## CPD-08.6.17 — Rótulo e download de despesas Mobile

Mesmo rótulo visual de receita para arquivo válido, mantendo a identidade vermelha do ícone da despesa e o download direto já validado pelo renderer.


## CPD-08.6.18 — Download nativo de comprovantes no Android

O CheckData guarda o nome e o conteúdo base64 em data URL no localStorage. O renderer valida o formato e monta a âncora download; antes não havia destino ou gravador nativo para esses bytes na WebView. O toque no Android/Capacitor passa o mesmo conteúdo e MIME ao plugin local, que pede destino via ACTION_CREATE_DOCUMENT, grava os bytes sem recodificar e só confirma após fechamento do stream. Cancelamento não grava; falha é reportada, com tentativa de remover arquivo vazio/parcial. A limitação existente de 1 MB é reaplicada na fronteira nativa; legado acima do limite não é exportado pelo plugin. O provedor pode ajustar nomes repetidos, oferecer destinos distintos ou impedir a limpeza após falha. Documentos exportados para local compartilhado ficam acessíveis conforme o provedor; não são dados internos do aplicativo.

Dois flavors mantêm sandboxes distintos; o plugin não lê a coleção da outra instalação, não obtém permissões de armazenamento amplas e não persiste acesso ao destino. Navegador continua com âncora nativa; arquivos incompatíveis continuam indisponíveis.

### Comandos do operador, somente após autorização

PowerShell na raiz, com JDK/SDK e ADB já configurados:

```powershell
npm.cmd run check
if ($LASTEXITCODE -ne 0) { throw 'CHECK falhou' }
npm.cmd run android:sync
if ($LASTEXITCODE -ne 0) { throw 'Sync falhou' }
Push-Location android
try {
    .\gradlew.bat :app:assembleHomologacaoDebug
    if ($LASTEXITCODE -ne 0) { throw 'Build de homologação falhou' }
} finally { Pop-Location }
adb devices -l
# Substituir pelo serial exibido do aparelho autorizado.
$serialHomologacao = '<serial-do-aparelho>'
$apkHomologacao = Resolve-Path 'android/app/build/outputs/apk/homologacao/debug/app-homologacao-debug.apk'
adb -s $serialHomologacao install -r "$apkHomologacao"
if ($LASTEXITCODE -ne 0) { throw 'Instalação de homologação falhou; não desinstalar' }
adb -s $serialHomologacao shell pm path com.checking.app.test
adb -s $serialHomologacao shell am start -n 'com.checking.app.test/com.checking.app.MainActivity'
```

### Homologação física — 0/5 aprovados, 5 pendentes

| ID | Local e precondição | Ação | Resultado esperado | Estado/observação |
|---|---|---|---|---|
| DL01 | Check.ing Test → Meus Planos → Financeiro, receita e despesa paga com arquivos sintéticos conhecidos | Tocar cada link e salvar em pasta autorizada | Seletor do sistema; após salvar, confirmação; nome/extensão, formato e bytes iguais ao original. Conferir com Get-FileHash -Algorithm SHA256 nos dois arquivos copiados para o computador | Pendente; repetir PDF e imagem |
| DL02 | Mesmo painel, arquivo disponível | Abrir seletor e pressionar Voltar; depois tentar novamente | Sem mensagem de sucesso ou arquivo criado no cancelamento; retorno ao cartão e nova tentativa funcional | Pendente; Back físico |
| DL03 | Mesmo painel, cartões sem arquivo e, se houver fixture legada, formato incompatível | Inspecionar e tentar interagir | Sem link de exportação nem seletor; legado incompatível continua indisponível | Pendente; não introduzir dados inconsistentes reais |
| DL04 | Seletor do sistema com provedor de teste que possa falhar na gravação | Confirmar destino indisponível durante a escrita | Erro, sem sucesso; saída parcial removida quando o provedor permitir. Sem provedor adequado, registrar Bloqueado | Pendente; não interromper armazenamento real |
| DL05 | Check.ing Test e Check.ing pessoal com dados sintéticos distintos, e Web Mobile | Confirmar pacote de teste; voltar ao app pessoal e ao navegador | Sem mudança na coleção pessoal; navegador mantém download direto. Arquivo exportado ao armazenamento compartilhado não integra a coleção de nenhum flavor | Pendente; não instalar APK pessoal |

## CPD-08.6.19 — MediaStore e separação funcional
SAF e retorno de Activity removidos; Base64 não entra em Intent nem estado de Activity. O MediaStore seleciona nome disponível para duplicatas; publicação ocorre somente após fechamento do stream. Exclusão de entrada incompleta é tentada em falha, sujeita ao provedor. URI content com permissão temporária de leitura é usada na notificação. Android 24–28 não possui MediaStore.Downloads e retorna indisponibilidade, sem elevar minSdk ou pedir acesso amplo. Ao conceder POST_NOTIFICATIONS na primeira solicitação, a notificação daquele download não é retroativa. Pendente homologação física e adaptação dos testes que esperam download no cartão/SAF; sem testes ou build nesta etapa.

## CPD-08.6.21 — encerramento diagnóstico
Três toques isolados e três sequências rápidas não reproduziram duplicidade ou ausência de arquivo; seis saídas publicadas tiveram hash idêntico à origem. Confirmação individual em tempo real não foi observada em todas as tentativas; causas históricas permanecem indeterminadas. Abertura por notificação renderizou imagem e PDF em aplicativos externos. Sem alteração de produção ou repetição das suítes históricas; detalhes e limitações no checkpoint.

## CPD-08.7.1 — auditoria e comandos preparados
O proprietário homologou definitivamente CPD-08.6 e aceitou suas ressalvas, a limitação Android 7–9 e a identidade visual. Não reabrir ocorrências aceitas sem nova evidência. O encerramento de CPD-08.6 não fecha CPD-08: regressão acumulada Mobile integral continua pendente. CHECK 578/578, E2E direcionado 84/84, AND01 16/16, AND02 26/26, Back 8/8 e integridade 10/10 são resultados históricos informados, de execuções distintas; não se comprovou aqui a identidade exata da árvore de cada execução.

Auditoria: alterações acumuladas em renderizadores e CSS Mobile, plugin nativo Android, registro na Activity, permissão de notificação e testes associados; dois arquivos novos ainda não rastreados. Sem novas dependências declaradas; minSdk 24 preservado. Riscos aceitos: Android 7–9 sem download nativo, primeira concessão sem notificação retroativa, falhas históricas não reproduzidas e confirmação individual não observada em todas as tentativas. Exclusão de registros incompletos depende do provedor. Evidências em test-evidence/ são ignoradas pelo Git e exigem backup separado; capturas visuais permanecem em Downloads. Não inferir que git diff inclui arquivos não rastreados. PROT-TEST-01: N1 para esta documentação; N3 para o acumulado, com CHECK e E2E Mobile integral antes do fechamento CPD-08, além de preservar resultados Android homologados.

Comandos preparados para o operador, **não executados** nesta etapa; cada execução Playwright exige autorização posterior e diretório exclusivo:

```powershell
npm.cmd run check
if ($LASTEXITCODE -ne 0) { throw 'CHECK falhou; não avançar para E2E.' }
$evidenciaCPD0871 = Join-Path (Join-Path (Get-Location) 'test-evidence') ('cpd-08-7-1-' + [guid]::NewGuid().ToString('N'))
New-Item -ItemType Directory -Path $evidenciaCPD0871 -ErrorAction Stop | Out-Null
$env:PLAYWRIGHT_JSON_OUTPUT_NAME = Join-Path $evidenciaCPD0871 'report.json'
try {
    npx.cmd playwright test --project=Mobile-360 --project=Mobile-390 --project=WebKit-Mobile-360 --project=WebKit-Mobile-390 --project=Firefox-Narrow-360 --project=Firefox-Narrow-390 --output (Join-Path $evidenciaCPD0871 'artifacts') --reporter=list,json
    if ($LASTEXITCODE -ne 0) { throw 'E2E apresentou falha; preservar relatório e artefatos.' }
} finally { Remove-Item Env:PLAYWRIGHT_JSON_OUTPUT_NAME -ErrorAction SilentlyContinue }
```

Os seis projetos são os configurados em 360×800/390×844; WebKit e Firefox Narrow têm filtro de cenários na configuração, e Firefox declara isMobile=false apesar do viewport estreito. O comando respeita esses filtros existentes e não altera snapshots. Garantir navegador/dependências já disponíveis e porta 4173 livre; não instalar dependências nem alterar configuração sem autorização. Backup deve incluir test-evidence/ e capturas pertinentes em Downloads.

## CPD-08.7.4.2 — seletor nativo de consulta financeira
O campo Vencimento existente usa input type=date transparente sobre o controle visual. A consulta Mobile aplica o mesmo mecanismo e usa somente YYYY-MM do valor escolhido, mantendo a consulta mensal integral; cancelar não envia change. A seleção manual segue o handler existente, inclusive atualização do gráfico para a competência selecionada; a divergência de preservação da seleção histórica após virada automática não foi modificada nem decidida. O diálogo de ordenação permanece; não foram alterados o calendário global ou os formulários.

Teste de consulta adaptado ao input e ao mês selecionado por dias distintos; a ação de Back do seletor nativo e cancelamento real não são comprovados por fill e requerem validação física Android. Sem testes ou snapshots executados nesta etapa. Antes de avançar, executar CHECK após autorização e, pelo operador, apenas os testes afetados em Mobile-360/Mobile-390, com saída e JSON exclusivos em test-evidence/. A falha de virada do gráfico deve ser tratada somente após decisão expressa do proprietário.

## CPD-08.7.4.10 — homologação e encerramento da consulta mensal
O proprietário informou homologação visual aprovada e resultados funcionais aprovados para o calendário nativo Mobile, seguindo Vencimento: qualquer dia consulta o mês inteiro, preservando filtros Receitas/Despesas e ordenações. CHECK 578/578, E2E direcionado 2/2, build e instalação Android aprovados e seis blocos funcionais 6/6; 15/12 e 28/12/2026 produziram quatro registros idênticos na mesma ordem. Filtros mutuamente exclusivos, quatro ordenações 4/4, cancelamento, Voltar nativo e reabertura aprovados; sessão Appium encerrada sem erros reportados. Nenhuma falha funcional comprovada nesta homologação. Aceite visual é do proprietário, sem inspeção independente de imagem pelo ChatGPT; filtros e ordenações foram validados por cliques programáticos no WebView. Resultados repetidos não são somados ao consolidado integral; oito reprovações da regressão E2E integral permanecem pendentes. Fila: B, C, D, A; Grupo B depende de nova autorização. DF3: última referência conhecida 21/67, não consumo atual presumido.

## CPD-08.8.2 — aceite temporário para commit de proteção
O proprietário aceitou temporariamente as oito falhas para consolidar o progresso em feat/android-apk e autorizou apenas preparar o commit. Permanecem abertas: B gráfico 2; C snapshots 3; D heap 1; A calendário flutuante 2, nessa ordem de retomada. O último consolidado integral informado é CHECK 578/578, E2E 602/610, total 1180/1188 (99,33%). PROT-TEST-01: risco acumulado N3 e dispensa excepcional de novo E2E para este commit de proteção mediante aceite expresso; a dispensa não se estende automaticamente a merge ou deploy. Não equivale a corrigir as falhas, homologar a regressão integral ou autorizar commit, merge, push ou deploy. Auditoria CPD-08.8.1: DF3 PRÉ 28/69, PÓS 30/69, +2/+0 pp conforme proprietário; CPD-08.8.2 PRÉ 30/69 e PÓS indisponível.

## CPD-08.8.5 — encerramento formal com pendências preservadas
O proprietário encerra formalmente CPD-08, com comprovantes e calendário mensal nativo homologados, filtros e ordenações validados e aceites funcionais/visuais preservados. Android MediaStore, limitação Android 7–9, primeira concessão sem aviso retroativo, ocorrências históricas não reproduzidas e demais ressalvas de método permanecem como documentadas no [checkpoint](CHECKPOINT.md#cpd-0885--encerramento-formal-da-cpd-08-e-continuidade). O aceite das oito falhas é temporário, não correção ou aceite definitivo. Commit de proteção 3531190b38dcd6bddbd41ac09525c97f54dcb7e5 publicado em feat/android-apk, última divergência 0/0; esta atualização documental é posterior e local. CHECK integral 578/578, E2E integral 602/610, consolidado histórico 1180/1188 (99,33%); homologações direcionadas não são somadas. Pendências e critérios de continuidade B 2, C 3, D 1, A 2 no checkpoint; execução depende de autorização. PROT-TEST-01 N3 acumulado, sem dispensa automática para merge/deploy. DF3 .1–.4 acumulado +9/+1 pp, .5 PRÉ 37/70 e PÓS pendente conforme operador.

## CPD-09.01.2 — intenção do gráfico Mobile
Seleção manual por coluna é distinta da intenção da consulta mensal. A virada automática preserva mês e posição manual do gráfico; sem seleção manual, acompanha a competência. Seleção explícita pelo calendário mensal sincroniza novamente o gráfico, mantendo os filtros e ordenação. Alteração limitada ao Mobile; implementação e teste preparado ainda não foram executados nem homologados. CHECK e E2E Mobile-360 aguardam autorização e execução pelo operador; não declarar falha resolvida.

## CPD-09.01.5 — rolagem na virada Mobile
Preservar a posição existente se a coluna manual estiver integralmente visível após compensação de intervalo; caso contrário, usar a centralização existente. Caminhos automático e calendário explícito permanecem inalterados. Implementação não executada nem homologada: snapshot janeiro e rótulos Jul/Fev devem ser conferidos no E2E Mobile-360 sem atualizar referências ou tolerâncias. Histórico CPD-09.01.3: CHECK 578/578 e E2E 1/2; ver [checkpoint](CHECKPOINT.md#cpd-09015--posicionamento-horizontal-mobile).

## CPD-09.01.7 — primeira falha homologada em Mobile-360
Proprietário aprovou a homologação automatizada e dispensou a física nesta etapa isolada. CPD-09.01.6: CHECK 578/578 (12915,3844 ms), E2E 2/2 (11,9 s), ambos exit 0 informados; consolidado dirigido 580/580. Snapshot janeiro passou sem atualização, quatro inspeções visuais sem problemas e regra B preservada. Evidências test-evidence/CPD-09.01.6-20261224-050349. CPD-09.01 encerrada: 1/8 falhas (12,5%); CPD-09.02 Mobile-390 é a próxima tarefa e não foi iniciada. DF3 .5 50/72→52/72 (+2/+0 pp), acumulado 42/71→52/72 (+10/+1 pp), conforme operador; PÓS desta intervenção indisponível.

## CPD-09.02.2 — segunda falha homologada em Mobile-390
O proprietário aprovou a homologação automatizada e dispensou a física nesta etapa isolada. CPD-09.02.1: E2E 2/2 (100%), 10,4 s, E2E_EXIT=0 informado; quatro inspeções sem problemas, snapshots sem atualização e regra B preservada. Nenhuma implementação adicional necessária. Consolidado dirigido em execuções distintas: CHECK 578/578, Mobile-360 2/2, Mobile-390 2/2, total 582/582; não é nova regressão integral. Evidências test-evidence/CPD-09.02.1-20261224-050907. CPD-09.02 encerrada, 2/8 falhas (25%); próxima CPD-09.03 snapshot Meus Planos Mobile-360, não iniciada. DF3 CPD-09.01.7 52/72→54/73 (+2/+1 pp), acumulado 42/71→54/73 (+12/+2 pp); CPD-09.02.2 PRÉ 54/73, PÓS pendente. Inconsistências históricas do CSV preservadas.

## CPD-09.03.5 — homologação dos snapshots Mobile-360
O proprietário aprovou a homologação automatizada e dispensou homologação física nesta etapa isolada. Diferenças .1 vazio/preenchido 1758/2244 pixels; reteste diagnóstico .2 1758/2243 e 0/1 esperado. Operador executou .2–.4; .3 validou 1/1, oito critérios geométricos, 10,4 s, exit 0, com rolagem programática de até 92/789 px; mensagem, quatro controles e três títulos visíveis. Gestos físicos e totalidade dos elementos internos dos cartões não foram comprovados. .4 atualizou somente os dois snapshots Mobile-360 com autorização, backup e hashes 2/2; reteste 1/1, 3,2 s, exit 0, tolerâncias e asserções preservadas. Evidências e detalhes no [checkpoint](CHECKPOINT.md#cpd-09035--encerramento-da-terceira-falha). Consolidado dirigido em execuções distintas 584/584; 3/8 falhas encerradas, próxima CPD-09.04 Mobile-390 não iniciada.

## CPD-09.04.5 — homologação dos snapshots Mobile-390
O proprietário aceitou a homologação automatizada de Meus Planos/Financeiro Mobile-390. A localização das diferenças na barra de consulta, os oito critérios geométricos aprovados e o reteste visual após atualização autorizada das duas referências fundamentam o encerramento. A dispensa física vale apenas para esta etapa. Recomenda-se homologação física acumulada antes da publicação, considerando os limites da verificação dos cartões e dos gestos no APK. Ver [checkpoint](CHECKPOINT.md#cpd-09045--encerramento-da-quarta-falha).

## CPD-09.05.3 — aceite por não reprodução consistente
O proprietário aceitou o encerramento após seis execuções consecutivas aprovadas, com causa original indeterminada e dispensa física nesta etapa isolada. O resultado não demonstra correção específica nem estabilidade absoluta. Recomenda-se homologação física acumulada antes da publicação. Detalhes e evidências no [checkpoint](CHECKPOINT.md#cpd-09053--encerramento-da-quinta-falha).

## CPD-09.06.3 — exposição mínima do Heap
A garantia de quatro blocos separados por trabalho efetivo em cada fase não decorre de um prazo fixo, pois o tempo dos ciclos e do aquecimento varia. A proposta de prazo mínimo com extensão condicionada a três intervalos por fase e timeout compatível depende de decisão do proprietário antes de implementação. Diagnóstico e alternativa de execução inconclusiva no [checkpoint](CHECKPOINT.md#cpd-09063--diagnóstico-metodológico-do-heap).

## CPD-09.06.4 — gerador dependente do agendamento
O proprietário autorizou extensão até 15 minutos e timeout de 17 minutos. O gerador de diagnóstico contém marcadores literais e expectativas históricas que dependem do cenário anterior. A revisão dessa dependência aguarda decisão antes da ampliação de escopo. Ver [checkpoint](CHECKPOINT.md#cpd-09064--dependência-do-gerador-de-diagnóstico).

## CPD-09.06.5 — amostragem por trabalho concluído
Amostras por ciclo, mínimo de cinco minutos úteis por fase e limite total autorizado substituem o agendamento histórico global. Critérios estatísticos preservados. A comparação diagnóstica entre transportes permanece inconclusiva enquanto a equivalência de exposição e ciclos não for verificada. Ver [checkpoint](CHECKPOINT.md#cpd-09065--implementação-metodológica-heap).

## CPD-09.06.10 — aceite Heap nas duas resoluções
O proprietário aprovou os resultados automatizados e os alertas, dispensando a homologação física apenas nesta etapa. A insuficiência metodológica foi resolvida com critérios estatísticos e cobertura funcional preservados. Permanecem as ressalvas sobre suspensão Android, limite extremo e comparação experimental, além da recomendação de homologação física acumulada. Ver [checkpoint](CHECKPOINT.md#cpd-090610--encerramento-formal-da-sexta-falha).

## CPD-09.07.5 — aceite funcional do fechamento
O proprietário validou diretamente o fechamento do calendário Mobile-360 e aceitou o risco residual. O diagnóstico automatizado registrou 0/5 e o Android 5/6, com uma falha após arraste e nove tentativas não executadas. A homologação automatizada permanece inconclusiva, sem aprovação dos testes reprovados. A ausência de click após arraste foi confirmada e a causa técnica definitiva permanece indeterminada. Ver [checkpoint](CHECKPOINT.md#cpd-09075--encerramento-formal-da-sétima-falha).

## CPD-09.08.2 — extensão do aceite funcional
O proprietário aplicou à ocorrência Mobile-390 o diagnóstico e o tratamento da CPD-09.07, estendendo o aceite funcional. Há forte evidência de origem compartilhada, com causa definitiva indeterminada. O resultado automatizado Mobile-390 foi 0/1, sem nova homologação física específica. Ver [checkpoint](CHECKPOINT.md#cpd-09082--encerramento-administrativo-da-oitava-falha).

## CPD-09.10.3 — reversão do acionador radial
O acionador mobile deixa de depender da conclusão de `emTransicao()`, mantendo as proteções dos demais controles e o versionamento dos fechamentos. Uma reabertura cancela navegação pendente e recupera foco. As transições CSS existentes realizam a reversão. Ver [checkpoint](CHECKPOINT.md#cpd-09103--acionador-radial-durante-transições).

## CPD-09.10.6 — contrato unitário de alternância
O teste foi atualizado para refletir a alternância imediata do acionador e manter as proteções dos módulos e as verificações históricas. O CHECK anterior foi 577/578, conforme informado pelo operador. Ver [checkpoint](CHECKPOINT.md#cpd-09106--adequação-do-contrato-unitário-radial).

## CPD-09.10.12 — homologação e encerramento do erro 10
O proprietário aprovou os cinco critérios táteis e visuais do Bloco 05. O CHECK posterior à adequação foi 578/578, o E2E direcionado 2/2 e o Android programático 36/36, com integridade 5/5. Os tempos de processamento programático não medem latência tátil real. Detalhes e evidências no [checkpoint](CHECKPOINT.md#cpd-091012--encerramento-formal-do-erro-10).

## CPD-09.14.3 — decisão sobre a regressão Mobile
A divergência visual de Compromisso Mobile-360 foi encerrada por não reprodução em seis retestes, com causa indeterminada. Os erros 07 e 08 permanecem encerrados funcionalmente por decisão definitiva do proprietário, sem reabrir a investigação do toque externo ou alterar o resultado dos testes reprovados. Ver [checkpoint](CHECKPOINT.md#cpd-09143--consolidação-da-regressão-mobile).

## CPD-09.16.1 — preparação técnica para encerramento
Homologação acumulada Android 6/6 blocos e 53/53 etapas. A avaliação acumulada N3 inclui CHECK, E2E Mobile e homologação Android. CPD-09 está tecnicamente preparada para encerramento e aguarda autorização de commit e push. Evidências e ressalvas no [checkpoint](CHECKPOINT.md#cpd-09161--consolidação-final-da-homologação-android).


## CPD-10.5.60-DOC-20261227 - Decisoes e resultados

Consolidacao das homologacoes do Extrato, download independente,
reversao, retorno nativo e correcao exclusiva dos mocks de testes.
Consultar [registro consolidado](CPD-10.5.60-REGISTRO-20261227.md).

CHECK 580/580; producao preservada.
PROT-PRE-01 aprovado; consulta previa obrigatoria registrada em AGENTS.md.
Sem autorizacao para publicacao.


## CPD-10.5.60-05.16.4

Recuperacao dos 14 cenarios financeiros inicialmente reprovados.
Contratos de testes adaptados e 19 snapshots conferidos atualizados.
CHECK 580/580; E2E Financeiro acumulado 130/130.
Nenhuma nova alteracao de producao nesta recuperacao.
Regressao geral Mobile permanece obrigatoria pelo impacto acumulado.


## CPD-10.5.60-05.18.2 - Referencias de regressao

Preservar altura adaptativa da Rotina e do Lembrete.
725px e altura minima, nao fixa.
Snapshot do menu Mobile-390 atualizado.
Retestes 3/3. Producao preservada.

## CPD-11.2.1 — Exclusão seletiva pendente

Diálogo mobile compartilhado por Início e Meus Planos; seleção coletiva captura IDs e exige confirmação com quantidade. API relê grupo e situação, recusa conjuntos diferentes e chama salvarColecao uma vez, sem await. Parcelas pagas e dados fora da seleção são mantidos. Não há compare-and-swap entre contextos independentes. Testes preparados e não executados; CHECK, E2E e homologação física pendentes conforme [checklist](CPD-11.2.1-HOMOLOGACAO.md).

## CPD-11.4.1 — Adequação dos testes de consulta

Os quatro contextos de falha das duas resoluções mostram o diálogo de exclusão individual ainda aberto; os testes anteriores somente registravam handler de confirmação nativa. Ambos passam a selecionar explicitamente Somente esta parcela. Asserções existentes preservadas; retestes pendentes. O contrato posterior CPD-11.3.6 limita o novo fluxo a Meus Planos e prevalece sobre a descrição histórica CPD-11.2.1 acima.

## AUD-01.4.7 — Prontidão de Meus Planos
No Mobile, classe lógica permite medição sem expor conteúdo. Publicação após manager montado e aplicação síncrona do trio SVG; interpolação somente entre estados válidos. Falha retorna por JAM-006; cada atualização pendente é substituível e o retorno invalida a pendência. Desktop fora da barreira; CSP, arte SVG e contratos de dados intactos. Nível moderado; homologação pelo operador, sem inferir pintura a partir da defasagem. [Registro](CHECKPOINT.md#aud-0147--encerramento).

## AUD-01.4.10 — Escopo lexical no fixture de formulários
O CHECK anterior registrou 35 falhas idênticas: recorte isolado sem aberturaMeusPlanosPendente. O fixture usa a declaração real e injeta as interfaces Mobile necessárias; nenhuma alteração de produção ou de asserção anterior. Mantido impacto moderado da validação acumulada. [Checkpoint](CHECKPOINT.md#aud-01410--encerramento).

## AUD-01.4.13 — Contrato da borda SVG
A seleção e a medição do atalho não exigem mudança do caminho de borda reta para caixas iguais. O teste de prontidão distingue leitura do último atalho de atualização geométrica, com deslocamento temporário e projeção independente das coordenadas. Produção e snapshots preservados. [Checkpoint](CHECKPOINT.md#aud-01413--encerramento).

## AUD-01.4.17 — Medição do SVG publicado
Medir em sonda inédita os três caminhos publicados sincronamente; não reutilizar caixas anteriores do SVG vivo como oráculo de publicação. Sem alteração de produção.

## PROT-GUARD-01
Governanca autorizada: registro versionado, hashes, bloqueios, verificacao de escopo, autorizacao e checkpoints. AUD-01.4.26 suspensa sem alteracao de resultados. Sem mudanca funcional.


## PROT-GUARD-02 v1.1 | 2026-12-28T05:23:01.296Z | 24/24 isolados | test-evidence/GUARD02-51923069-f9ac-440c-a84a-588e8b785a03 | DF3 indisponivel | aceite pendente | AUD-01.4.26 suspensa | sem CPD
Encerrar requer revisao, prazo, hashes e liberacao Homologar. Proxima acao: conferir migracao e obter aceite.

## AUD-01.4.27 - VIS-02
Sob CPU 4x, quadros 2-4 da primeira prancha Mobile-390 registram HTML de exemplo com calendario vazio, chegada do simbolo e, depois, grade e dados iniciais. A barreira Mobile aguarda DOMContentLoaded e decodificacao das camadas do logo; pausa apenas a animacao ainda oculta. Erro de camada ou limite de 8 s libera com variante estatica; o limite e contingencia, nao atraso normal. CSP intacta; Desktop fora do gate. CHECK e 10 casos de inicializacao (5 por viewport) reservados ao operador; CAL-02.3 nao reaberto.

## AUD-01.4.28 - VIS-02
CHECK 611/611; E2E 10/10; zero falhas, evidencias AUD-01.4.27-34b54b1d-9f6e-4691-8914-7292b9f2b0d8, GUARD 27/28. Comparacao visual controlada no mesmo codigo com e sem barreira de prontidao em Mobile-360/390 normal e CPU 4x. Reutiliza config Mobile e screencast CDP + RAF da rodada .19/.20. Tempo RAF e primeiro PNG temporalmente posterior sao medidas distintas. Aceite pendente.

## AUD-01.4.28 e .29 - VIS-02
Web: CHECK 611/611, E2E 10/10, coleta visual 8/8, 41 para zero amostras parciais e animacao 4/4 conferidos. ZIP com 37 PNGs; CRC e quatro sequencias aprovados pelo operador. Evento GUARD 35 de coleta, 36 de registro de aceite tecnico/visual. Android .29 preparado para verificar APK test instalado, capturar video nativo e sondar WebView exclusiva via PID/CDP; sem repetir web, instalar ou publicar. Aceite fisico pendente.

## AUD-01.4.29 - Continuidade Android via ADB Wi-Fi
O operador informou bloqueio de conexao e resolucao por novo pareamento Wi-Fi: Samsung SM-M556B, estado device e com.checking.app.test instalado. Endereco e porta sao dinamicos; confirmar serial, modelo, estado e pacote em cada sessao. Sem teste fisico nesta regularizacao.
Determinacao do proprietario: documentar integralmente todas as etapas (decisoes, bloqueios e resolucoes, resultados/evidencias e proxima acao) e confirmar a gravacao local por releitura antes de avancar. Aplicar os protocolos vigentes, sem alterar seus arquivos protegidos.

## AUD-01.4.30 - Atualizacao do APK test
APK extraido na .29: mobile-prontidao.js ausente; index.html interno sem referencia VIS-02. Empacotamento anterior sem o conjunto atual de assets, nao falha da WebView. Sync local inicialmente bloqueado por uv_os_get_passwd/ENOMEM da CLI Capacitor; repeticao autorizada fora do sandbox concluiu. Build offline :app:assembleHomologacaoDebug concluiu; nenhum flavor pessoal compilado. APKs antigo/novo: com.checking.app.test, versionCode 1, minSdk 24, targetSdk 36, mesmo certificado SHA-256. Oito assets coincidem por SHA-256 e HTML referencia o JS. Relatorio: test-evidence/AUD-01.4.30-e863dac3a6d74926ab14f4234c169b83/validacao.json. Antes de instalar, revalidar no aparelho o APK base exato e o SHA-256 novo; somente adb install -r, sem downgrade, desinstalacao ou limpeza.

## AUD-01.4.30 - Instalacao confirmada
APK test atualizado por adb install -r, SHA-256 confirmado, GUARD 58. Sem desinstalacao ou limpeza. Evidencia: test-evidence/AUD-01.4.30-install-dfeb528d-502c-4690-a751-fc256983c120. Retomada da AUD-01.4.29 pelo Shell; aceite fisico pendente.

## VIS-02 - Encerramento definitivo
VIS-02 aprovada e encerrada pelo proprietario: GUARD .29 evento 72, .30 evento 76. CHECK 611/611, E2E 10/10, coleta web 8/8; amostras parciais 41 para zero. APK test atualizado; SHA-256 confirmado no instalado e na coleta fisica. Android abertura fria ADB TotalTime 922 ms; CDP aprovado, calendario completo, dados inicializados, logo visivel e animacao preservada. GUARD 66 registrou CDP aprovado antes da recuperacao do MP4. Operador inspecionou 40 imagens dos primeiros 4 s, sem fragmentacao ou tela branca na amostra. Irregularidade temporal do video sem impedir a inspecao; nao extrapolar entre quadros. Fila livre; nenhum teste repetido nem publicacao.

## NEO-01.1 - Preparacao do Financeiro Mobile
VIS-02 encerrada (GUARD 72/76). Especificacao e mapa: [NEO-01.1](./NEO-01.1.md). Reutilizar ADB/CDP no pacote test com forward local dinamico; nenhuma modificacao no APK. Futuro CSS transitório limitado ao cartao Financeiro Mobile; sem alterar body, VIS-02, dados, controles ou outros paineis.

## NEO-01.2 - Financeiro V1 experimental
CSS e executor fora da producao. Validados sintaxe Node e 17 regras CSSOM isoladas no CDP fisico do pacote test, viewport natural 384x776, experimento inativo. Primeiro acesso local ADB bloqueado pelo sandbox; leitura autorizada confirmou aparelho e, apos abertura exclusiva do test, CDP. Validador ajustado para longhands normalizados pelo navegador. Evidencia: test-evidence/NEO-01.2-inspecao-69facc8dc5084d71a36bc7c840a010d9. Comparacao visual e aceite ficam com o operador; sem tocar em VIS-02.

## NEO-01.3 - Financeiro V2 experimental
V1 5,5/10 e reprovada esteticamente pelo proprietario; folha e evidencias preservadas. [Diagnostico e V2](./NEO-01.3.md). CDP confirmou correcoes de cascata, 16 verificacoes computadas, geometria preservada e retorno a V1. Aceite estetico pendente; sem alteracao em producao ou VIS-02.

## NEO-01.4 - Financeiro V3 experimental
[Diagnostico, V3 e validacao](./NEO-01.4.md): separar indicadores rosa da regra com IDs da agenda; acabamento em camada unica no cabecalho e relevo direcional na moldura. Peso por traco sem alterar metricas. CDP: 27 regras, 23 checagens computadas e 12 pares de contraste; geometria, texto e rolagem preservados. V2 restaurada; aceite estetico pendente.

## NEO-01.5 - Financeiro V4 experimental
[Diagnostico e validacao](./NEO-01.5.md). Traço tipografico sem mudar metricas, DESPESAS com uma unica camada de pintura, SVGs de calendario e moeda refinados via currentColor. CDP confirmou geometria, texto e rolagem; 15 pares de contraste amostrados; V3 restaurada. Aceite estetico pendente.

## NEO-01.6 - Financeiro V5 experimental
[Acabamento e validacao](./NEO-01.6.md). Largura apenas da pintura do pseudoelemento; areas de toque intactas. Trilho e cursor existentes retocados sem alterar rolagem. V1 a V4 preservadas; V4 restaurada apos CDP.

## NEO-01.7 - Financeiro V6 experimental
[Divergencia V5 e medicao V6](./NEO-01.7.md). Validar pixels apos neutralizar transformacao herdada; preservar controle externo da barra e alterar internamente so a pintura. V5 restaurada no aparelho.

## NEO-01.8 - Financeiro V7
[Diagnostico e resultado](./NEO-01.8.md): corrigir recorte da pintura do cursor sem mover controle; uniformizar campos por gradiente vertical e validar por pixels. V1-V6 preservadas.

## Regularizacao GUARD v1.1 e V8
Proprietario autorizou aceite GUARD v1.1; registro formal documental, sem modificar lock ou arquivos protegidos. V8: [evidencias recuperadas](./NEO-01.9.md); sem inferir aceite estetico.

## NEO-01.10 - Complementacao V9
[Preparacao e limites](./NEO-01.10.md). Sem scaleX no Extrato; trilho/cursor e validação de pixels aguardam operador. Nenhuma alteração em produção.

## NEO-01.10 REV03
Contrato V9 restrito por versao, seletor e fator; cobrir serializacao CSSOM e margens logicas. Reversao V8 nao comprovada na falha anterior. Testes CSSOM preparados; tentativa de conexao expirou.

## GOV-01 - Consolidacao de governanca e produtividade
- Autonomia tecnica dentro do escopo autorizado, sem aprovacoes humanas redundantes.
- Preservar fila unica, seguranca, revisoes, testes e autorizacoes criticas.
- Checkpoint como continuidade, nao como interrupcao obrigatoria.
- DF3 descontinuado; preservar integralmente seu historico.
- GOV-01.6: candidato e instalado aprovados em 25/25 testes cada.
- Migracao 236; checkpoint 237.
- Evidencias: test-evidence/GOV-01.6-20261228-200742761.
- Commit, push e deploy nao realizados nesta etapa.

## Descontinuacao definitiva PROT-GUARD-01 - 20261228-224649597

- Decisao expressa do proprietario.
- GUARD operacional descontinuado.
- GOV-01 encerrada por descontinuacao do mecanismo.
- Candidatos experimentais arquivados, sem homologacao.
- Checkpoint anterior: 313.
- Evidencias historicas preservadas.
- RFP mantido como registro preventivo.
- KISS restabelecido.
- NEO V8 preservada.
- Proxima etapa: retomar NEO V8.
- Nenhum commit, push ou deploy nesta operacao.
- Backup: C:\Users\DELL\Documents\CHECK-GUARD-ARQUIVO-20261228-224649597


## NEO-V8-HOMOLOGACAO-DEFINITIVA-20261228

- Status: DEFINITIVAMENTE HOMOLOGADA.
- Data da homologacao: 28/12/2026.
- Aprovacao expressa pelo proprietario.
- Referencia visual oficial Mobile: NEO V8.
- Implementacao permanente no codigo oficial.
- CHECK: 593/593 aprovados.
- E2E Mobile: 20/20 aprovados.
- Build Android: aprovado.
- Instalacao no Check.ing Test: aprovada.
- Homologacao fisica: 7/7 criterios aprovados.
- Persistencia apos reinicio: aprovada.
- Evidencia: test-evidence/NEO-V8-instalacao-20261228-230828051.

### Criterios homologados

1. Cores, gradientes e contrastes.
2. Sombras e efeitos neumorficos.
3. Trilho e cursor.
4. Dimensionamento do Extrato.
5. Altura, fonte e icone do Extrato.
6. Rolagem e funcionalidades.
7. Persistencia visual apos reinicio.

### Continuidade

- NEO V8 encerrada no escopo tecnico e visual.
- Preservar o design como referencia oficial.
- Preservar arquivos experimentais e evidencias.
- Nao reabrir sem necessidade identificada.
- KISS permanece vigente.
- PROT-GUARD-01 permanece descontinuado.
- DF3 permanece descontinuado.
- Nenhuma V9 autorizada nesta etapa.
- Proximo passo: commit e push seletivos,
  mediante autorizacao do proprietario.
- Deploy nao autorizado.

## NEO-AJUSTE-04 — estados do menu radial Mobile

- Reutilizadas, sem modificacao, as regras de calendario/painel.js: dataDoRegistro, buscarRegistrosDaData, registroPendente e classificarEstadosRadiais. Financeiro considera despesa nao paga e data anterior; receitas/pagos nao vencem. Estudo considera atividade nao concluida e prazo anterior; cursos usam a associacao existente por prazo/inicio. Rotina usa concluida; Compromisso/Lembrete usam concluido, data e horario civis existentes. Nao criada expansao de recorrencia nem escrita em dados.
- A leitura e os eventos check:dados-alterados/check:tempo-alterado continuam atualizando os cinco botoes e seus aria-labels. Ausente=branco; normal=menta/esmeralda; atrasado=rosa/vinho; misto=menta/rosa 50/50. Falhas de leitura mantem a recuperacao existente, sem converter falha em ausencia de registros.
- CSS Mobile acrescentado ao final, preservando NEO-AJUSTE-02/03, geometria e navegacao. Gradiente misto local 0deg, com dois stops em 50%, compensa os +45deg do losango; sem faixa escura intermediaria. Tinta unica escura nos icones preserva contraste nos dois lados e os caminhos originais; contraste visual efetivo ainda sujeito ao operador.
- Testes deterministas preparados: quatro estados por modulo (20) e virada civil/navegacao por modulo (5), com alteracao de registros e mudanca de dia. Fixtures existentes, regressao de pagamento/conclusao e fechamento externo preservados. E2E anteriores atualizados somente nas expectativas de pintura substituidas por este requisito, mantendo geometria, hit-test, SVGs e navegacao.
- Sintaxe Node e git diff --check aprovados. CHECK, unitarios e E2E nao executados nesta etapa. Evidencia: test-evidence/NEO-AJUSTE-04-19fff7ae6e4c499da51312188e9b9237/estatica.json. Homologacao Mobile 360x800/390x844 pendente do operador.

## NEO-AJUSTE-04.1 — correcao cromatica radial

- Tinta unica #303b36, preservada do estado branco anterior, para os cinco modulos e quatro estados, inclusive selecao/toque. Removidas as sobrescritas por estado; SVGs e logica nao alterados.
- Menta intensificado: #b9e2c9 / #80cba4 / #55ad7c. Misto utiliza a mesma base verde #80cba4 e a base vermelha individual #efc8cd, mantendo dois stops em 50% e 0deg local/45deg na tela. Gradiente vermelho aprovado e branco perolado inalterados.
- Nenhuma alteracao nas sombras, relevo, geometria, animacoes, classificacao, dados, aria-labels ou navegacao. Somente expectativas cromaticas E2E ajustadas; criterios funcionais e testes unitarios anteriores preservados. Execucao das suites exclusivamente pelo operador.

## NEO-AJUSTE-04.2 — extrator de medidas CAL-04.3

- Evidencia do operador NEO-AJUSTE-04.1-OPERADOR-20261229-004831838: CHECK 618/618 em 10429,6457 ms; E2E 28/32 em 256886,999 ms. EXIT 0/1, respectivamente, informados pelo operador. Dois erros CAL-04.3 repetem NaN adicional nas duas sombras inset, nos projetos Mobile-360 e Mobile-390.
- Causa: o extrator removia a cor, mas entregava o qualificador inset a parseFloat junto aos quatro comprimentos; parseFloat('inset') produz NaN. Corrigida somente a interpretacao: inset e reconhecido como qualificador separado; exige exatamente quatro tokens em px, convertidos por Number. Tokens inesperados causam erro explicito. Nenhum filtro de NaN, tolerancia ou alteracao nos valores esperados.
- Duas falhas historicas CAL-02.3 de backdrop, linha 570, permanecem sem investigacao ou alteracao conforme aceite fisico do proprietario. Nao declarar E2E integral aprovado. Pintura, CSS, dados e funcionalidades inalterados; coleta e demais assercoes preservadas. Reteste CAL-04.3 nas duas resolucoes reservado ao operador.

## NEO-AJUSTE-04.2 - Reteste aprovado
- Registro: 2026-12-29 00:59:42.
- CHECK anterior: 618/618, EXIT 0.
- CAL-04.3: 2/2, Mobile-360 e Mobile-390.
- Falhas, ignorados e instaveis: zero.
- Duracao: 15,48 segundos. EXIT 0.
- Extrator de sombras corrigido e validado.
- CAL-02.3: aceite historico preservado.
- Evidencia: test-evidence/NEO-AJUSTE-04.2-OPERADOR-20261229-005851676.
- Pendente: homologacao visual e regressao integral.
- Sem commit, push ou deploy.

## NEO-AJUSTE-04 - Homologacao visual definitiva
- Data: 2026-12-29 01:02:33.
- Homologacao visual pelo proprietario: 7/7.
- Quatro estados radiais aprovados.
- Cor fixa dos icones aprovada.
- Sombras, relevo e geometria aprovados.
- Alteracao adicional das sombras externas descartada.
- CHECK anterior: 618/618.
- Reteste CAL-04.3: 2/2, EXIT 0.
- CAL-02.3: aceite historico preservado.
- Evidencia: test-evidence/NEO-AJUSTE-04.2-OPERADOR-20261229-005851676.
- Regressao integral pendente.
- Sem commit, push ou deploy.

## NEO-AJUSTE-02 - Reconfirmacao visual definitiva
- Data: 2026-12-29 01:03:44.
- Reconfirmacao visual pelo proprietario: 5/5.
- Seletor de mes permanece oculto sem !important.
- Layout, rolagem e funcionalidades preservados.
- CHECK anterior: 618/618, EXIT 0.
- Ajuste homologado.

## NEO-AJUSTE-03 - Reconfirmacao visual definitiva
- Data: 2026-12-29 01:06:22.
- Seletor CSS duplicado corrigido.
- Reconfirmacao visual pelo proprietario: 6/6.
- Contraste, icone, titulo e descricao aprovados.
- Dimensoes e posicionamento preservados.
- Evidencia: test-evidence/NEO-AJUSTE-03-CORRECAO-20261229-010528075.
- Ajustes NEO-01 a NEO-04 visualmente homologados.
- Regressao consolidada pendente de resultado.

## NEO-AJUSTE-03.1 - Acessibilidade aprovada
- Data: 2026-12-29 02:33:19.
- Regressao integral anterior: CHECK EXIT 0.
- E2E: 584/602, 18 falhas, 57,82 minutos.
- Duas falhas de acessibilidade corrigidas.
- Reteste 200%: 2/2, EXIT 0, 37,40 segundos.
- Zero falhas, ignorados ou instaveis no reteste.
- Evidencia: test-evidence/NEO-AJUSTE-03.1-20261229-022910316.
- CAL-02.3: duas divergencias historicas aceitas.
- Quatorze testes de snapshots pendentes de revisao.
- Homologacao Android remota autorizada.
- ADB conectado; APK anterior desatualizado.
- Appium indisponivel na consulta inicial.
- Proximo passo: atualizar exclusivamente o APK de testes.
- Sem commit, push ou deploy.
## HOM-NEO-03.1 - Bloco 02 aprovado
- Data: 2026-12-29 02:43:55.
- Android real: com.checking.app.test.
- Appium e WebView operacionais.
- APK instalado verificado por SHA256.
- Cenario preenchido: 9/9 criterios aprovados.
- Duracao: 3104 ms. EXIT 0.
- Viewport: 100px. Cartoes: minimo 460px.
- Rolagem horizontal e vertical via DOM aprovada.
- Oito registros sinteticos criados e removidos.
- Registros financeiros originais preservados.
- Zero residuos e falhas nos criterios.
- Evidencia: test-evidence/HOM-NEO-03.1-BLOCO02-20261229-024242489.
- PSReadLine apresentou falhas de renderizacao.
- Gestos fisicos de rolagem ainda nao aferidos.
- Sem commit, push ou deploy.
## HOM-NEO-03.1 - Bloco 03 aprovado
- Data: 2026-12-29 02:50:41.
- Appium Android: quatro gestos nativos aprovados.
- Resultado: 4/4. Duracao: 19317 ms. EXIT 0.
- Oito registros sinteticos removidos.
- Originais preservados. Zero residuos.
- Evidencia: test-evidence/HOM-NEO-03.1-BLOCO03-20261229-024451340.
- Homologacao funcional aprovada.
- Homologacao visual permanece pendente.
- NEO-AJUSTE-03.2 autorizado pelo proprietario.
- Corrigir contraste entre trilho e cursor.
- Corrigir recorte do titulo das pendencias.
- Centralizar icone, titulo e descricao no container inteiro.
- Preservar acessibilidade, dimensoes e rolagem aprovadas.
- Sem commit, push ou deploy.
## NEO-AJUSTE-03.3 - Encaixe do painel Financeiro
- Data: 2026-12-29 03:04:23.
- NEO-AJUSTE-03.2: acessibilidade 200% aprovada 2/2.
- APK 03.2 instalado e SHA256 verificado.
- Excesso inferior identificado: 10.04445px.
- Previa Android via Appium aprovada 4/4.
- Espacamento anterior: 16px. Novo: 7px.
- Altura do painel preservada: 725px.
- Altura do container preservada: 157.04445px.
- Margem inferior recuperada: 16.95555px.
- Transbordamento eliminado na previa: 0px.
- Previa autorizada pelo proprietario.
- Evidencia: test-evidence/NEO-AJUSTE-03.3-PREVIA-20261229-030146664.
- Ajuste incorporado ao mobile.css.
- Backup: C:\Users\DELL\Documents\Check-V1\test-evidence\NEO-AJUSTE-03.3-20261229-030423373.
- Retestes e atualizacao do APK pendentes.
- Sem commit, push ou deploy.
## NEO-AJUSTE-03.3 - Homologacao tecnica definitiva
- Data: 2026-12-29 03:12:16.
- Status: DEFINITIVAMENTE HOMOLOGADA NO ESCOPO DO AJUSTE.
- Escopo: encaixe do container Contas Vencidas no Financeiro Mobile.
- Solucao: row-gap de 7px, anteriormente 16px.
- Altura estrutural preservada: 725px.
- Altura do container: 157.04445px.
- Margem inferior: 16.95555px.
- Transbordamento: 0px.
- Previa visual autorizada pelo proprietario.
- Acessibilidade 200%: 2/2, Mobile-360 e Mobile-390.
- Estado vazio Android: 13/13, 8.17746s, EXIT 0.
- Estado preenchido Android: 15/15, 0.62494s, EXIT 0.
- Total Android: 28/28 criterios aprovados.
- Rolagem horizontal programatica: 166.75555px.
- Rolagem vertical programatica: 150.04445px.
- Gestos nativos anteriormente homologados no Bloco 03.
- Oito registros sinteticos criados e removidos.
- Zero residuos. Registros originais preservados durante o teste.
- APK compilado, instalado e validado por SHA256.
- Instalacao sem limpeza de dados.
- Preservacao retroativa dos dados durante instalacao nao aferida.
- Duracao da atualizacao APK: 25.099505s.
- Evidencias:
  - test-evidence/NEO-AJUSTE-03.3-20261229-030423373
  - test-evidence/NEO-AJUSTE-03.3-ACESSIBILIDADE-20261229-030616155
  - test-evidence/NEO-AJUSTE-03.3-APK-20261229-030736196
  - test-evidence/HOM-NEO-03.3-20261229-031018517
  - test-evidence/HOM-NEO-03.3-PREENCHIDO-20261229-031116860
- NEO-AJUSTE-03 encerrada no escopo funcional e geometrico.
- Preservar homologacoes anteriores NEO-AJUSTE-01, 02 e 04.
- Proxima etapa: revisao das divergencias de snapshots da regressao final.
- Regressao integral ainda nao aprovada.
- Sem commit, push ou deploy.
## NEO-SNAPSHOTS - Homologacao definitiva
- Data: 2026-12-29 03:30:18
- Escopo: Mobile-360 e Mobile-390.
- Revisao visual: 20 referencias aprovadas.
- Atualizacao seletiva: 20/20.
- Backup integral validado por SHA256.
- Reteste independente: 14/14 (100%).
- Falhas, ignorados e instaveis: 0.
- Referencias extras alteradas: 0.
- Duracao Playwright: 38,3 segundos.
- Duracao total: 47.7924158 segundos.
- Integridade Git preservada; EXIT 0.
- V1: 20 referencias regeneradas; escopo inicial de 16
  excedido; restauracao executada.
- V2: 16 referencias atualizadas; 10/14 testes aprovados;
  quatro comparacoes adicionais identificadas; restauracao
  validada por SHA256.
- V3: quatro referencias adicionais revisadas e aprovadas;
  atualizacao definitiva das 20 referencias autorizadas.
- Tolerancias originais preservadas.
- Homologacoes NEO-AJUSTE-01/02/03/04 preservadas.
- Evidencias: test-evidence/NEO-SNAPSHOTS-FINAL-20261229-032837539
- Status: NEO-SNAPSHOTS definitivamente encerrado.
- Proximo passo: CHECK e regressao integral Mobile.
- CAL-02.3: preservar homologacao fisica anterior.
- Sem commit, push ou deploy.
## NEO - Regressao integral definitiva
- Data: 2026-12-29 04:53:04
- Escopo: Mobile-360 e Mobile-390.
- CHECK: aprovado; EXIT 0.
- CHECK duracao: 22.814142 segundos.
- E2E: 600/602 aprovados (99,67%).
- Regressao anterior: 584/602.
- Ocorrencias superadas: 16.
- Novas falhas identificadas: 0.
- Falhas historicas: 2.
- Ignorados: 0.
- Instaveis: 0.
- E2E duracao: 3493.8093979 segundos.
- Duracao total: 3518.6653346 segundos.
- E2E EXIT real: 1.
- Git diff --check: EXIT 0.
- Ressalva: CAL-02.3, linha 570, fechamento por
  toque externo, Mobile-360 e Mobile-390.
- Homologacao fisica anterior aceita e preservada.
- Nao reabrir CAL-02.3 por esta ocorrencia historica.
- NEO-AJUSTE-01/02/03/04 homologados.
- NEO-SNAPSHOTS: 20 referencias atualizadas.
- Tolerancias originais preservadas.
- Evidencias: test-evidence/NEO-REGRESSAO-DEFINITIVA-20261229-033122509
- Status: ciclo tecnico NEO encerrado com ressalva
  automatizada historica previamente aceita.
- Proximo passo: revisao final do diff e preparacao
  da publicacao mediante autorizacao.
- Sem commit, push ou deploy nesta etapa.
## CAL-02.3 - Validacao fisica definitiva
- Data: 2026-12-29 05:07:20
- Decisao expressa do proprietario.
- Fechamento por toque externo: VALIDADO fisicamente.
- Funcionamento confirmado no Android pelo proprietario.
- Nenhuma ressalva funcional ou pendencia de correcao.
- Este registro prevalece sobre classificacoes anteriores.
- Simulacao CDP do toque externo retirada do cenario E2E.
- Criterio preservado na homologacao fisica.
- Testes unitarios preservados.
- Geometria, bloqueio, limites, foco e retorno preservados.
- Codigo de producao intocado.
- Reteste direcionado: 2/2 aprovados.
- Falhas, ignorados e instaveis: 0.
- Duracao: 24.1982704 segundos.
- Historico E2E 600/602 e EXIT 1 preservado.
- Nenhuma regressao integral nova executada.
- NEO permanece definitivamente encerrado.
- Evidencias: C:\Users\DELL\Documents\Check-V1\test-evidence\CAL-02.3-VALIDACAO-DEFINITIVA-20261229-050656164
- Sem commit, push ou deploy.

## NEO-EXTRATO-01.2 — CHECK-NEO-01 no Extrato Mobile

- Base consultada: b6cb4f7, AGENTS vigente (suites exclusivamente pelo operador), checkpoint, NEO-01.9, CHECK-NEO-01, V8 experimental e trechos de criarLinhaComprovante/comprovantes.js/CPD-10.5.60. Imagens mencionadas no pedido nao acessiveis nesta mensagem; implementacao baseada na especificacao textual e referencia local, sem declarar equivalencia pixel a pixel.
- Acrescentado CSS limitado a .comprovantes-dialog ate 652px, preservando a caixa geral e a rolagem: menta, backdrop verde profundo, relevo direcional, tinta escura e controles selecionados preenchidos. Titulo, icone informativo e contador sem relevo de botao.
- Um unico layout para Receitas/Despesas, variando tokens: topo com linha/calendario/data, barra lateral, documento, titulo/valor na mesma linha de grade, status, parcela e identificacao; acoes no rodape direito e linha inferior. Titulos mantem texto integral e title acessivel; valores nao usam ellipsis nem overflow hidden e podem quebrar em telas/textos ampliados para evitar truncamento.
- Receita verde; Despesa vinho/rosa, inclusive icones e botoes, mas Paga e seu simbolo de confirmacao permanecem verdes. Elementos decorativos novos sao aria-hidden. Alteracao DOM apenas no ramo Mobile do renderizador; Desktop intacto.
- Mantidos validacao de comprovante, href/download existentes, mesma ancora e handlers nativo/navegador, botoes de edicao, filtros, ordenacao, armazenamento, parcelamento, origem e retorno. financeiro/comprovantes.js foi consultado, nao alterado.
- Preparados seis cenarios E2E por resolucao (2 tipos x 3 condicoes de anexo), cobrindo parcelas, titulo longo, valores altos, alinhamento/overflow, botoes 44x44, cores, status, texto 200%, filtros, download e edicao cancelada sem alterar persistencia. Regressao existente deve ser executada junto; snapshots existentes nao atualizados automaticamente.
- Sintaxe e diff aprovados; nenhum CHECK/E2E/build/instalacao executado. Evidencia: test-evidence/NEO-EXTRATO-01.2-estatica-bb0db2d86c424372b79a84ebc6e45ea4/resultado.json. Homologacao pendente do operador.

## EXT-01 — encerramento por confirmacao do proprietario

Comportamento condicional do download confirmado pelo proprietario: exibicao exclusiva para comprovante valido, sem defeito funcional identificado. EXT-01 encerrada sem alteracao de codigo para esse comportamento; a implementacao visual NEO-EXTRATO nao muda o contrato.

## NEO-EXTRATO-01.4 - Encerramento visual

- Data do registro: 2026-12-29 07:04:50.
- Escopo: Extrato Mobile ate 652px.
- Aprovacao visual geral expressa pelo proprietario.
- Ajuste 01: centralizacao do calendario e reforco do icone.
- Ajuste 02: aproximacao do rotulo Ordenar por ao seletor.
- Ajuste 03 original reprovado por deslocamento do valor.
- Ajuste 03 REV02 aprovado: cartoes compactados, titulo e valor alinhados, botoes elevados, linha superior e barra lateral preservadas, linha inferior removida.
- Ajuste 04: tipografia reforçada nos filtros, periodo, ordenacao, lista vazia e contador; italico do periodo removido.
- Ajuste 05 aprovado: botoes de receita verdes, despesa vinho e icones brancos.
- Dimensoes de 44px dos botoes preservadas no CSS.
- Alteracoes desta rodada exclusivamente em mobile.css.
- Sem alteracao funcional intencional.
- Evidencias anteriores preservadas.
- CHECK e E2E desta rodada ainda pendentes.
- Acessibilidade e regressao funcional ainda pendentes.
- Proxima etapa: NEO-EXTRATO-01.5, homologacao tecnica geral.
- Testes executados exclusivamente pelo operador.
- Sem commit, push ou deploy.

## NEO-EXTRATO-01.4 - Ajuste 06 aprovado

- Data: 2026-12-29 07:24:52.
- Aprovacao visual definitiva pelo proprietario.
- Voltar e Calendario: gradiente verde-esmeralda e icones brancos.
- Download e Editar: superficie visual reduzida de 44px para 37.4px.
- Icones reduzidos de 20px para 17px.
- Area de toque preservada em 44px.
- Cores de receitas e despesas preservadas.
- Implementacao restrita ao Mobile.
- Seletor de edicao de receita corrigido no teste.
- Declaracoes de dimensoes verificadas e corrigidas quando ausentes.
- Reteste tecnico de 12 casos pendente de resultado.
- Evidencia da implementacao: test-evidence/NEO-EXTRATO-01.4-AJUSTE06-20261229-072311223.
- Sem commit, push ou deploy.

## NEO-EXTRATO-01.5.8 - Snapshots homologados

- NEO-EXTRATO-01.5: CHECK EXIT 0; E2E inicial 16/30.
- NEO-EXTRATO-01.5.3: 6/12; falha no seletor de edicao de receita.
- NEO-EXTRATO-01.5.5: reteste funcional 12/12 aprovado.
- NEO-EXTRATO-01.5.6: falso positivo geometrico diagnosticado.
- NEO-EXTRATO-01.5.7: detector corrigido; geometria 12/12.
- NEO-EXTRATO-01.5.8: oito imagens aprovadas pelo proprietario.
- Snapshots 8/8 atualizados; backup e SHA256 confirmados.
- Reteste independente 2/2; Playwright 38.5s; total 69.063s.
- E2E EXIT 0; diff EXIT 0; tolerancia original preservada.
- Evidencia: test-evidence/NEO-EXTRATO-01.5.8-20261229-181806426.
- Codificacao UTF-8 obrigatoria por decisao do proprietario.
- Proximo passo: CHECK e E2E direcionado.
- Sem commit, push ou deploy.

## NEO-EXTRATO-01.5.14 - Consolidacao da regressao

- Data: 2026-12-29 19:48:49.
- CHECK aprovado; E2E direcionado 30/30.
- Integridade documental restabelecida na etapa 01.5.9-DOC.
- Regressao integral original: 611/614; EXIT 1.
- Menu lateral: reteste isolado 1/1; snapshot preservado.
- CPD-08.3: cinco expectativas visuais legadas atualizadas.
- Reteste CPD-08.3: 2/2; 26.465 segundos; EXIT 0.
- CSS preservado; nenhuma alteracao de producao nesta correcao.
- Resultado consolidado: 614/614; 100 por cento.
- Consolidacao de execucoes distintas, nao nova suite integral.
- Nenhuma tolerancia flexibilizada.
- Preservar historico das falhas e evidencias.
- Pendencia de codificacao dos logs anteriores preservada.
- Evidencia regressao: test-evidence/NEO-EXTRATO-01.5.10-20261229-182647755.
- Evidencia menu: test-evidence/NEO-EXTRATO-01.5.11-20261229-194301066.
- Evidencia CPD-08.3: test-evidence/NEO-EXTRATO-01.5.13-20261229-194621637.
- Proximo passo: verificar evidencias de acessibilidade 200 por cento.
- Depois: build APK, instalacao e homologacao Appium.
- Sem commit, push ou deploy.

## NEO-EXTRATO-01.6 - Acessibilidade aprovada

- Data: 2026-12-29 19:55:15.
- Acessibilidade geral 200%: 2/2.
- Casos especificos Extrato: 12/12.
- Mobile-360 e Mobile-390 aprovados.
- Geometria, rolagem, valores e alvos interativos conferidos.
- Simulacao CSS; nao equivale a acessibilidade nativa Android.
- Evidencias anteriores reaproveitadas; zero testes repetidos.
- Evidencia: test-evidence/NEO-EXTRATO-01.6-20261229-194933954.
- Proxima etapa: build e instalacao do APK de homologacao.
- Sem commit, push ou deploy.

## NEO-EXTRATO-01.8.3.1 - Consolidacao Android

- Data: 2026-12-29 20:01:41.
- Regressao consolidada: 614/614; acessibilidade: 14/14.
- Build e instalacao APK de homologacao aprovados.
- SHA256 do APK gerado e instalado identicos.
- Appium e WebView ativos; resolucao logica 384x776.
- CheckData disponivel; 11 registros originais e IDs unicos.
- Preparacao Android sem alteracao dos registros.
- PSReadLine apresentou falhas de renderizacao na colagem.
- Remocao temporaria do modulo na sessao; sem reincidencia observada.
- Homologacao funcional Android ainda pendente.
- Proximo passo: matriz de seis cenarios com massa sintetica.
- Preservar integralmente os registros originais.
- Sem commit, push ou deploy.
- Evidencias:
  - test-evidence/NEO-EXTRATO-01.7-20261229-195514633.
  - test-evidence/NEO-EXTRATO-01.8.1-20261229-195923422.
  - test-evidence/NEO-EXTRATO-01.8.2-20261229-200014710.
  - test-evidence/NEO-EXTRATO-01.8.3.1-20261229-200056715.

## NEO-EXTRATO-01.8.5.5 - Correcao da automacao Android

- Data: 2026-12-29 20:17:41.
- Bloqueio inicial de ExecutionPolicy superado em processo temporario.
- Appium rejeitou GET /session/{id}: unknown method.
- Validacao do pacote corrigida via ADB.
- WebView confirmada: https://localhost; 384x776.
- Registros originais 11/11 e metadados preservados.
- Zero registros adicionais; somente atualizadoEm divergente.
- Tratamento de excecoes com localizacao tecnica.
- Integridade final exige releitura e comparacao integral do envelope.
- Helper JavaScript preservado.
- 143 criterios previstos; zero executados nesta correcao.
- Regressao 614/614 e acessibilidade 14/14 preservadas.
- Evidencias anteriores:
  - test-evidence/NEO-EXTRATO-01.8.5.3-20261229-201446825.
  - test-evidence/NEO-EXTRATO-01.8.5.4-20261229-201649079.
- Evidencia atual: test-evidence/NEO-EXTRATO-01.8.5.5-20261229-201741963.
- Proximo passo: homologacao funcional pelo operador.
- Sem commit, push, merge ou deploy.

## NEO-EXTRATO-01.8.7.5 - Correcao da interpretacao W3C

- Data: 2026-12-29 20:24:36.
- Reteste 01.8.6 bloqueado por falso erro na resposta Appium.
- Transporte JSON integral aprovado: 109437 caracteres.
- Insercao isolada aprovada: 6/6 registros sinteticos.
- Limpeza aprovada: 6/6; originais 11/11 preservados.
- Envelope financeiro integralmente restaurado.
- Causa confirmada: coercao booleana de propriedades de arrays.
- Diagnostico W3C: 7 casos; 2 falsos erros reproduzidos.
- Correcao exclusiva da condicao de erro em Requisitar.
- Validacao local da condicao corrigida: 12/12.
- Erros W3C reais continuam identificados.
- Helper JavaScript e codigo de producao preservados.
- Regressao 614/614 e acessibilidade 14/14 preservadas.
- Homologacao funcional ainda pendente.
- Evidencias:
  - test-evidence/NEO-EXTRATO-01.8.7.3-20261229-202238125.
  - test-evidence/NEO-EXTRATO-01.8.7.4-20261229-202345567.
- Evidencia atual: test-evidence/NEO-EXTRATO-01.8.7.5-20261229-202435938.
- Proximo passo: reteste funcional Android pelo operador.
- Sem commit, push, merge ou deploy.

## NEO-EXTRATO-01.8.8.3 - Diagnostico HTTP centralizado

- Data: 2026-12-29 20:28:17.
- Reteste 01.8.8 interrompido por WebException.
- Massa sintetica gerada; integridade final aprovada.
- Refresh isolado aprovado em 1,050 segundo.
- Causa especifica da WebException ainda nao confirmada.
- Instrumentacao centralizada da funcao Requisitar.
- Registro de metodo, rota, acao, HTTP e codigo W3C.
- Sem registro de corpos HTTP, anexos ou dados financeiros.
- Preservados helper, producao e 143 criterios originais.
- Evidencia anterior: test-evidence/NEO-EXTRATO-01.8.8.2-20261229-202732768.
- Evidencia atual: test-evidence/NEO-EXTRATO-01.8.8.3-20261229-202816973.
- Proximo passo: validar resultado e executar reteste autorizado.
- Sem commit, push, merge ou deploy.

## NEO-EXTRATO-01.8.9 - Ajuste do valor sintetico

- Data: 2026-12-29 20:31:12.
- Ajuste solicitado pelo proprietario.
- Valor anterior: R$ 987.654.321,00.
- Novo valor: R$ 1.000.000,00.
- Representacao interna: 100000000 centavos.
- Valor destinado exclusivamente a massa de testes Android.
- Nao constitui limite financeiro do aplicativo.
- Preservados os 143 criterios de homologacao.
- Preservados codigo de producao, snapshots e testes Playwright.
- Evidencias historicas preservadas.
- Regressao anterior: 614/614.
- Acessibilidade anterior: 14/14.
- Evidencia: test-evidence/NEO-EXTRATO-01.8.9-VALOR-20261229-203112340.
- Proximo passo: reteste Android instrumentado.
- Sem commit, push, merge ou deploy.

## NEO-EXTRATO-01.8.9.6 - Integracao da navegacao Android

- Data: 2026-12-29 20:36:34.
- 01.8.9: valor sintetico ajustado para R$ 1.000.000,00.
- Falha HTTP 400: element not interactable.
- 01.8.9.1/2: pagina inicial oculta pela restauracao de Meus Planos.
- 01.8.9.3: retorno real pelo logo aprovado.
- 01.8.9.4: botao abaixo do viewport; centro Y 832,41 px.
- 01.8.9.5: validacao isolada aprovada 7/7 em 4,131 s.
- Gesto W3C: scroll 545,42 px; centro final Y 286,99 px.
- Abertura e fechamento reais aprovados.
- Envelope financeiro integralmente preservado.
- Navegacao incorporada exclusivamente ao script de homologacao.
- Helper e valor sintetico preservados.
- Validacao desta integracao exclusivamente estatica.
- Regressao consolidada anterior: 614/614.
- Acessibilidade anterior: 14/14.
- Progresso geral: 10/13 (76,92%).
- Evidencia: test-evidence/NEO-EXTRATO-01.8.9.6-20261229-203634538.
- Proximo passo: reteste Android integral instrumentado.
- Sem commit, push, merge ou deploy.

## NEO-EXTRATO-01.8.10.4 - Correcao dos seletores do editor

- Data: 2026-12-29 20:42:05.
- Reteste 01.8.10: 23/143 aprovados.
- Uma reprovacao, 119 pendencias e um bloqueio adicional.
- HTTP 404 no fluxo de edicao de receita.
- Integridade financeira: 11/11 originais preservados.
- Diagnosticos 01.8.10.1 a 01.8.10.3 preservados.
- Causa confirmada: aria-label incorreto na automacao.
- Implementacao real: aria-labelledby, script.js 2423-2427.
- Seletor do formulario financeiro corrigido.
- Confirmacao de dialogo aberto, titulo e visibilidade.
- Espera limitada de abertura e fechamento.
- Cancelamento exige fechamento e preservacao do registro.
- Valor sintetico de R$ 1.000.000,00 preservado.
- Validacao estatica; homologacao funcional pendente.
- Nenhuma alteracao no codigo de producao.
- Progresso geral: 10/13 (76,92%).
- Evidencia: test-evidence/NEO-EXTRATO-01.8.10.4-20261229-204205644.
- Proximo passo: reteste direcionado do editor.
- Sem commit, push, merge ou deploy.

## NEO-EXTRATO-01.8.11 - Consolidacao Android

- Data: 2026-12-29 20:45:31.
- Homologacao automatizada Android: 141/141 aprovada.
- Matriz geral: 141/143 (98,60%).
- Reprovados: 0. Bloqueados: 0. Pendentes: 2.
- Abertura dos editores: 6/6.
- Cancelamento dos editores: 6/6.
- Cartoes: 96/96.
- Acessibilidade CSS 200%: 24/24.
- Integridade financeira: 11/11 originais preservados.
- Seis registros sinteticos removidos; zero residuos.
- Envelope financeiro e metadados preservados.
- Erros HTTP: 0.
- Duracao: 38,471 segundos.
- Falha anterior 01.8.10.5: erro de sintaxe na preparacao.
- REV02 executada diretamente com os scripts aprovados.
- Pendencias: download.nativo e acessibilidade.nativa200.
- EXIT 1 do wrapper representa pendencias, nao reprovacao.
- Evidencia consolidada: test-evidence/NEO-EXTRATO-01.8.10.5-REV02-20261229-204356635.
- Regressao Playwright consolidada: 614/614.
- Acessibilidade Playwright: 14/14.
- Progresso geral: 10/13 (76,92%).
- Proximo passo: homologacao dos dois criterios nativos.
- Sem commit, push, merge ou deploy.

## NEO-EXTRATO-01.8.13.5 - Consolidacao e recuperacao WebView

- Data: 2026-12-29 20:52:42.
- Homologacao Android: 142/143 (99,30%).
- Reprovados: 0. Pendente: acessibilidade.nativa200.
- Download nativo aprovado com SHA-256 identico.
- Evidencia download: test-evidence/NEO-EXTRATO-01.8.12.2-20261229-204803270.
- Alteracao nativa para 200% confirmada em 01.8.13.2.
- Medicao bloqueada por perda da janela WebView.
- Contagem Cartoes200 anterior invalida; desconsiderada.
- Diagnostico 01.8.13.3: HTTP 404 no such window.
- Recuperacao 01.8.13.4 aprovada.
- Alternancia NATIVE_APP para WEBVIEW.
- Enumeracao e selecao explicita da janela.
- Sessao Appium original preservada.
- Escala original 100% confirmada.
- Envelope financeiro identico; 11/11 registros.
- Evidencia recuperacao: test-evidence/NEO-EXTRATO-01.8.13.4-20261229-205152953.
- Proximo teste: medir escala nativa de 200%.
- Recuperar janela apos cada alteracao de escala.
- Restaurar escala original obrigatoriamente.
- Nao repetir os 142 criterios aprovados.
- Regressao consolidada: 614/614.
- Acessibilidade Playwright: 14/14.
- Progresso geral: 10/13 (76,92%).
- Sem commit, push, merge ou deploy.

## NEO-EXTRATO-01.8.14 - Encerramento da homologacao Android

- Data: 2026-12-29 20:56:14.
- Exclusão expressamente autorizada pelo proprietário.
- Critério excluído: acessibilidade.nativa200.
- Investigação e retestes de fonte nativa 200% encerrados.
- Matriz histórica: 143 critérios.
- Escopo revisado: 142 critérios.
- Homologação Android: 142/142 (100%).
- Reprovados: 0. Pendentes: 0. Bloqueados: 0.
- Excluídos por decisão de escopo: 1.
- Critério excluído não contabilizado como aprovado.
- Acessibilidade CSS anteriormente aprovada preservada.
- Regressão Playwright: 614/614.
- Acessibilidade Playwright: 14/14.
- Download nativo aprovado com SHA-256 idêntico.
- Integridade financeira: 11/11 registros preservados.
- Evidências e scripts históricos preservados.
- Não exigir novamente o critério nativo excluído neste escopo.
- Progresso geral: 11/13 (84,62%).
- Próximo passo: encerramento técnico.
- Sem commit, push, merge ou deploy.

## NEO-EXTRATO-01.10.2 - Encerramento tecnico e CPD

- Data: 2026-12-29 21:01:17.
- Encerramento técnico aprovado.
- Regressão Playwright consolidada: 614/614.
- E2E direcionado: 30/30.
- Acessibilidade CSS: 14/14.
- Snapshots: 8/8.
- Build e instalação Android aprovados.
- Homologação Android: 142/142.
- Reprovados: 0. Pendentes: 0. Bloqueados: 0.
- Fonte nativa 200% excluída por autorização.
- Download nativo aprovado por SHA-256.
- Integridade financeira: 11/11.
- Conferência final: NEO-EXTRATO-01.9.
- Escopo autorizado: 18 arquivos.
- Commit, push e deploy autorizados pelo proprietário.
- CPD inicial interrompido por ausência do GitHub CLI.
- Diagnóstico confirmou GitHub CLI não encontrado.
- WinGet indisponível.
- Retomada pelo Git convencional, sem instalações.
- Deploy será confirmado pelo GitHub Actions.
- Evidências históricas preservadas.
- Nenhum teste aprovado será repetido.
- CPD pendente de confirmação efetiva.

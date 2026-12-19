# CAL-03.0 — Inventário de botões do Calendário mobile

> Histórico CAL-03.0 preservado nas tabelas abaixo. **CAL-03.1 removeu as cinco consultas; a situação vigente e as novas contagens estão no adendo ao final.** Referências das consultas removidas são históricas, não código vigente.

Leitura dirigida de [calendario/painel.js](../calendario/painel.js), sem alteração de produção/CSS/testes ou execução de validações. Escopo: `.check-calendario-status` e camada radial associada. Referências correspondem ao estado local inventariado.

## Cadastro e controles da camada radial

| Nome / texto exibido | Classe CSS | Criação (função e arquivo/linha) | Handler acionado | Condição de exibição | Módulo associado | Destino / comportamento |
|---|---|---|---|---|---|---|
| +; símbolo × ao abrir; nomes acessíveis iniciais “Adicionar plano em DD/MM/AAAA”, depois “Fechar módulos” / “Criar plano” | `.check-calendario-adicionar`; recebe `.check-radial-toggle` | [criarAcaoPlano](../calendario/painel.js#L659), chamado por [mostrarSelecao](../calendario/painel.js#L679); SVG/movimentação em [criarPlanoNaData](../calendario/painel.js#L280) | Callback chama `app.criarPlanoNaData(chave)`; instância existente executa `menuRadial.alternar()` → `definirAberto(...)`; fallback `abrirModulo("financeiro", chave, true)` | Mobile, data explicitamente selecionada, leitura sem erro, com ou sem registros; é o MESMO botão no painel e na camada, não dois | Cinco módulos; fallback Financeiro | Abre/fecha o seletor; não cadastra diretamente no fluxo normal. Move-se da reserva à camada; volta ao fechar |
| SVG Financeiro; nome acessível “Financeiro” | `.check-radial-item`; `.is-selected` quando escolhido | [criarPlanoNaData → RADIAL_MODULES.map → app.criarBotao](../calendario/painel.js#L314) | Define `seletor.value = "financeiro"`; `atualizarSelecao()` | Radial aberto; bloqueado durante transição; recolhido fica oculto, disabled e tabindex−1 | Financeiro | Seleciona exclusivamente; não abre formulário. Seleção inicial padrão |
| SVG Estudo; nome acessível “Estudo” | `.check-radial-item`; `.is-selected` condicional | [criarPlanoNaData → RADIAL_MODULES.map → app.criarBotao](../calendario/painel.js#L314) | Define `seletor.value = "estudo"`; `atualizarSelecao()` | Radial aberto; mesmas proteções | Estudo | Seleciona exclusivamente; aguarda Continuar |
| SVG Rotina; nome acessível “Rotina” | `.check-radial-item`; `.is-selected` condicional | [criarPlanoNaData → RADIAL_MODULES.map → app.criarBotao](../calendario/painel.js#L314) | Define `seletor.value = "rotina"`; `atualizarSelecao()` | Radial aberto; mesmas proteções | Rotina | Seleciona exclusivamente; aguarda Continuar |
| SVG Compromisso; nome acessível “Compromisso” | `.check-radial-item`; `.is-selected` condicional | [criarPlanoNaData → RADIAL_MODULES.map → app.criarBotao](../calendario/painel.js#L314) | Define `seletor.value = "compromisso"`; `atualizarSelecao()` | Radial aberto; mesmas proteções | Compromisso | Seleciona exclusivamente; aguarda Continuar |
| SVG Lembrete; nome acessível “Lembrete” | `.check-radial-item`; `.is-selected` condicional | [criarPlanoNaData → RADIAL_MODULES.map → app.criarBotao](../calendario/painel.js#L314) | Define `seletor.value = "lembrete"`; `atualizarSelecao()` | Radial aberto; mesmas proteções | Lembrete | Seleciona exclusivamente; aguarda Continuar |
| Continuar | `.check-calendario-acao` (dentro de `.check-radial-confirmacao`) | [criarPlanoNaData → app.criarBotao](../calendario/painel.js#L244) | Callback guarda `abrirCadastro` em `cadastroAoFechar`, chama `definirAberto(false, true)`; após fechar executa [abrirCadastro](../calendario/painel.js#L240) | Instância criada; visível com camada aberta; clique ignorado se menu fechado/em transição; disabled no fechamento | Valor do select, dentre os cinco módulos | `app.abrirModulo(seletor.value, { abrirFormulario: true, data: chave })`; abre cadastro existente com a data, após animação e restauração do fundo |

## Consulta e pendências

Todas as consultas abaixo são criadas por [mostrarSelecao → criarBotao](../calendario/painel.js#L757), usando o [helper local](../calendario/painel.js#L626). A [deduplicação por módulo](../calendario/painel.js#L753) impede um botão por registro. A classificação utiliza as regras já existentes em `registroPendente`, sem regra nova.

| Nome / texto exibido | Classe CSS | Criação (arquivo/linha) | Handler acionado | Condição de exibição | Módulo associado | Destino / comportamento |
|---|---|---|---|---|---|---|
| Ver pendências de Financeiro | `.check-calendario-acao` | [mostrarSelecao → criarBotao](../calendario/painel.js#L757) | `abrirModulo("financeiro", chave, false)` | Pelo menos uma pendência Financeiro na data, leitura sem erro | Financeiro | Abre módulo com data de referência, sem abrir cadastro |
| Ver pendências de Estudo | `.check-calendario-acao` | [mostrarSelecao → criarBotao](../calendario/painel.js#L757) | `abrirModulo("estudo", chave, false)` | Pelo menos uma pendência Estudo na data, leitura sem erro | Estudo | Abre módulo com data de referência, sem abrir cadastro |
| Ver pendências de Rotina | `.check-calendario-acao` | [mostrarSelecao → criarBotao](../calendario/painel.js#L757) | `abrirModulo("rotina", chave, false)` | Pelo menos uma pendência Rotina na data, leitura sem erro | Rotina | Abre módulo com data de referência, sem abrir cadastro |
| Ver pendências de Compromisso | `.check-calendario-acao` | [mostrarSelecao → criarBotao](../calendario/painel.js#L757) | `abrirModulo("compromisso", chave, false)` | Pelo menos uma pendência Compromisso na data, leitura sem erro | Compromisso | Abre módulo com data de referência, sem abrir cadastro |
| Ver pendências de Lembrete | `.check-calendario-acao` | [mostrarSelecao → criarBotao](../calendario/painel.js#L757) | `abrirModulo("lembrete", chave, false)` | Pelo menos uma pendência Lembrete na data, leitura sem erro | Lembrete | Abre módulo com data de referência, sem abrir cadastro |

O [abrirModulo local](../calendario/painel.js#L635) encaminha para `app.abrirModulo(modulo, { data: chave, abrirFormulario: false })`. No fallback, ativa Meus Planos, tenta persistir a página ativa e aciona o atalho do módulo. Esse fallback não cria outro botão neste painel.

## Quantidades, coexistência e exclusividades

| Situação mobile | Botões no painel da data | Botões na camada | Total no DOM associado | Disponíveis para interação |
|---|---:|---:|---:|---:|
| Inicialização sem seleção, limpeza mensal ou erro de leitura | 0 | 0 | 0 | 0 |
| Data vazia ou preenchida sem pendências; radial nunca criado | 1 | 0 | 1 | 1 |
| Data com pendências em P módulos; radial nunca criado | 1 + P | 0 | 1 + P (máximo6) | 1 + P |
| Radial aberto, com P consultas já presentes | P (bloqueados por inert) | 7: acionador + cinco opções + Continuar | 7 + P (máximo12) | 7 após estabilização; opções/Continuar protegidos durante transições |
| Radial recolhido, instância preservada, com P consultas | 1 + P | 6 ocultos: cinco opções + Continuar | 7 + P (máximo12) | 1 + P (máximo6) |
| Fechamento em curso | P bloqueados | 7 até concluir a animação | 7 + P | Opções e Continuar desabilitados; acionador/fundo/Voltar concluem fechamento |
| Seleção anual invalidada | Até5 consultas anteriores, se existiam | 0 | Até5 | Consultas anteriores preservadas pelo contrato CAL-01.5.2 |

P varia de0 a5. Máximo associado: **12 elementos button**, não12 ações simultaneamente disponíveis. Máximo visível/disponível na camada estabilizada: **7**; máximo disponível no painel recolhido: **6**. Quantidade não cresce com o número de registros.

- Os cinco radios coexistem; somente o ESTADO selecionado é mutuamente exclusivo. Todos usam o mesmo select como fonte de escolha.
- O acionador no painel e o acionador da camada são uma única instância movida entre os dois locais: nunca somar dois botões.
- As cinco consultas podem coexistir entre si e com o cadastro; ficam inacessíveis enquanto o radial bloqueia o fundo. “Pendente” por registro é texto, não botão.
- Ausência de seleção inicial/erro de leitura é incompatível com renderização normal de cadastro/consultas. Navegação anual é a exceção contratual: preserva resumo e consultas anteriormente renderizadas, mas remove o circular/radial; navegação mensal limpa o painel.
- `+ Criar Plano`, classe `.check-calendario-acao`, é a alternativa textual de [criarAcaoPlano](../calendario/painel.js#L659), inserida apenas no ramo `!mobile` quando não há registros. Não é botão coexistente do fluxo mobile e não entra nas contagens acima. O ramo legado de criação de plano sem acionador também não é outro botão no fluxo mobile normal.

## Outros controles associados que NÃO são botões

| Controle | Elemento / classe | Handler / comportamento | Referência |
|---|---|---|---|
| Toque externo | div `.check-radial-backdrop` | Fecha com `definirAberto(false, true)`; sem foco; não é button | [criarPlanoNaData](../calendario/painel.js#L460) |
| Fonte da escolha do módulo | select em `.check-calendar-module-select.check-radial-seletor-fonte` | `change → atualizarSelecao`; oculto visualmente/acessibilidade/tabulação na apresentação radial | [criarPlanoNaData](../calendario/painel.js#L231) |
| Teclado/Voltar | Listener da camada e contrato temporário de retorno | Escape fecha; Tab contém foco; setas/Home/End selecionam módulo; Voltar fecha somente a camada antes de navegar | [criarPlanoNaData](../calendario/painel.js#L440) |
| Linhas luminosas / símbolo central | Cinco spans `.check-radial-ray` e SVG do mesmo acionador | Elementos decorativos; não geram botões adicionais | [criarPlanoNaData](../calendario/painel.js#L306) |
| Datas, feriado, resumo e registros | strong, p, ul, li, span | Informação sem handler próprio de consulta por registro; não há botões “Editar”, “Excluir”, “Ver detalhes” ou “Cancelar” gerados por mostrarSelecao | [mostrarSelecao](../calendario/painel.js#L671) |

Setas do calendário, seleção de ano e células com role=button ficam fora de `.check-calendario-status` e fora da camada radial; não integram este inventário. Nenhuma proposta de redesign nesta etapa.

## Checkpoint confirmado e DF3

Resultado CAL-02.3 fornecido pelo operador, não executado novamente: check412/412; zero falhas, cancelamentos, skipped e TODO; duração11,73segundos. E2E e homologação Android pendentes; CPD-06 permanece aberto. Não inferir aprovação visual/Android do check.

Nova etapa CAL-03.0, documental: PRE/POS, consumo, tokens, capacidade de contexto e modelo/effort efetivos não informados; não reutilizar PRE66/40 da implementação anterior como medição desta etapa. Campos desconhecidos permanecem vazios/pendentes, sem bloquear execução. Nenhum check/E2E/sincronização/compilação/commit/push executado. Produção, CSS, testes e evidências preservados.

## Adendo vigente — CAL-03.1 — 18/12/2026

Removido na origem, em [mostrarSelecao](../calendario/painel.js#L671), somente o bloco que deduplicava pendências por módulo (`modulosPendentes`, Array.from/Set/map), iterava os módulos e criava “Ver pendências de [módulo]” com callback exclusivo `abrirModulo(modulo, chave, false)`. As cinco linhas da tabela histórica de consultas acima não representam mais botões existentes. Nenhuma ocultação CSS e nenhuma alteração no menu radial.

| Grupo vigente | Botões | Condição / coexistência |
|---|---:|---|
| Acionador +/× | 1 | Data selecionada e leitura sem erro; mesmo elemento movido painel/camada |
| Cinco opções radiais | 5 | Instância radial; visíveis/ativas ao abrir, escolha exclusiva |
| Continuar | 1 | Instância radial aberta; cadastro e data preservados |
| Consultas de pendências | 0 | Removidas integralmente, independentemente de módulo, quantidade de registros, tempo ou navegação |

Máximo associado agora **7 buttons no DOM** (antes12). Radial aberto:7 disponíveis após estabilização, painel sem botão enquanto o acionador está na camada. Radial recolhido:1 disponível no painel e6 ocultos na instância. Antes da primeira abertura:1. Sem seleção inicial, erro ou invalidação anual/mensal:0; resumo anual e textos permanecem conforme contrato. Não há mais consultas preservadas na navegação anual, pois não são geradas.

Preservados [criarBotao](../calendario/painel.js#L626), [abrirModulo](../calendario/painel.js#L635) e [criarAcaoPlano](../calendario/painel.js#L659), ainda utilizados pelo cadastro/fallback. `.check-calendario-acao` continua pertencendo a Continuar e à ação textual legada; `.check-calendario-pendente` continua identificando resumo/estados textuais. Não há estilo exclusivo dos cinco botões a excluir. Classificação, dados, persistência, indicadores e infraestrutura temporal inalterados.

Teste preexistente de consultas adaptado para ausência, conservando verificações válidas de cadastro fallback, ativação de Meus Planos, tentativas de armazenamento e avisos de falha. Acrescentado1 teste mobile que cobre uma pendência por módulo, cinco módulos simultâneos, atualização temporal central, navegação anual e ciclo radial, preservando resumo/indicadores/Continuar. Esperados36 testes registrados no arquivo (35 anteriores +1), sem execução. Agregado esperado413 apenas se mantida a mesma base412 do check informado; não é resultado confirmado. E2E/menu radial existentes não alterados. DF3 atual sem novas métricas informadas; campos pendentes não bloqueiam execução. CPD-06 segue aberto; E2E/Android pendentes.

## Adendo vigente — CAL-03.2 — 18/12/2026

CAL-03.2 substitui a confirmação em duas etapas: removidos o botão Continuar, seu contêiner .check-radial-confirmacao, referências exclusivas, estilos e espaço/cálculos geométricos da confirmação NO MOBILE. A tabela histórica original e o adendo CAL-03.1 permanecem como histórico, não como estado vigente.

| Botão mobile vigente | Classe | Criação / handler | Condição / destino |
|---|---|---|---|
| +/× | .check-calendario-adicionar.check-radial-toggle | criarAcaoPlano / criarPlanoNaData / alternar | Uma instância; abre ou fecha radial, preserva reserva/foco/scroll |
| Financeiro | .check-radial-item | criarPlanoNaData / callback da opção | Acionamento explícito define financeiro, mantém branco e encaminha cadastro/data após fechamento |
| Estudo | .check-radial-item | criarPlanoNaData / callback da opção | Mesmo fluxo para estudo |
| Rotina | .check-radial-item | criarPlanoNaData / callback da opção | Mesmo fluxo para rotina |
| Compromisso | .check-radial-item | criarPlanoNaData / callback da opção | Mesmo fluxo para compromisso |
| Lembrete | .check-radial-item | criarPlanoNaData / callback da opção | Mesmo fluxo para lembrete |
| Continuar | REMOVIDO no mobile | Nenhum gerador mobile | Não existe botão, contêiner, reserva geométrica ou estilo exclusivo |
| Consultas de pendências | REMOVIDAS pela CAL-03.1 | Nenhum gerador | Ausentes também após tempo/ano/ciclo radial |

[Implementação vigente](../calendario/painel.js): callbacks dos ícones reutilizam seletor.value, atualizarSelecao, cadastroAoFechar/abrirCadastro e definirAberto(false,true), sem segundo sistema de cadastro. Cada nova abertura inicia sem módulo selecionado. Setas/Home/End percorrem o FOCO sem alterar seleção nem abrir formulário; Enter/Espaço nativos do button confirmam o ícone focalizado. Fundo/Escape/Voltar cancelam também encaminhamento pendente durante a retração. Abertura do formulário uma única vez, após restauração de inert/foco/scroll e fim do fechamento. Símbolo/ícones/SVGs/cores/linhas/radial flutuante e dados preservados.

Contagem vigente: máximo6 elementos button associados (1 acionador+5 ícones), todos disponíveis no radial estabilizado; recolhido1 disponível e5 na camada oculta. Antes da primeira abertura1; sem seleção/erro/invalidação0. Nenhum Continuar ou consulta no mobile. Compartilhados criarBotao, abrirModulo e .check-calendario-acao preservados. Consumidor legado não mobile de Continuar preservado no ramo sem acionador, necessário aos contratos fora do escopo; guarda mobile impede criar esse legado sem circular. Não há contêiner de confirmação nem mesmo nesse legado.

Testes preparados: contratos diretamente afetados adaptados sem reduzir tolerâncias;38 unitários registrados (36 anteriores +2), dois novos cenários E2E (Enter/Espaço) por projeto, além dos cinco cadastros/data existentes agora diretos. Agregado unitário415 é apenas expectativa se a mesma base412 anterior incluir as três adições CAL-03.1/03.2, não resultado executado. Sem execução de testes/check/E2E, snapshots, sincronização, compilação, commit ou push. CPD-06 aberto; Android/E2E pendentes. DF3 desta etapa sem métricas atuais fornecidas, sem bloqueio ou valores inventados.


## Adendo vigente ? CAL-03.3 ? 18/12/2026

Os cinco ?cones Financeiro/Estudo/Rotina/Compromisso/Lembrete navegam para Meus Planos no painel correspondente pelo contrato Ver detalhes: CheckApp.abrirModulo(modulo), sem op??es, sem data e sem formul?rio autom?tico. Navega??o somente ap?s fechamento completo; cancelamentos anulam a a??o. Mant?m-se seis bot?es associados (acionador + cinco ?cones), sem Continuar/consultas no mobile. Acionador mant?m apar?ncia/rota??o e foco de teclado; outline de toque suprimido somente em :focus:not(:focus-visible). Hist?rico anterior preservado; finalidade de cadastro dos adendos anteriores foi substitu?da no mobile. Implementa??o local pendente de homologa??o.

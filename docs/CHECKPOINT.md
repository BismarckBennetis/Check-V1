# Continuidade incremental — CKP-369

Fonte histórica: [checkpoint de transição](../CKP-369_TRANSICAO_DF3-v2.6_2026-12-15.md), preservado integralmente. Este documento registra apenas incrementos; não substitui evidências.

## 2026-12-15 — TEST-13.2.4.4

- Base Git conferida: main, HEAD 3af1e93. Alterações anteriores em mobile.css e tests/e2e/checklist-mobile.spec.cjs, ainda sem commit; checkpoint de transição não rastreado.
- TEST-13.2.4.3 homologada pelo operador nesta conversa: Financeiro/formulário 6/6, ampliação 200% 2/2, zero ocorrências geométricas informado pelo operador. Os totais de aprovação foram conferidos nos dois JSON locais.
- [Evidência 13.2.4.3](../test-evidence/test-13-2-4-3-operador-20261215-020432-744c1d2ea6a8462c87495170617f4234/): ampliacao/resultado.json e visual-financeiro/resultado.json.
- TEST-13.2.4.4: ajuste restrito aos períodos da Rotina: máximo intrínseco da linha da grade e folga simétrica de 3px nos títulos. Revisão estática realizada; validação visual e de acessibilidade pendente do operador. Não declarar homologação.
- Não alterados nesta intervenção: JS de produção, AT-01, outros painéis, testes, asserções, snapshots ou tolerâncias. Nenhum Playwright ou commit executado.
- Próximo passo: operador executar 2 ampliações e 4 visuais Rotina (vazio/preenchido em 360×800 e 390×844), preservar JSON/artefatos e fornecer DF3 pós. Comparar visualmente antes de autorizar avanço.
- 150% e 175%, regressão consolidada, heap e recuperação do Lembrete permanecem pendentes conforme fonte histórica; não autorizados nesta intervenção.

Índice: [métricas](DF3_METRICAS.csv), [metodologia](FUT-IA-01.md), [decisões](DECISOES_TECNICAS.md).

## 2026-12-15 — TEST-13.2.4.5 / resultado parcial da 13.2.4.4

- Atualização do estado anteriormente pendente: JSON da 13.2.4.4 confirma ampliação 2/2 e visual Rotina 0/4; duração somada 45,785412 segundos. Não homologada a recuperação visual.
- [Evidências preservadas](../test-evidence/test-13-2-4-4-operador-20261215-024924-33bf0dc4401f4170a4fb050cb74a4f64/): ampliacao/resultado.json e visual-rotina/resultado.json.
- Pixels antes/depois informados pelo operador: vazio 360 592→592, preenchido 360 8096→8096, vazio 390 3081→2357, preenchido 390 9588→8864. Recuperação agregada informada: 6,78%; retrabalho CSS necessário.
- Métricas da 13.2.4.4 atualizadas na linha existente do CSV: pré 80/50/08, pós 83/51/15, contexto 40200→73100 de 500000, +3/+1 p.p., +32900 tokens líquidos, orçamento 7/1 p.p. Quatro documentos criados e AGENTS.md atualizado.
- 13.2.4.5: pré 83/51/15 e contexto 73100/500000 informados pelo operador; SOL 6.1 Médio indicado pelo operador. Pós e custo desta intervenção indisponíveis.
- Inspecionados apenas os comparativos preenchido 360 e vazio 390 e a cascata pertinente contra HEAD 3af1e93. Períodos e regiões inferiores divergem; alteração anterior não restaurou altura fixa do HEAD. Nenhum CSS alterado nesta etapa por falta de confirmação de solução segura.
- Próximo passo: operador fornecer geometria computada dos períodos e filhos (height, min-height, line-height, padding, margens e linhas da grade) a 100% e 200%, antes de autorizar nova correção. Não repetir a coleta visual sem alteração relevante.

## 2026-12-15 — TEST-13.2.4.6 / DF3 v2.7

- Preparado [instrumento geométrico](../tests/e2e/diagnostico-rotina.cjs) para execução exclusiva pelo operador. HEAD 3af1e93 isolado via git archive em temporário exclusivo; layout atual intacto. Sem CSS novo, snapshots ou execução Playwright pelo agente.
- Mede vazio/preenchido, 360×800 e 390×844, HEAD 100%, atual 100% e atual 200%, reutilizando fixture e ampliação atuais. JSON esperado no diretório exclusivo informado: geometria-comparativa.json; relatório parcial preservado se a coleta falhar.
- CSV ampliado incrementalmente para DF3 v2.7, com estimativas separadas de observações; registro único da 13.2.4.5 incluído conforme operador. Métricas próprias da 13.2.4.6 indisponíveis.
- Verificações do agente limitadas à sintaxe JavaScript, delimitadores dos helpers e integridade tabular; coleta geométrica e causa final continuam pendentes. Aguardar dados do operador antes de corrigir CSS.

## 2026-12-15 — TEST-13.2.4.7

- Resultado recebido da 13.2.4.6: 12 amostras sem erros, conferido no [JSON existente](../test-evidence/test-13-2-4-6-operador-20261215-030825-aa8a3c016cef40478231facc3f128b5b/geometria-comparativa.json). Confirma cartões 43px vs HEAD 42px, agendas +1px e transbordamento do título a 200%; não equivale a aprovação geométrica.
- Métricas da 13.2.4.6 registradas sem duplicação: 85/51/18→87/52/22; contexto 91200→109100/500000; INPUT/OUTPUT estimados 700/2800 (4:1), consumo +2/+1 p.p., orçamento 4/1 p.p., crescimento líquido 17900. Instrumentação pelo operador, nenhuma correção CSS naquela etapa.
- 13.2.4.7: correção localizada na Rotina (max-content na cadeia vertical, padding inferior 3px e remoção das margens negativas dos títulos); justificativa e riscos em DECISOES_TECNICAS.md. Não executados Playwright ou commit; métricas pré/pós próprias indisponíveis.
- Próximo passo obrigatório: operador executar novamente diagnóstico em diretório novo e aprovar geometria; somente depois executar os seis testes de homologação. Não homologar a correção com base apenas na revisão estática.

## 2026-12-15 — TEST-13.2.4.8

- Atualização da 13.2.4.7: [JSON externo](../test-evidence/test-13-2-4-7-geometria-20261215-031710-a13f43b775114f1fa98ae07e7232b8e4/geometria-comparativa.json) confirma 12 amostras sem erros; recuperação geométrica somente parcial. 360px/100% recuperado; 390px/100% quebra Manhã; a 200% os filhos crescem, mas a linha externa fica em 43px. Retrabalho necessário; sem homologação.
- CSV: registrada 13.2.4.7 (87/52/22→89/52/25; contexto 109100→126000; INPUT/OUTPUT estimados 850/2600, razão aproximada 3,06; consumo 2/0 p.p.; orçamento 5/1; crescimento líquido 16900). Corrigida confirmação SOL 6.1 Médio na linha 13.2.4.6, conforme operador.
- 13.2.4.8: liberada expansão vertical apenas do painel Rotina, com piso 725px; grade sem compressão flex e piso 624px; linha externa acompanha max-content; quebra de emergência dos títulos deixa de usar anywhere. Demais painéis, AT-01, fontes, testes e snapshots preservados.
- Revisão estática apenas; nenhuma execução Playwright/commit. Métricas próprias desta intervenção indisponíveis. Aguardar nova coleta geométrica do operador em diretório exclusivo antes de qualquer outra intervenção ou homologação.

## 2026-12-15 — TEST-13.2.4.9

- 13.2.4.8: crescimento estrutural parcial aprovado pelo operador, 12 amostras sem erros no [JSON](../test-evidence/test-13-2-4-8-geometria-20261215-032430-7ce54ae6cc26403a9ff67f74955def10/geometria-comparativa.json). Refinamento visual pendente; não homologação integral.
- CSV atualizado: 89/52/25→91/52/28; contexto 126000→140100/500000; INPUT/OUTPUT estimados 900/2200, razão aproximadamente 2,44; consumo 2/0 p.p.; orçamento 4/1; crescimento líquido 14100 tokens. Sem duplicações.
- Correção residual implementada: margem superior de Pendências 7px para contribuição externa 101px, sem alterar a estrutura crescente. Manhã em 390px continua pendente por ausência de medida dos glifos; diagnóstico complementado com Range e canvas, sem executar Playwright.
- Próximo passo: nova coleta pelo operador em diretório exclusivo; confirmar última linha e examinar dados texto dos títulos antes de nova correção. Nenhum outro painel, fonte, snapshot, asserção ou commit alterado. Não iniciar outra intervenção.

## 2026-12-15 — TEST-13.2.4.10

- Resultado 13.2.4.9 informado pelo operador: 12 amostras sem erros; 360px/100% recuperado nos 21 elementos; crescimento estrutural preservado. Em 390px/100%, déficit textual 0,765625px confirmado por Range no HEAD; Manhã ainda quebrava.
- CSV: linha única 13.2.4.9 com 91/52/28→93/52/30, contexto 140100→150400/500000, INPUT/OUTPUT estimados 650/1900, proporção aproximada 2,92, consumo 2/0 p.p., orçamento 3/1 e crescimento líquido 10300. Caminho da evidência 13.2.4.9 não fornecido nesta mensagem; fonte dos resultados é o operador.
- Correção 13.2.4.10: padding direito de Manhã 8→7px na regra responsiva existente; regra posterior de 360px mantém 3px. Nenhuma fonte, hierarquia vertical, outros painéis, testes ou snapshots alterados.
- Aguardar validação geométrica pelo operador em diretório exclusivo; sem Playwright ou commit pelo agente. Métricas próprias desta intervenção indisponíveis; não iniciar outra etapa.

## 2026-12-15 — TEST-13.2.5.1 / transição Rotina → Lembrete

- Resultados fornecidos pelo operador, sem reexecução pelo agente: 13.2.4.10 teve validação inicial 4/6 e 24 pixels residuais somados. 13.2.4.11: três snapshots da Rotina atualizados com autorização do operador, oito execuções manuais, revalidação independente 6/6, tempo total 36,9s e nenhum prompt adicional ao Codex. Homologação localizada da Rotina concluída, não regressão global.
- 13.2.5: quatro execuções manuais Lembrete, 0/4; divergências vazio/preenchido 360: 1832/6914, 390: 1831/5348, total 15925 pixels; nenhum snapshot atualizado. Caminhos dessas evidências não fornecidos nesta solicitação.
- 13.2.5.1: comparação localizada contra HEAD 3af1e93 identifica mudanças de quebra/altura em Pendências e top/line-height em HOJE. Sem CSS novo: falta geometria para separar causalidade dos três sintomas. Instrumento existente parametrizado para lembrete, mantendo rotina como padrão.
- Próximo passo: operador coletar geometria do Lembrete (HEAD 100%, atual 100/200%, vazio/preenchido, somente 360×800 e 390×844) em diretório exclusivo; não repetir testes visuais neste diagnóstico. Demais painéis, AT-01, snapshots e asserções intactos; sem Playwright ou commit pelo agente.

## 2026-12-15 — TEST-13.2.5.2

- 13.2.5.1: diagnóstico externo 12/12 sem erros no [JSON](../test-evidence/test-13-2-5-1-geometria-20261215-035754-f666c10e25624e5694dba8235f10744d/geometria-comparativa.json); nenhuma alteração CSS naquela intervenção. Causas geométricas agora fundamentadas; dados detalhados em DECISOES_TECNICAS.md.
- CSV: registro único 94/53/31→96/53/34; contexto 155200→168200; INPUT/OUTPUT estimados 950/1700, proporção aproximada 1,79; consumo 2/0 p.p., orçamento 3/1, crescimento líquido 13000. Esquema de 27 campos preservado.
- 13.2.5.2: CSS exclusivo do Lembrete recupera top/ritmo de HOJE, largura intrínseca e ritmo de Pendências e libera crescimento estrutural com mínimos próprios do Lembrete. Listas intencionalmente roláveis permanecem. hojeData é recipiente; filhos textuais já foram medidos a 200%, não modificar asserções nem JS.
- Aguardar nova coleta pelo operador em diretório exclusivo, sem homologar a correção por revisão estática. Nenhum Playwright/commit pelo agente; demais painéis preservados. Métricas próprias da etapa indisponíveis.

## 2026-12-15 — TEST-13.2.6 / validação intermediária preparada

- Git inicial verificado: main/3af1e93, oito rastreados modificados e seis não rastreados; diff inicial 236 inserções/uma exclusão, incluindo cinco snapshots já atualizados pelo operador. Nenhum snapshot modificado nesta intervenção; commit bloqueado.
- Resultado 13.2.5.2 informado pelo operador: recuperação geométrica Lembrete e 200% aprovado; validação intermediária 4/6 em 33s, dois snapshots 360px com 509 pixels residuais cada. Complexidade 6/10 informada. Métricas registradas no CSV.
- 13.2.5.3: dois snapshots completos Lembrete/360 autorizados, atualizados diretamente das capturas inspecionadas pelo operador, sem atualização não autorizada; revalidação independente 6/6 em 32,8s, sem novo prompt ao Codex. Lembrete homologado localmente; Rotina também homologada. Não equivale a regressão global.
- Evento separado: renovação em 15/12/2026 04h42 local (UTC-04), DF3 99/53/37→0/53/contexto não confirmado; último contexto medido 183200/500000. Não computar a queda de franquia como economia. Modelo operacional informado: SOL 6.1 Médio.
- Preparados 150/175% pelo mesmo mecanismo de 200%, cinco painéis e seus cinco formulários em Mobile-360/390: quatro casos novos, vinte visitas a painéis e vinte a formulários. Preservados os dois casos de 200%; total dirigido com regressão 200%: seis. Acréscimo oficial de quatro E2E nos projetos atuais; total global não recontado pelo agente.
- Sem CSS preventivo, Playwright ou commit. Validação somente de sintaxe e compatibilidade de extração do helper instrumental. Resultados intermediários e métricas próprias da 13.2.6 pendentes. Não iniciar próxima etapa.

## 2026-12-15 — TEST-13.2.7 / regressão consolidada preparada

- 13.2.6: primeira execução inconclusiva por filtro incorreto (No tests found), conforme operador. Pré 0/53 após reset sem contexto imediato; pós 3/54/39, contexto 196100. Crescimento 12900 desde última leitura 183200, não medição de contexto imediatamente pré-intervenção. Métricas no CSV.
- 13.2.6.1: filtro corrigido manualmente, seleção confirmada com --list, nenhum novo prompt; seis aprovados/saída zero em 67,98s. Operador confirmou 1458/1458 alvos, 40 relatórios adicionais, 300 títulos/rótulos sem interseções sinalizadas no escopo auditado e 68 ocorrências de rolagem sem reprovação. 150/175/200% aprovados nas duas resoluções.
- Ressalvas: simulação CSS não equivale a zoom nativo; auditoria adicional de interseções apenas 150/175%. Quebras internas dos períodos da Rotina são refinamento futuro salvo perda funcional, não justificam nova implementação nesta etapa.
- Git atual conferido: main/3af1e93, oito rastreados modificados, seis não rastreados antes de preparar o script de regressão; diff 275 inserções/12 exclusões. Cinco snapshots pendentes já autorizados pelo operador; nenhum alterado nesta intervenção. Commit bloqueado.
- [Script de regressão](REGRESSAO-TEST-13.2.ps1): por padrão somente listagens. Com -Executar, lista antes todos os filtros e executa seis lotes Chromium mobile em sequência, 224 testes esperados estaticamente, reaproveitando os seis de ampliação da 13.2.6.1. Nenhuma alteração de produção/testes, asserções ou snapshots nesta etapa.
- Contagem oficial global e por lote pendente do --list pelo operador; agente não invocou Playwright nem para listagem. Listagem global inclui somente inventário, não execução de heap; lotes não incluem heap. Testes unitários não recontados nem executados. Nenhum novo total global de aprovação declarado.
- Evidências em subdiretório exclusivo test-evidence/test-13-2-7-operador-*; base-oficial/listagem.json, inventario.json e por lote listagem.json, execucao/resultado.json e artefatos. Parar na primeira falha/divergência; preservar inconclusivos. Aguardar operador, sem iniciar próxima etapa.

## 2026-12-15 — TEST-13.2.8 / encerramento técnico da TEST-13.2

- Base auditada: main/3af1e93; oito rastreados modificados e sete não rastreados, nenhum staged. Diff rastreado 275 inserções/12 exclusões e cinco PNGs; documentos/scripts não rastreados não entram nesse stat. Não executados add/commit/push ou Playwright.
- [Evidências consolidadas](../test-evidence/test-13-2-7-operador-20261215-050556-0b7b66632b864b21a8b389866e25cd56/): inventário e seis resultados JSON conferidos. 224/224 esperados, 224 resultados (uma tentativa por teste), zero unexpected/flaky/skipped, zero erros de runner e zero duplicidades por projeto/arquivo/título. Os seis de ampliação da 13.2.6.1 são reaproveitados conforme operador: cobertura consolidada 230/230, não regressão global.

| Lote | Resultado | Duração bruta JSON (s) |
|---|---|---|
| Checklist | 20/20 | 198,165085 |
| Visual | 42/42 | 75,628809 |
| Navegação/responsividade | 38/38 | 63,936989 |
| Acessibilidade | 34/34 | 111,038591 |
| Financeiro/Estudo/Rotina | 56/56 | 186,442341 |
| Compromisso/Lembrete | 34/34 | 132,750237 |

- Soma bruta 767,962052s → 767,96s, conforme operador. Soma dos seis valores individuais arredondados da solicitação é 767,97s: diferença de 0,01s exclusivamente por arredondamento, explicitada sem corrigir silenciosamente a fonte. Nenhum prompt adicional durante a execução, conforme operador.
- Base oficial local conferida na listagem: 436 E2E. Última base unitária confirmada 358, não reexecutada; base geral 794, sujeita à regressão geral. NÃO declarar 794/794 aprovados. Duas falhas históricas de heap continuam pendentes da TEST-13.3, não iniciada.
- Encerramento técnico: corrigidas leitura prematura de fontes em transição, geometria/fluxo financeiro e formulário, crescimento intrínseco e espaço textual da Rotina, quebra de Pendências/cabeçalho HOJE e estrutura rolável do Lembrete. Estudo e Compromisso preservados pela regressão. Recuperação visual dos cinco painéis confirmada pelo lote visual 42/42, com cinco referências autorizadas pelo operador.
- Modelo Híbrido Adaptativo: uso normal preservado por mínimos/layout homologado; ampliação permite quebra e crescimento localizado sem reduzir fontes, mantendo rolagens intencionais. 150/175/200% aprovados nas duas resoluções conforme evidências anteriores reaproveitadas; metodologia, verificações e tolerância de fonte mantidas, sem enfraquecimento de asserções.
- AT-01: nenhum JavaScript de produção, relógio, persistência ou lógica temporal alterado; mudança de produção somente em mobile.css. Cinco snapshots autorizados identificados e assinados no inventário em DECISOES_TECNICAS.md; sem novas imagens modificadas nesta auditoria.
- Limitações: simulação CSS não equivale a zoom nativo/sistema; auditoria adicional de caixas e interseções apenas 150/175%, não prova universal de ausência de oclusões. Escopo consolidado Chromium mobile 360×800/390×844, não regressão total multi-browser. Tipografia interna dos períodos e Auto-fit Text permanecem refinamentos futuros separados, sem implementação autorizada.
- Parecer: APTO tecnicamente para commit exclusivamente do escopo TEST-13.2 e dos 15 arquivos classificados para inclusão no inventário; execução do commit continua bloqueada até autorização expressa. Sem limpeza física. Sugestão: fix: homologar crescimento adaptativo e ampliacao textual mobile.

## 2026-12-15 — TEST-13.2.9 / autorização expressa para commit

- Operador autorizou expressamente commit exclusivamente dos 15 arquivos inventariados na 13.2.8, com mensagem fix: homologar crescimento adaptativo e ampliacao textual mobile; sem push automático, amend ou limpeza física.
- Pré-verificação: main/3af1e93, staging vazio, oito rastreados modificados/sete novos; conjunto exato de 15 arquivos e SHA-256 dos cinco snapshots coincidem com a auditoria. Nenhum código de produção, teste ou snapshot alterado nesta preparação; somente quatro documentos atualizados incrementalmente.
- 13.2.8 registrada no CSV: 6/54/42→9/55/47, contexto 212000→232700/500000, consumo 3/1 p.p., orçamento 3/1, crescimento líquido 20700; INPUT/OUTPUT estimados 1500/2500 (aproximadamente 1,67), complexidade estimada 4/10 e retrabalho identificado zero, conforme operador. Parecer APTO, 15 arquivos auditados e cinco snapshots decodificados sem erro.
- Calibragem acumulada fornecida: orçamento 50 p.p., consumo observado 28 p.p., diferença 22 p.p., 44% abaixo do orçamento; não é economia causal de tokens.
- Este registro precede o commit e não declara sua realização. Commit condicionado à conferência final do staging exato e diff --cached --check; interromper diante de divergência. Novo HEAD e DF3 pós serão registrados na próxima atualização, sem nova edição após o commit nesta intervenção.
- Pré da 13.2.9 informado: 9/55/47, contexto 232700/500000, modelo operacional SOL 6.1 Médio. Cobertura consolidada 230/230; base 436 E2E + 358 unitários não implica 794/794 aprovados. TEST-13.3/heap e Auto-fit Text não iniciados.

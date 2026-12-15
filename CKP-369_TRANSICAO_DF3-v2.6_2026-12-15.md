# CKP-369 — Checkpoint de transição | Check.ing / Check-V1

Data: 15/12/2026 (horário local UTC−04). Estado consolidado a partir dos relatórios do operador e da conversa; não é inspeção direta do repositório. Preservar o chat anterior e as evidências originais.

## 1. Estado do projeto

- Diretório: `C:\Users\DELL\Documents\Check-V1`.
- Branch esperada: `main`; último HEAD confirmado anteriormente: `3af1e93` (correção de ciclo de foco mobile Firefox e regressões). Confirmar com Git na retomada. Push não confirmado.
- Último estado relatado: `mobile.css` e `tests/e2e/checklist-mobile.spec.cjs` modificados, sem commit. A execução posterior da TEST-13.2.4.3 ainda não tem relatório técnico recebido; conferir diff atual antes de qualquer intervenção.
- Inventário de referência: 358 testes unitários + 432 E2E = 790. Última suíte unitária confirmada: 358/358. Não afirmar 790/790 ou percentual global atual sem regressão consolidada.
- AT-01 preservada: CheckClock como fonte única de data civil, arquitetura temporal centralizada. Preservar persistência, fluxos e identidade visual. KISS.
- Commit bloqueado até homologação e autorização explícita. Não fazer reset, stash, checkout destrutivo, push ou atualização de snapshots por iniciativa própria.

## 2. Histórico técnico e evidências

| Etapa | Resultado confirmado ou relatado |
|---|---|
| TEST-13.0 | 776/788; 8 falhas de foco Firefox, 2 de ampliação textual, 2 de heap. |
| TEST-13.1 / 13.1.1 | Ciclo de foco Firefox corrigido, 54/54 execuções direcionadas, fixture de teste corrigida; 358/358 unitários; commit 3af1e93. |
| TEST-13.2.1 | Diagnóstico: leitura do tamanho computado antes do fim da transição CSS, não falha generalizada de ampliação. Auto-fit existente localizado em indicadores financeiros, não confirmado como causa. |
| TEST-13.2.2 | `ampliarTexto` aguarda transições de font-size, limite de 5 s, sem espera fixa; 486/486 medições a 200%; 45 ocorrências geométricas (25/20), 0/2 cenários aprovados. |
| TEST-13.2.3 | CSS híbrido localizado. 486/486; ocorrências 45→12 (6/6); regressão visual 6/18; total 6/20. Compromisso e formulário preservaram referências normais. |
| TEST-13.2.4.1 | Triagem somente leitura: 12 comparativos (36 imagens de origem), sem novos testes. Rotina: Manhã quebra em 390px, agendas deslocadas. Lembrete: Pendências quebra em 360px, cabeçalho/listas deslocados. Financeiro: setas e cabeçalho; formulário: Vencimento. |
| TEST-13.2.4.2 | Setas no fluxo da grade, entrelinha 1, compensação de deslocamento original 4px, sobrescrita de nowrap específico na linha Tipo/Vencimento. Ampliação 2/2, formulário 2/2, financeiro visual 0/4, total 4/8; 0 ocorrências geométricas detectadas. 52,48 s de testes externos. |
| TEST-13.2.4.3 | Prompt de refinamento dos 67 pixels residuais enviado; DF3 pós recebido. Relatório, diff e validação pós ainda pendentes. Não presumir implementação bem-sucedida. |

Evidências locais (relativas à raiz; confirmar existência):
- `test-evidence/test-13-1-operador-20261215-001849-ad2562f3bc2d4a288459b7d85bdf633d`
- `test-evidence/test-13-2-2-externo-20261215-010044-446080e877c9445e9c1820ceb4739135`
- `test-evidence/test-13-2-3-operador-20261215-012505-ee20fe14f3f6435f8e562030c42dd47b` (ampliacao/resultado.json e visual/resultado.json)
- `test-evidence/test-13-2-4-2-operador-20261215-014042-6e9088eb25f54ca7a2d129e60a6362ca` (ampliacao/resultado.json e visual-financeiro/resultado.json)

Financeiro: pixels divergentes antes/depois em vazio 360: 1039→67; preenchido 360: 1039→67; vazio 390: 1030→67; preenchido 390: 1029→67. Soma 4137→268 (redução de 93,52%). Os 67 pixels iguais sugerem causa comum, ainda não comprovada neste checkpoint. Não confundir ocorrências geométricas com defeitos únicos.

## 3. Política visual aprovada — Modelo Híbrido Adaptativo

Preservar layout normal a 100%, dimensões mínimas e rolagens existentes. Permitir crescimento vertical localizado e quebra de texto quando necessário, sem sobreposição ou corte. Validar 100%, 150%, 175% e 200%; somente os dois cenários de 200% passaram na última rodada, não houve homologação intermediária. Não detectar artificialmente o ambiente de teste nem compensar inversamente a ampliação do usuário.

Auto-fit Text é melhoria futura separada: redução controlada no uso normal, limite legível, recuperação do tamanho original quando houver espaço, quebra/expansão quando necessário. Não reduzir a fonte para neutralizar acessibilidade. Avaliar mecanismo real de preferência do usuário e interação com Auto-fit existente antes de implementar; não inferir zoom apenas pela largura. Não iniciar durante a recuperação visual.

## 4. FUT-IA-01 — série DF3

DF3 X/Y/Z: percentual consumido da franquia de 5h / semanal / ocupação da janela de contexto. Valores em p.p. para deltas; ocupação líquida não equivale a tokens processados ou faturados. Dados de interface arredondados. '-' significa não coletado, não zero. Orçamentos são estimativas operacionais, não limites oficiais.

| Etapa | Pré X/Y | Pós X/Y | Delta X/Y (p.p.) | Orçamento X/Y (p.p.) |
|---|---|---|---|---|
| 13.0 | 0/38 | 7/39 | 7/1 | - |
| 13.1 | 7/39 | 32/43 | 25/4 | - |
| Relatório 13.1 | 32/43 | 34/43 | 2/0 | - |
| 13.1.1 | 34/43 | 35/43 | 1/0 | 3/- |
| 13.2.1 | 35/43 | 43/45 | 8/2 | 5/1 |
| 13.2.2 | 43/45 | 49/46 | 6/1 | 3/1 |
| 13.2.3 | 49/46 | 60/47 | 11/1 | 8/2 |
| 13.2.4.1 | 60/47 | 67/48 | 7/1 | 3/1 |
| 13.2.4.2 | 67/48 | 72/49 | 5/1 | 5/1 |
| 13.2.4.3 | 72/49 | 78/50 | 6/1 | 3/1 |

Primeiro par de contexto (TEST-13.2.4.3): pré ~420.300/500.000 (84,06%); pós ~430.100/500.000 (86,02%); delta líquido ~9.800 tokens, +1,96 p.p.; saldo ~69.900. Modelo SOL 6.1 Baixo confirmado pelo operador. Complexidade estimada 3/10. Desvio da franquia 5h +100%, semanal 0%. Qualidade técnica pendente do relatório. Não inferir causalidade entre ocupação e consumo com uma amostra.

## 5. DF3 v2.6 — nova política operacional

- Na nova sessão, usar SOL 6.1 Médio como padrão fixo escolhido para a transição. Registrar configuração efetivamente usada; trocar somente por exceção justificada.
- Integrar diagnóstico, implementação localizada, revisão estática e relatório em um prompt quando tecnicamente relacionados. Não agrupar módulos independentes sem aprovação. Um painel por vez para recuperar design; não avançar sem validação visual do operador.
- Playwright exclusivamente pelo operador em PowerShell nesta fase (histórico de travamentos). Lotes >15 testes, regressão completa e repetição de estabilidade também pelo Shell. Codex prepara comandos, lê evidências, evita repetir coleta. Testes pequenos não-Playwright apenas quando necessários e dentro da autorização.
- Inspecionar inicialmente um comparativo representativo, ampliar somente se necessário; preferir JSON e regiões específicas. Não alterar snapshots, tolerâncias, asserções ou critérios para mascarar falhas.
- Antes do primeiro prompt em chat novo: coletar DF3 X/Y e print de contexto, com capacidade. Depois: operador envia DF3 pós + print pós; aproveitar como próximo pré somente se não houve atividade intermediária relevante, compactação, novo chat ou reinício de franquia. Registrar eventos de quebra de comparabilidade e nova linha de base.
- Registrar etapa, modelo/effort confirmado, complexidade estimada, orçamento, consumo, contexto, tempo disponível, escopo, resultados, retrabalho, número de execuções e evidência. Comparar custo acumulado por problema resolvido e homologado, não somente por prompt. Não alegar economia causal ou qualidade medida a partir de notas subjetivas.
- Manter dados para documentação portátil e estudo futuro de otimização de IA/fine-tuning. Esta série é observacional; não constitui por si só dataset validado de treinamento.

## 6. Retomada no novo chat — ordem obrigatória

1. Conferir `git branch --show-current`, `git rev-parse --short HEAD`, `git status --short`, `git diff --stat`, `git diff --check`. Não alterar nada nesta conferência.
2. Recuperar relatório da TEST-13.2.4.3 da sessão anterior, se disponível. Conferir diff localizado, arquivos e evidências. Se o relatório não estiver disponível, declarar lacuna; não repetir implementação automaticamente.
3. Se a 13.2.4.3 já tiver modificado CSS, validar os oito cenários anteriormente definidos pelo operador (2 ampliação + 6 visuais financeiros). Caso ainda não tenha implementado, propor ação mínima após diagnóstico de um comparativo; sem commit e sem snapshots.
4. Depois de Financeiro validado e aprovado pelo operador, recuperar Rotina, depois Lembrete, mantendo Compromisso e formulário preservados. Revalidar o comportamento geométrico após alterações.
5. Consolidar regressão visual e validar 150% e 175% com metodologia explícita; confirmar 100% e 200%, executar suíte pertinente e revisar diff. Homologação/commit somente com autorização.
6. TEST-13.3: investigar as duas falhas de heap ainda pendentes. TEST-13.4: regressão geral; TEST-13.5: documentação. Auto-fit complementar em etapa própria autorizada, sem misturar com correção pendente.

## 7. Prompt inicial para o novo Codex

Leia este checkpoint e as diretrizes existentes do repositório (incluindo AGENTS.md, se presente). Estamos retomando CKP-369, TEST-13.2.4.3, em SOL 6.1 Médio, DF3 v2.6. Execute apenas a conferência de estado Git descrita na seção 6, item 1; apresente divergências entre o estado real e o checkpoint. Identifique se há relatório/evidência local da última intervenção sem varrer novamente todos os traces ou imagens. Não altere arquivos, não execute Playwright, não atualize snapshots, não faça commit. Informe o próximo passo recomendado, considerando que a última validação conhecida é 2/2 ampliação, 2/2 formulário e 0/4 financeiro visual com 67 pixels divergentes por cenário. Aguarde autorização do operador para implementar. Preserve AT-01, KISS, identidade visual e correção metodológica de ampliarTexto. Use relatório curto, com fatos verificados separados de hipóteses.

## 8. Limitações e preservação

Este arquivo não contém o histórico integral do chat nem os artefatos originais; complementa, não substitui, Git, relatórios JSON, imagens e traces. O assistente não acessou o repositório local nesta criação. Confirmar HEAD, branch, diff, configuração do Codex e relatório final de 13.2.4.3 antes de retomar. Salvar uma cópia externa junto aos logs originais e às métricas. Não incluir segredos ou dados pessoais desnecessários em futura exportação de treinamento.

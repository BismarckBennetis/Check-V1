## DIRETRIZ VIGENTE - TESTES VIA SHELL

- Todos os testes devem ser executados pelo operador via Shell/PowerShell.
- Codex deve implementar, revisar e preparar testes e comandos.
- Codex NAO deve executar CHECK, E2E, Playwright, Appium ou suites de testes.
- Verificacoes estaticas de sintaxe e integridade do diff sao permitidas.
- ChatGPT deve fornecer os comandos completos para execucao pelo operador.
- Resultados devem ser registrados somente apos execucao comprovada.
- Esta diretriz prevalece sobre referencias anteriores conflitantes.
- Manter KISS, sem criar novos protocolos.

---

# DIRETRIZ VIGENTE - KISS

PROT-GUARD-01 e seus mecanismos derivados estao
definitivamente descontinuados por decisao do proprietario.

Esta diretriz prevalece sobre todas as referencias
anteriores que exijam a utilizacao do GUARD.

- Nao executar prot-guard.cjs ou prot-guard.ps1.
- Nao exigir revisoes, liberacoes ou encerramentos GUARD.
- Nao bloquear atividades por ausencia do GUARD.
- Nao recriar o GUARD automaticamente.
- Nao exigir integracao obrigatoria RFP-PRE-01.
- Consultar os documentos pertinentes ao escopo.
- Executar autonomamente as operacoes tecnicas autorizadas.
- Manter KISS, seguranca, testes e evidencias.
- Manter checkpoints como registros de continuidade.
- Manter RFP como registro de falhas e prevencao.
- Preservar autorizacoes de commit, push e deploy.
- DF3 permanece descontinuado.
- Preservar NEO V8 e retomar o desenvolvimento.

Referencias anteriores ao GUARD possuem valor
exclusivamente historico.

---

# PROT-ECO-01 — Protocolo permanente

- Aplicar o princípio KISS: preferir soluções simples e mudanças mínimas.
- Trabalhar exclusivamente em mobile: 360×800 e 390×844. Criar, executar ou investigar testes desktop somente com autorização expressa.
- Inspecionar apenas arquivos, seletores e trechos pertinentes; evitar análises integrais, agentes paralelos e comandos redundantes.
- Identificar a causa antes de corrigir; reutilizar componentes e estilos homologados.
- Executar somente testes afetados e reaproveitar validações anteriores quando aplicáveis.
- Gerar capturas somente quando necessárias; salvar exportações na pasta Downloads.
- Limitar relatórios a 10 linhas, salvo problemas relevantes.
- Preservar segurança, arquitetura, persistência, funcionalidades e alterações anteriores.
- Não ampliar o escopo sem autorização; avançar autonomamente nas etapas técnicas autorizadas.
- Não fazer commit ou push sem autorização.

## Otimização rigorosa de consumo

Contexto informado pelo usuário: plano ChatGPT Plus; consumo semanal de 17% e saldo de 83% no momento desta atualização. Prioridade: concluir TEST-09, TEST-10, TEST-11 e TEST-12, sem iniciá-los sem autorização.

- Consultar somente arquivos diretamente relacionados à tarefa; evitar releituras, auditorias e investigações redundantes.
- Reutilizar códigos, funções, estruturas, componentes e estilos homologados; realizar alterações cirúrgicas, sem reescritas desnecessárias.
- Agrupar operações relacionadas quando tecnicamente seguro.
- Durante a implementação, executar testes específicos. Ao final de cada etapa de homologação, executar a regressão integral do escopo autorizado, reaproveitando resultados aprovados quando não houver alterações relevantes.
- Apresentar relatórios técnicos objetivos e resumidos, sem reproduzir códigos extensos; manter o limite de 10 linhas, salvo problemas relevantes.
- Informar quando uma operação exigir análise extensa e apresentar a justificativa.
- Preservar integralmente segurança, qualidade do código e cobertura dos testes; não sacrificar a confiabilidade do projeto para economizar recursos.
- As restrições de escopo mobile, autorização de novas etapas e autorização de commit ou push permanecem vigentes.


## Preservação de evidências e prevenção de regressões

- Nunca executar Playwright sem definir explicitamente um diretório de saída exclusivo.
- Armazenar relatórios JSON e respectivos artefatos em test-evidence/, utilizando subdiretórios exclusivos por execução.
- Nunca reutilizar diretórios que contenham evidências anteriores.
- Não excluir ou sobrescrever evidências sem autorização expressa.
- Preservar relatórios, capturas, traces e resultados inconclusivos.
- Incluir test-evidence/ nos backups do projeto.
- Após alterações no JavaScript de produção, executar npm.cmd run check antes de avançar.
- Não considerar uma correção homologada enquanto houver regressões nos testes anteriormente aprovados.
- Comunicar imediatamente qualquer perda de evidências ou regressão identificada.

## DF3 v2.6 — histórico (obrigações DF3 descontinuadas)

- SOL 6.1 Baixo é o padrão operacional definido pelo operador; Médio somente por exceção sinalizada no início do prompt. Registrar a configuração efetivamente confirmada, sem presumir troca automática de modelo.
- Integrar diagnóstico existente, implementação localizada, revisão estática e relatório por objetivo técnico; não agrupar módulos independentes sem autorização.
- Atualizar incrementalmente docs/CHECKPOINT.md, docs/DF3_METRICAS.csv, docs/FUT-IA-01.md e docs/DECISOES_TECNICAS.md, sem duplicar fontes nem reescrever o histórico.
- Registrar DF3 pré/pós X/Y/Z, capacidade de contexto, modelo/effort confirmado, escopo, resultados e evidências; distinguir estimativas e dados indisponíveis. Novo chat ou atividade intermediária relevante exige nova linha de base.
- Playwright é executado exclusivamente pelo operador; o agente prepara comandos e interpreta evidências, sem executar Playwright.
- Preservar todas as evidências anteriores em diretórios exclusivos; não sobrescrever relatórios, capturas, traces ou resultados inconclusivos.
- Recuperar um painel por vez, preservando AT-01 e o Modelo Híbrido Adaptativo; não avançar sem validação e autorização do operador.

## DF3 v2.7 — histórico (descontinuado)

- Complementar DF3 v2.6 com INPUT estimado, OUTPUT visível estimado (incluindo comandos), proporção OUTPUT/INPUT e método de estimativa; não tratar estimativas do operador como contagem do tokenizer ou faturamento.
- Registrar logs separadamente em bytes quando mensuráveis; não converter bytes em tokens sem método declarado nem somar logs automaticamente ao OUTPUT visível.
- Manter consumo observado 5h/semanal em pontos percentuais, crescimento líquido do contexto, problemas resolvidos e retrabalho em campos distintos. Ocupação de contexto não equivale a INPUT processado.
- Preservar linhas históricas do CSV; campos novos indisponíveis ficam vazios. Não duplicar etapas nem inferir solução/homologação a partir do volume de saída.

## TAC preventivo — restabelecido na TEST-13.3.1

- Antes de ampliar investigação, sinalizar escopo, necessidade e custo estimado; preferir leituras dirigidas e evidências existentes, parar ao alcançar o objetivo autorizado. Não inventar teto numérico: definição histórica detalhada de TAC não foi fornecida nesta retomada.

## CKP-369 / PROT-PROMPT-01 - Preparacao tecnica otimizada

- Localizar previamente arquivos, funcoes, seletores, dependencias e regras.
- Fornecer ao Codex caminhos, referencias e trechos relevantes.
- Identificar conflitos e causas provaveis antes da implementacao.
- Delimitar alteracoes autorizadas e componentes que devem ser preservados.
- Evitar diagnosticos amplos e leituras redundantes.
- Definir criterios de aprovacao e testes proporcionais ao impacto.
- Aplicar economia de recursos sem exigir métricas DF3.
- Manter SOL 1 Baixo como padrao.
- Distinguir codigo publicado de alteracoes locais nao verificadas.
- Preservar o protocolo de execucao de testes pelo operador.


## CPD-08.3 - Contrato mobile de Comprovantes
- Manter unica instancia financeiro/comprovantes.js para inicio e Meus Planos, sem navegacao artificial; retorno preserva origem e onlyReceipts/aria-pressed.
- Consulta mensal, elegibilidade e validacao de links permanecem existentes. Data, ordenacao e botoes por tipo nao aplicam filtros novos nem persistem preferencias nesta etapa.
- Preservar fonte16px CPD08.1 e escala manual1.25 Extrato. Testes preparados somente pelo agente, execucao pelo operador com evidencias exclusivas; homologacao pendente.


## PROT-HOM-01 - Homologacao fisica estruturada
- Cada criterio deve conter identificador individual, local exato, pre-condicao, acao do operador, resultado esperado detalhado e observacoes.
- Organizar em sequencia logica, reutilizando registros de teste e distinguindo mudanca de requisito, refinamento visual e defeito de implementacao.
- Usar estados Aprovado, Reprovado, Pendente e Bloqueado; permitir envio parcial e exibir contadores de progresso.
- Na apresentacao interativa, organizar etapas expansiveis. Nao declarar aprovacao de criterios nao executados.
- O assistente responsavel pela homologacao prepara o novo checklist apos a implementacao; execucao fisica e Playwright continuam exclusivos do operador.
- CPD08.5.1: rodada interrompida para consolidar requisitos, com7 aprovados,9 reprovados,2 bloqueados,19 pendentes, total37. Nao equivale a homologacao da CPD08.5.2.

## CPD-08.5.5 - Contrato financeiro aprovado
- Saldo derivado da colecao integral por caixa: receitas pela data e despesas pagas por dataPagamento, limitado ao dia atual ou fim historico do mes. Indicadores mensais continuam pela competencia do vencimento. Regra anterior receitas menos despesas foi substituida expressamente.
- Pagamentos legados sem data efetiva nao recebem data inventada: saldo deve informar indisponibilidade e exigir decisao do proprietario, sem bloquear operacoes independentes.


## PROT-FLUXO-01 - Continuidade e encerramento

- Manter somente uma tarefa em execução por vez.
- Não iniciar outra tarefa antes de concluir, adiar ou cancelar formalmente a atual.
- Admitir interrupção somente por dependência realmente bloqueadora, documentada e autorizada pelo proprietário.
- Não transformar automaticamente falhas de testes em novas frentes de desenvolvimento.
- Proibir expansão de escopo sem autorização.
- Definir critérios objetivos de encerramento antes da implementação.
- Aplicar PROT-TEST-01 com proporcionalidade, evitando revalidações desnecessárias.
- Preservar o progresso mediante commits locais coerentes.
- Registrar justificativas, pendências e condições de retomada.
- Alertar sobre violações deste protocolo, inclusive quando decorrentes de recomendações do próprio assistente.
- Manter PROT-MOBILE-01 e PROT-PROMPT-01.
- Codex deve priorizar implementação. Execução de testes somente quando autorizada.
- Commit local não equivale a homologação, push, merge ou deploy.


## PROT-PRE-01 - Consulta previa obrigatoria

Aprovado pelo proprietario em 27/12/2026.

- Consultar efetivamente o ultimo checkpoint e os protocolos vigentes
  aplicaveis antes de iniciar qualquer tarefa.
- Identificar etapa aberta, autorizacoes, restricoes, pendencias,
  evidencias anteriores, impacto e necessidade de testes.
- Preservar fila unica e evitar repeticoes desnecessarias.
- Havendo documento obrigatorio indisponivel, conflito de versao
  ou autorizacao ausente, bloquear a tarefa sem improvisar.
- Registrar a consulta de forma objetiva.
- Entregar scripts completos para copiar e colar; arquivo baixavel
  somente quando solicitado. Nao fechar o terminal.
- Atualizar incrementalmente os documentos locais.
- Checkpoints da Biblioteca sao complementares.
- Uma tarefa iniciada sem consulta obrigatoria e operacionalmente irregular.

## PROT-MASTER-01 / PROT-GUARD-01
Consulta efetiva por ciclo operacional e quando houver mudancas relevantes nos padroes; nao regressao, esquecimento ou salto de revisao. Aplicar docs/PROT-GUARD-01.md e scripts/prot-guard.ps1. Checkpoint a cada cinco minutos ativos; registrar violacoes e bloquear pre-condicoes nao satisfeitas. Todos os padroes anteriores permanecem vigentes.


## GOV-01.6 — Fluxo por escopo autorizado
A consulta efetiva ocorre no inicio do ciclo e quando fontes, versoes, escopo ou riscos mudarem. Reutilizar revisao vigente e hashes intactos; renovar a revisao quando exigida pelo GUARD. Fila unica significa uma tarefa, nao uma microetapa. A autorizacao do escopo abrange decisoes tecnicas ordinarias e testes proporcionais, respeitando permissoes e CHECK/E2E pelo operador. Liberacoes tecnicas podem ser realizadas pelo responsavel tecnico sem nova aprovacao humana quando ja abrangidas pelo escopo. Checkpoint a cada cinco minutos ativos e marcos, sem interromper a producao desnecessariamente. Consultar, implementar, testar, corrigir e entregar na mesma interacao quando possivel. Nao encerrar apenas com promessa ou planejamento se houver meios de executar. Bloquear somente a operacao afetada por fonte indispensavel ausente, conflito relevante, permissao ausente ou risco; nao contornar GUARD. Acoes criticas, ampliacao de escopo, commit, push, deploy e alteracao normativa continuam exigindo autorizacao aplicavel. DF3 descontinuado; registros historicos preservados, sem novas metricas obrigatorias.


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

## DIRETRIZ PERMANENTE - CODIFICACAO UTF-8

- Configurar UTF-8 antes de qualquer leitura ou saida PowerShell.
- Definir explicitamente a codificacao de leitura e gravacao.
- Preservar acentos e caracteres Unicode validos.
- Capturar stdout e stderr de processos externos em UTF-8.
- Usar indicadores ASCII seguros quando necessario.
- Validar logs e relatorios contra caracteres corrompidos.
- Preservar arquivos historicos; nao reescrever indiscriminadamente.
- Comunicar falhas de codificacao antes de avancar.
- Aplicar esta diretriz cumulativamente, mantendo KISS.

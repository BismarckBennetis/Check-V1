# RFP-01 - Registro de Falhas e Prevencao

Aprovado pelo proprietario em 28/12/2026.

## Regras permanentes

- Registrar todos os erros confirmados do assistente.
- Registrar inclusive erros corrigidos imediatamente.
- Distinguir falhas confirmadas de hipoteses.
- Registrar causa, impacto, correcao e prevencao.
- Identificar reincidencias sem apagar o historico.
- Consultar registros antes de operacoes semelhantes.
- Integrar registros ao checkpoint e FUT-IA-01.
- Nao exigir autorizacao individual para registrar falhas.
- Validar correcoes antes de declarar encerramento.

## RFP-001 - Encerramento prematuro

Falha: terminar interacoes apenas com planejamento.
Impacto: interrupcoes e retrabalho do operador.
Prevencao: executar ate entregar resultado ou bloqueio objetivo.
Estado: regra preventiva definida; acompanhamento continuo.

## RFP-002 - Autorizacoes redundantes

Falha: transferir decisoes tecnicas ordinarias ao proprietario.
Impacto: fragmentacao e atraso.
Prevencao: autonomia dentro do escopo autorizado.
Estado: regra normativa consolidada na GOV-01.6.

## RFP-003 - Consulta sem comprovacao

Falha: afirmar consulta sem evidencia suficiente.
Impacto: perda de confiabilidade.
Prevencao: distinguir leitura efetiva, memoria e fonte indisponivel.
Estado: acompanhamento continuo.

## RFP-004 - Checkpoint como interrupcao

Falha: interromper producao desnecessariamente para registrar.
Impacto: fragmentacao operacional.
Prevencao: checkpoint integrado a continuidade.
Estado: regra normativa consolidada na GOV-01.6.

## RFP-005 - Recursao PowerShell

Tarefa: GOV-01 GIT REV01.
Responsabilidade: assistente.
Causa: funcao Git chamou git; nomes case-insensitive.
Impacto: CallDepthOverflow antes do staging.
Correcao: Invoke-RepoGit e caminho explicito git.exe.
Prevencao: evitar colisao entre funcoes e executaveis.
Validacao: REV02 executou Git 2.56.0.windows.1.
Estado: corrigido.

## RFP-006 - Conversao de bytes Git

Tarefa: GOV-01 GIT REV02 e REV03.
Responsabilidade: assistente.
Causa: atributos text:auto e normalizacao de terminacoes.
Impacto: divergencia entre arquivo e blob; commit bloqueado.
Correcao: atributos especificos -text para arquivos protegidos.
Prevencao: validar atributos, hashes, blobs e checkout.
Evidencia: REV04, diff convencional EXIT2; CRLF EXIT0.
Estado: protecao em implementacao; checkout pendente.

## RFP-007 - Diagnostico Git ocultado

Tarefa: GOV-01 GIT REV03.
Responsabilidade: assistente.
Causa: wrapper descartou stdout ao lancar excecao.
Impacto: necessidade de diagnostico complementar.
Correcao: apresentar saida original e codigo de retorno.
Validacao: REV04 exibiu diagnostico completo.
Estado: corrigido no diagnostico; aplicar aos proximos scripts.


## RFP-008 - Reincidencia da RFP-006

Tarefa: GOV-01 GIT REV06.
Responsabilidade: assistente.
Falha: reutilizacao de git add nos arquivos protegidos.
Impacto: blob AGENTS.md divergente; novo retrabalho.
Recuperacao: index original restaurado; sem commit ou push.
Causa tecnica especifica: ainda nao isolada.
Correcao: hash-object --no-filters e update-index explicito.
Prevencao: nao substituir metodo anteriormente validado sem teste.
Estado: correcao REV07 aguardando validacao.


## RFP-009 - Argumento PowerShell interpretado como array

Tarefa: GOV-01 GIT REV07.
Responsabilidade: assistente.
Causa: argumento core.whitespace sem aspas.
Impacto: Git EXIT1; novo retrabalho.
Recuperacao: index original restaurado.
Correcao: argumento composto entre aspas.
Prevencao: validar argumentos de executaveis nativos.
Estado: REV08 aguardando validacao.

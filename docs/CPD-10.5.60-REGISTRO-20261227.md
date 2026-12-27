# CPD-10.5.60 - Registro consolidado de 27/12/2026

Periodo: desde 00h00, horario local.
Branch confirmada pelo operador: exp/contraste-fundos.
Escopo autorizado: Mobile-360, Mobile-390 e Android homologacao.

## Inventario dos arquivos entregues

| Horario local | Arquivo | Finalidade e situacao |
|---|---|---|
| 01:04 | CPD-10.5.60-05.15.2.8.ps1 | Homologacao nativa de edicao e reversao; 18/18 aprovados na execucao concluida |
| 01:18 | CPD-10.5.60-05.15.2.9.ps1 | Homologacao do retorno de foco; substituido pela versao corrigida |
| 01:24 | CPD-10.5.60-05.15.2.9-corrigido.ps1 | Retorno de foco; 12/12 aprovados |
| 01:32 | CPD-10.5.60-05.15.2.10.ps1 | Download independente; 13/13 aprovados |
| 01:41 | CKP-CPD-10.5.60-05.16.2-20261227.md | Checkpoint anterior a correcao do CHECK |
| 01:43 | CPD-10.5.60-05.16.2.ps1 | Preparacao da correcao dos mocks de teste; nao homologada nesta forma |
| 01:47 | PROT-PRE-01.md | Consulta previa obrigatoria; aprovado pelo proprietario |
| 01:53 | CKP-CPD-10.5.60-05.16.2.1-20261227.md | Checkpoint posterior ao CHECK 580/580 |

Os oito arquivos acima foram entregues pelo ChatGPT.
O inventario nao afirma que todos foram copiados para o repositorio local.
Comandos enviados diretamente pelo chat tambem integram o historico abaixo.

## Cronologia das evidencias

| Etapa | Resultado observado | Diretorio |
|---|---|---|
| 05.12.12 | Preparacao REV12 10/10; reinicializacao real confirmada | test-evidence/CPD-10.5.60-05.12.12-20261227-002119 |
| 05.13.3 | Reversao e cancelamentos 14/14 | test-evidence/CPD-10.5.60-05.13.3-20261227-002537 |
| 05.13.5 | Matriz financeira CPD-07.3: 2/2 | test-evidence/CPD-10.5.60-05.13.5-20261227-002837 |
| 05.13.6 | Parcelamento e reversao CPD-08.5.3: 2/2 | test-evidence/CPD-10.5.60-05.13.6-20261227-002936 |
| 05.13.7.1 | Consulta mensal CPD-08.5.8: 2/2 | test-evidence/CPD-10.5.60-05.13.7.1-20261227-003207 |
| 05.15.2.6 | Retorno Android: 15/15; 7 Backs | test-evidence/CPD-10.5.60-05.15.2.6-20261227-005114 |
| 05.15.2.8 | Edicao e cancelamento de reversao: 18/18 | test-evidence/CPD-10.5.60-05.15.2.8-20261227-011250-cff9baf4 |
| 05.15.2.9 | Retorno de foco: 12/12 | test-evidence/CPD-10.5.60-05.15.2.9-20261227-012729-f48b5e86 |
| 05.15.2.10 | Download nativo: 13/13; quatro arquivos com SHA-256 confirmado | test-evidence/CPD-10.5.60-05.15.2.10-20261227-013424-00873477 |
| 05.16.1 | CHECK 575/580; cinco falhas | test-evidence/CPD-10.5.60-05.16.1-20261227-013755 |
| 05.16.2 | Adaptacao bloqueada por ancora inconsistente; sem gravacao | test-evidence/CPD-10.5.60-05.16.2-20261227-015138 |
| 05.16.2.1 | Reteste 5/5; CHECK 580/580; exit 0 | test-evidence/CPD-10.5.60-05.16.2.1-20261227-015243 |

A aprovacao final de persistencia REV12 nao e inferida apenas
da preparacao e da reinicializacao.

## Correcoes e decisoes

- Extrato unificado no Inicio e em Meus Planos.
- Receitas e despesas pagas, com ou sem comprovante.
- Seletor mensal, filtros, ordenacao, edicao e download independente.
- Reversao e cancelamento utilizando os formularios originais.
- Retorno nativo, foco e preservacao dos registros originais homologados
  nos respectivos cenarios executados.
- A primeira tentativa 05.15.2.8 foi bloqueada por pre-condicao.
  A execucao posterior aprovou os 18 criterios.
- Tentativas bloqueadas sao preservadas como evidencias historicas.
- CHECK 05.16.1 apresentou cinco falhas do ambiente simulado.
- 05.16.2.1 corrigiu somente os dois arquivos de testes:
  tests/financeiro-periodo.test.cjs e tests/formulario-generico.test.cjs.
- Seletor real reutilizado; contratos escopo, childNodes e matchMedia
  adaptados; assertivas originais preservadas.
- Reteste 5/5; CHECK 580/580; 0 falhas, cancelamentos, skips e TODO.
- Duracao CHECK: 12594.6651 ms.
- Hashes dos arquivos de producao verificados antes/depois.
- Reteste 5/5 e subconjunto do CHECK; nao somar como testes distintos.

## Governanca e proxima etapa

PROT-PRE-01 aprovado em 27/12/2026.
PROT-ECO-01, PROT-FLUXO-01, PROT-PROMPT-01, PROT-TEST-01,
PROT-HOM-01 e PROT-CKP-01 preservados.
Impacto isolado da correcao de testes: N1. Acumulado: N3.
DF3 PRE/POS, volume, proporcao e contexto: indisponiveis
com metodo confiavel.
SOL Baixo permanece preferencia; configuracao efetiva nao confirmada.

CHECK aprovado.
Proxima etapa: CPD-10.5.60-05.16.3, E2E consolidado Financeiro
Mobile-360 e Mobile-390, mediante autorizacao.
Nenhum novo commit, push, merge ou deploy confirmado.


## CPD-10.5.60-05.16.4 - Consolidacao da regressao financeira

- Data: 27/12/2026.
- Branch: exp/contraste-fundos.
- CHECK anterior: 580/580.
- E2E inicial: 116/130; 14 falhas.
- Reteste funcional: 4/4.
- Reteste visual intermediario: 7/10.
- Reteste visual final: 3/3.
- E2E acumulado: 130/130.
- Consolidado CHECK e E2E Financeiro: 710/710.
- Resultado acumulado, nao uma nova execucao integral.
- Snapshots atualizados nesta regressao: 19.
- Backups e evidencias anteriores preservados.
- Producao preservada durante a recuperacao dos testes.
- Tentativa 05.16.3.4 bloqueada antes da gravacao.
- Tentativa 05.16.3.4.1: 16 snapshots atualizados.
- Etapa 05.16.3.6: 3 snapshots atualizados.
- Reteste final: zero falhas, skips ou instabilidades.
- EXIT CODE: 0.
- Evidencia final: test-evidence/CPD-10.5.60-05.16.3.6-20261227-022517.
- Impacto isolado documental: N1.
- Impacto acumulado: N3.
- PROT-TEST-01: E2E geral Mobile necessario.
- CHECK e homologacoes anteriores reaproveitados.
- DF3 atual: nao informado.
- Proxima etapa: 05.17 - regressao geral Mobile.
- Commit, push, merge e deploy nao autorizados.


## CPD-10.5.60-05.18.2 - Consolidacao pre-CPD

- CHECK: 580/580.
- E2E financeiro direcionado: 130/130.
- E2E integral Mobile: 625/630 (99,21%).
- Retestes: 3/3, sem falhas ou instabilidade.
- E2E acumulado: 628/630 (99,68%).
- Total acumulado: 1208/1210 (99,83%).
- CAL-02.3: excecao definitiva previamente homologada.
- Nenhuma regressao conhecida restante nos cenarios avaliados.
- Rotina e Lembrete: altura adaptativa, piso de 725px.
- Snapshot do menu Mobile-390 atualizado e aprovado.
- Integridade SHA-256: quatro arquivos de producao preservados.
- PROT-TEST-01: impacto acumulado alto; E2E integral realizado,
  complementado por retestes direcionados.
- DF3: limite de cinco horas atingido, conforme operador;
  causa do consumo nao confirmada. Sem nova leitura semanal.
- Evidencia integral: test-evidence/CPD-10.5.60-05.17.1-20261227-023307274.
- Evidencia retestes: test-evidence/CPD-10.5.60-05.17.3-20261227-035814806.
- Proxima etapa: auditoria final Git e autorizacao do CPD.
- Sem commit, push, merge ou deploy.

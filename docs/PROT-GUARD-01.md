# PROT-GUARD-01 — v1.0
Estado: homologacao oficial 25/25 e checkpoint 231 confirmado; consolidacao GOV-01.6.
## PROT-MASTER-01
No inicio do ciclo operacional e diante de mudancas relevantes, consultar efetivamente os padroes vigentes e aplicar os pertinentes. Nao regredir, esquecer, enfraquecer, excluir ou pular revisoes. Regras cumulativas; conflitos e lacunas relevantes bloqueiam a operacao afetada. Alteracao exige autorizacao expressa, nova versao, historico preservado e testes.
## Registro e fontes
- PROT-PRE-01, PROT-ECO-01, PROT-FLUXO-01, PROT-PROMPT-01, PROT-HOM-01: AGENTS.md.
- PROT-MOBILE-01: AGENTS.md, MOB-02.md, MOB-03.md.
- PROT-TEST-01 e PROT-CKP-01: CHECKPOINT.md, DECISOES_TECNICAS.md e autorizacoes.
- DF3 v2.6/v2.7 e TAC: AGENTS.md, FUT-IA-01.md, DF3_METRICAS.csv.
- PROT-MASTER-01 e PROT-GUARD-01: autorizacao expressa do proprietario.
As regras integrais existentes continuam vigentes. KISS, fila unica, Mobile, reutilizacao de codigo homologado, preservacao de seguranca, evidencias e alteracoes locais. CHECK e E2E pelo operador; nao mascarar falhas, alterar snapshots sem autorizacao, inventar DF3 ou publicar. Avaliar impacto acumulado e necessidade de E2E antes de cada CPD. Homologacao somente Aprovado, Reprovado, Pendente ou Bloqueado.
## Procedimento
Consultar documentos, confirmar leitura, registrar hashes, escopo, autorizacao e proxima acao. Liberar somente a operacao abrangida pelo escopo e permissoes; sem nova aprovacao humana para decisoes tecnicas ordinarias. Cada cinco minutos ativos: solicitar checkpoint, gravar progresso, decisoes, alteracoes, testes, bloqueios, evidencias e proxima acao no CHECKPOINT.md; confirmar gravacao e renovar revisao. Checkpoint vencido, documento alterado, tarefa concorrente, permissao ausente ou conflito bloqueiam; registrar violacao. Pausar/encerrar/retomar com autorizacao, checkpoint e evidencias. Nao substituir regras sem aprovacao e migracao versionada.
## Operacao
scripts/prot-guard.ps1 Status
scripts/prot-guard.ps1 Revisar '<JSON com tarefa, escopo, confirmo:sim, detalhes, proxima, documentos opcionais separados por virgula>'
scripts/prot-guard.ps1 Liberar '<JSON com tarefa, escopo, operacao, detalhes>'
scripts/prot-guard.ps1 Checkpoint '<JSON com tarefa, progresso, decisoes, alteracoes, testes, bloqueios, evidencias, proxima>'
scripts/prot-guard.ps1 Monitorar
O chamador deve interromper a operacao se o verificador bloquear. Nao intercepta comandos externos nem prova interpretacao humana; nao controla internamente ChatGPT. Monitorar e opcional, alerta local; nao simula checkpoint nem envia mensagens sozinho. Hashes protegem regras estruturais; atualizacao autorizada requer nova referencia e testes.
## Fontes historicas
Coleta PROT-GUARD-01-CONSULTA-20261228-003120259: 22 documentos SHA256 conferidos, 588 commits distintos e 22 raizes identificadas nas referencias coletadas. Historico pesquisado; nao comprova acesso a conversas ou referencias indisponiveis. Base main e2a92606b55aeb557f07bd8b70e12657007ad82d.

## PROT-GUARD-02 v1.1 - encerramento
V1.0 homologada conforme evento 7. V1.1 aceita; homologacao oficial GOV-01 confirmada. Encerrar exige revisao vigente, documentos intactos e ultimo evento Liberar Homologar da mesma tarefa e escopo. Renovar apos checkpoint.

## GUARD-CAL-01 v1.0
GOV-01.4.2: regra cumulativa. Identificar causa exata de bloqueios inesperados; distinguir bloqueio legitimo, falso positivo e limitacao estrutural. Preservar bloqueios legitimos. Corrigir causas de bloqueios indevidos mediante autorizacao e migracao controlada. Testar casos permitidos e proibidos, preservar evidencias e registrar causa, correcao e resultado nos documentos oficiais. Nao contornar protecoes nem ampliar autorizacoes. Reincidencia exige investigar a correcao anterior.

## GUARD-GOV-01 v1.0
GOV-01.4.3: regra cumulativa. O proprietario define visao, requisitos, prioridades, escopo e autorizacoes estrategicas. ChatGPT responde pela arquitetura, decisoes tecnicas, planejamento, supervisao e correcoes. Codex atua como analista senior de implementacao e revisao. PowerShell atua como executor operacional de automacao, testes e evidencias. Decisoes tecnicas ordinarias dentro do escopo autorizado nao devem ser transferidas ao proprietario. Riscos relevantes, custos, irreversibilidade, mudanca de escopo e publicacao exigem autorizacao aplicavel. Consultar fontes oficiais, validar scripts, priorizar automacao e economia, preservar padroes homologados, registrar falhas e corrigir causas, manter checkpoints e evidencias. Nao contornar GUARD, inventar resultados ou publicar sem autorizacao. Entregar codigo executavel quando a etapa exigir execucao.

## GUARD-CKP-02 v1.0
GOV-01.4.4: DF3 descontinuado; nenhum formulario ou metrica obrigatoria. Preservar CSV e registros historicos. Checkpoint a cada cinco minutos de trabalho ativo e marcos relevantes: progresso, decisoes, alteracoes, testes, bloqueios, evidencias e proxima etapa. Registrar nos MDs pertinentes e confirmar gravacao. Registrar estado Git local, GitHub e memoria quando possivel, distinguindo confirmado, pendente e indisponivel. Checkpoint nao equivale a commit, push ou deploy; respeitar autorizacoes e preservar historico.

## GOV-01.6 — Fluxo por escopo autorizado
A consulta efetiva ocorre no inicio do ciclo e quando fontes, versoes, escopo ou riscos mudarem. Reutilizar revisao vigente e hashes intactos; renovar a revisao quando exigida pelo GUARD. Fila unica significa uma tarefa, nao uma microetapa. A autorizacao do escopo abrange decisoes tecnicas ordinarias e testes proporcionais, respeitando permissoes e CHECK/E2E pelo operador. Liberacoes tecnicas podem ser realizadas pelo responsavel tecnico sem nova aprovacao humana quando ja abrangidas pelo escopo. Checkpoint a cada cinco minutos ativos e marcos, sem interromper a producao desnecessariamente. Consultar, implementar, testar, corrigir e entregar na mesma interacao quando possivel. Nao encerrar apenas com promessa ou planejamento se houver meios de executar. Bloquear somente a operacao afetada por fonte indispensavel ausente, conflito relevante, permissao ausente ou risco; nao contornar GUARD. Acoes criticas, ampliacao de escopo, commit, push, deploy e alteracao normativa continuam exigindo autorizacao aplicavel. DF3 descontinuado; registros historicos preservados, sem novas metricas obrigatorias.

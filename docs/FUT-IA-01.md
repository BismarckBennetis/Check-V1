# FUT-IA-01 — registro observacional / DF3 v2.6

Fonte inicial e série histórica: seção 4 do [CKP-369](../CKP-369_TRANSICAO_DF3-v2.6_2026-12-15.md). [CSV incremental](DF3_METRICAS.csv). Não duplicar a narrativa histórica.

- X/Y/Z: consumo da franquia de 5h / semanal / ocupação do contexto, em %. Deltas em pontos percentuais; valores da interface arredondados.
- Campo vazio significa indisponível, nunca zero. Orçamentos, complexidade e valores aproximados são estimativas, não limites oficiais nem medidas objetivas de qualidade.
- Registrar pré/pós, capacidade e ocupação do contexto, modelo/effort confirmado, escopo, resultados, execuções, tempo, retrabalho e referência às evidências. Não inferir tokens processados/faturados da ocupação líquida.
- Novo chat, compactação, reinício de franquia ou atividade intermediária relevante quebra comparabilidade: registrar evento e nova linha de base.
- Comparar custo acumulado por problema homologado; não alegar economia causal com esta série observacional, nem tratá-la como dataset de treinamento validado.
- Padrão solicitado: SOL 6.1 Médio. Configuração efetivamente usada nesta sessão não confirmada; não registrar o padrão como fato de execução.

## TEST-13.2.4.4 — linha de base informada pelo operador

DF3 pré 80/50/08; contexto 40.200/500.000 (8,04% calculado, compatível com Z arredondado). Nova referência fornecida pelo operador; não calcular consumo deste trabalho a partir do pós 78/50 da 13.2.4.3. Pós, orçamento, tempo disponível, tempo total e retrabalho indisponíveis. Execuções Playwright pelo agente: zero. Resultado funcional/visual pendente.

## Incremento recebido na TEST-13.2.4.5

Substitui o estado pendente acima: pós da 13.2.4.4 83/51/15, contexto 73.100/500.000, consumo +3/+1 p.p., crescimento líquido 32.900 tokens e orçamento 7/1 p.p., informados pelo operador. Testes pelo operador: 2/6, duração JSON somada 45,785412 s. Recuperação visual informada 6,78%; retrabalho CSS necessário. A duração é de testes, não tempo total da intervenção. Registro atualizado sem duplicação no CSV.

Pré da 13.2.4.5: 83/51/15 e 73.100/500.000 (14,62% calculado; Z informado arredondado). Modelo/effort indicado pelo operador: SOL 6.1 Médio. Pós indisponível; agente não executou Playwright. Diagnóstico encerrado sem CSS novo por falta de confirmação de solução segura.

## DF3 v2.7 — TEST-13.2.4.6

- Novos campos no CSV: input_estimado_tokens, output_visivel_estimado_tokens, proporcao_output_input, logs_bytes, metodo_estimativa, contexto_crescimento_liquido_tokens, problemas_resolvidos e retrabalho. Consumo 5h/semanal continua nos campos delta_x_pp/delta_y_pp. Preservados campos e registros anteriores; vazio significa indisponível.
- INPUT e OUTPUT são estimativas, com método e fonte declarados; OUTPUT visível inclui comandos, não raciocínio oculto. Proporção é OUTPUT/INPUT, não eficiência medida. Bytes de logs não são tokens e não integram automaticamente OUTPUT.
- Atualização 13.2.4.5 recebida do operador: pré 83/51/15, pós 85/51/18; contexto 73100→91200/500000; consumo +2/0 p.p.; orçamento +5/+1 p.p.; crescimento líquido calculado 18100 tokens.
- INPUT estimado 800, OUTPUT visível estimado 2400 incluindo comandos, proporção 3:1. Estimativas fornecidas pelo operador, método de contagem/tokenizer não informado; logs separados indisponíveis.
- Resultado da 13.2.4.5: diagnóstico parcial, nenhuma correção CSS, quatro documentos atualizados, retrabalho pendente. Nenhum problema visual homologado como resolvido nesta etapa; zero não significa ausência de trabalho diagnóstico.
- Instrumento da 13.2.4.6: [diagnostico-rotina.cjs](../tests/e2e/diagnostico-rotina.cjs), execução exclusiva pelo operador. Sem execução do navegador pelo agente. Pré/pós e estimativas próprios da 13.2.4.6 indisponíveis; não reutilizar automaticamente o pós anterior.
- Metodologia: Chromium nas duas resoluções mobile; cópia HEAD 3af1e93 via git archive em diretório temporário exclusivo, sem checkout/reset/stash. Fixtures atuais aplicadas igualmente ao HEAD e ao layout atual. Ampliação textual extraída literalmente do helper atual; falhas de fontes interrompem a coleta fora do runner e são registradas como inconclusivas.
- Saída exclusiva em test-evidence/: geometria-comparativa.json, incluindo coletas parciais, deltas e bytes dos logs de servidor. Temporário é preservado e seu caminho registrado; não há limpeza automática de evidências. Requer Node, dependências/browsers já instalados, Git, tar e porta 4173 livre; não instala dependências.
- Limitações: diagnóstico não executa os seis testes de homologação, não mede pixels nem prova ausência de recorte. Simulação de fonte não equivale a zoom nativo; decoração/pseudoelementos não são ampliados como texto. Pseudoelementos não têm DOMRect próprio; suas fontes/line-height e caixa do span são registradas. CSSOM lista regras aplicáveis em ordem de fonte, não calcula vencedor/especificidade; folhas externas inacessíveis são indicadas. Fontes externas e estado preenchido podem afetar geometria. Não generalizar para outros navegadores ou desktop.

## Incremento recebido na TEST-13.2.4.7

13.2.4.6: pré 85/51/18, pós 87/52/22, contexto 91200→109100/500000, consumo +2/+1 p.p., orçamento 4/1 p.p. e crescimento líquido 17900. INPUT 700 e OUTPUT visível 2800 incluindo comandos são estimativas do operador (4:1), sem tokenizer informado. Diagnóstico concluído em 12 amostras sem erros pelo operador, nenhuma correção CSS nessa etapa; defeito visual ainda não homologado como resolvido. Bytes de logs são mensuráveis separadamente na evidência, não convertidos em tokens. Coleta anterior não deve ser repetida pelo agente. Registro único incluído no CSV; revalidação da correção 13.2.4.7 pendente.

## Incremento recebido na TEST-13.2.4.8

SOL 6.1 Médio confirmado pelo operador para 13.2.4.6; CSV corrigido sem duplicar a linha. 13.2.4.7: pré 87/52/22, pós 89/52/25; contexto 109100→126000/500000, crescimento líquido 16900, consumo +2/0 p.p., orçamento 5/1 p.p. INPUT/OUTPUT estimados pelo operador 850/2600, razão calculada 3,0588 (aproximadamente 3,06), sem tokenizer informado. Diagnóstico externo 12 amostras sem erros, recuperação geométrica parcial e retrabalho necessário; não contabilizar correção completa homologada. Logs separados permanecem indisponíveis nesta linha. Métricas próprias da 13.2.4.8 não fornecidas.

## Incremento recebido na TEST-13.2.4.9

13.2.4.8: pré 89/52/25, pós 91/52/28, contexto 126000→140100/500000, crescimento líquido 14100, consumo +2/0 p.p., orçamento 4/1. INPUT/OUTPUT estimados pelo operador 900/2200, proporção calculada 2,4444 (aproximadamente 2,44), tokenizer não informado. Correção estrutural parcial aprovada; refinamento visual pendente. Registro único no CSV, sem inferir homologação integral ou métricas próprias da 13.2.4.9.

## Incremento recebido na TEST-13.2.4.10

13.2.4.9: pré 91/52/28, pós 93/52/30, contexto 140100→150400/500000, crescimento líquido 10300, consumo +2/0 p.p., orçamento 3/1. INPUT/OUTPUT estimados pelo operador 650/1900, razão calculada 2,9231 (aproximadamente 2,92), sem tokenizer informado. Geometria normal em 360px recuperada, crescimento estrutural preservado e déficit textual residual aproximadamente 0,77px em 390px. Registro único no CSV; sem inferir homologação visual integral. Logs separados e métricas próprias da 13.2.4.10 indisponíveis.

## Incremento recebido na TEST-13.2.5.1

- 13.2.4.10: pré 93/52/30, pós 94/53/31, contexto 150400→155200 (crescimento líquido 4800 calculado); INPUT/OUTPUT estimados 650/1250, razão 1,9231 (aproximadamente 1,92); consumo 1/1 p.p., orçamento 2/1. Validação inicial 4/6 e 24 pixels residuais somados. Dados fornecidos pelo operador; estimativas não são medições de tokenizer.
- 13.2.4.11: três snapshots da Rotina autorizados e atualizados pelo operador; oito execuções manuais e revalidação independente 6/6; tempo total informado 36,9 segundos; nenhum prompt adicional ao Codex, homologação localizada concluída. DF3, contexto, tokens e logs não fornecidos: não preencher com zero nem reutilizar métricas de outra etapa.
- 13.2.5: quatro execuções manuais Lembrete, 0/4, 15925 pixels divergentes, sem atualização de snapshots. Sem métricas DF3/tokens/contexto fornecidas. Registros únicos no CSV, esquema de 27 campos preservado.
- Métricas próprias da 13.2.5.1 indisponíveis. Instrumento existente aceita argumento lembrete; saída continua geometria-comparativa.json no diretório exclusivo. Nenhuma coleta pelo agente. Pendências abertas do diagnóstico não contam como problemas resolvidos.

## Incremento recebido na TEST-13.2.5.2

13.2.5.1: pré 94/53/31, pós 96/53/34; contexto 155200→168200/500000; consumo observado 2/0 p.p., orçamento 3/1, crescimento líquido 13000. INPUT/OUTPUT estimados pelo operador 950/1700, razão calculada 1,7895 (aproximadamente 1,79), sem tokenizer informado. Diagnóstico externo 12/12 sem erros, causas geométricas identificadas e nenhuma alteração CSS na intervenção anterior; não contabilizar recuperação visual homologada. Registro único no CSV, esquema de 27 campos mantido. Métricas próprias da 13.2.5.2 indisponíveis.

## Incremento TEST-13.2.6 e renovação de franquia

- 13.2.5.2: pré 96/53/34, pós 99/53/37, consumo 3/0 p.p., orçamento 3/1; contexto 168200→183200 (crescimento líquido 15000). INPUT/OUTPUT estimados pelo operador 1050/2100, proporção 2,00; complexidade informada 6/10. Recuperação geométrica e 200% aprovados; validação intermediária 4/6 em 33s, dois resíduos de 509 pixels cada em 360px. Estimativas não são contagens de tokenizer.
- 13.2.5.3: homologação localizada Lembrete 6/6 em 32,8s após dois snapshots completos 360px individualmente autorizados e atualizados pelo operador a partir das capturas inspecionadas; nenhum novo prompt ao Codex. Consumo/tokens/contexto dessa etapa indisponíveis, não zero.
- Evento independente de renovação: 2026-12-15 04:42 local UTC-04 (08:42 UTC). DF3 anterior 99/53/37; após 0/53, contexto a confirmar. Último contexto 183200/500000 não é leitura posterior. Não calcular delta de consumo 99→0 nem apresentar economia; reiniciar linha de base após confirmação. SOL 6.1 Médio operacional informado pelo operador.
- Comparação observacional fornecida: Rotina sete intervenções analisadas/14 p.p.; Lembrete duas/5 p.p.; diferença relativa (14-5)/14 = 64,29%. Escopos e retrabalho diferem; não atribuir causalidade exclusiva à metodologia nem projetar economia geral dessa amostra.
- Aprendizados: antecipar diagnóstico instrumental quando necessário; conferir todas as asserções visuais e atualizar individualmente apenas snapshots inspecionados/autorizados, com revalidação independente. Métricas próprias da preparação 13.2.6 não fornecidas.

## Incremento recebido na TEST-13.2.7

- 13.2.6: pré 0/53, Z/contexto imediatamente após reset não medidos; pós 3/54/39 e 196100/500000. Consumo observado 3/1 p.p., orçamento 4/1, INPUT/OUTPUT estimados pelo operador 1100/2000, proporção calculada 1,8182 (aproximadamente 1,82), complexidade estimada 5/10. Crescimento 12900 desde última leitura 183200, que antecede a renovação; não registrar esse valor como contexto pré imediatamente medido. Primeira execução inconclusiva: filtro incorreto, No tests found. Quatro testes oficiais novos preparados nessa etapa.
- 13.2.6.1: correção manual do filtro sem novo prompt, confirmação prévia com --list; seis testes aprovados, código zero, 67,98s. 1458 alvos conformes, 40 auditorias adicionais, 300 títulos/rótulos sem interseções sinalizadas e 68 ocorrências de rolagem sem reprovação, conforme operador. São contagens de medições/ocorrências, não testes adicionais. Métricas de consumo/contexto próprias não fornecidas.
- Aprendizado: validar filtros novos com --list antes de executar, preservando listagem e JSON inclusive de tentativas inconclusivas. Não interpretar ausência de testes como aprovação. Scripts da regressão consolidada incorporam esse bloqueio.
- Simulação CSS não equivale a zoom nativo; auditoria adicional de interseções é limitada a 150/175%. Refinamento interno dos títulos dos períodos da Rotina fica para futuro salvo perda funcional. Métricas próprias da 13.2.7 indisponíveis; esquema CSV mantido em 27 campos.

## Incremento TEST-13.2.8 — regressão e balanço observacional

- 13.2.7: pré 3/54/39, pós 6/54/42, contexto 196100→212000/500000, crescimento líquido 15900, consumo 3/0 p.p., orçamento 3/1. INPUT/OUTPUT estimados pelo operador 950/2300, razão calculada 2,4211 (aproximadamente 2,42), complexidade estimada 4/10. Script reutilizável criado, seis lotes/224 previstos e inventário integral confirmado nos JSON locais.
- Execução manual sem prompt adicional conforme operador: 224/224, seis lotes sem falhas, instabilidades, exclusões ou duplicidade, verificados nos relatórios. Duração bruta JSON 767,962052s (767,96s); soma de tempos individuais já arredondados resulta 767,97s, ressalva de arredondamento sem divergência material. Seis ampliações anteriores reaproveitadas: cobertura 230/230, não base global aprovada.
- Base E2E listada 436 confirmada; 358 unitários na última base conhecida, não reexecutados. Base geral 794 sujeita à regressão geral; duas falhas históricas de heap permanecem abertas. Sem atribuir 794/794 aprovados.
- Balanço acumulado fornecido pelo operador: orçamento 47 p.p., consumo observado 25 p.p., diferença 22 p.p.; (47-25)/47 = 46,81% abaixo do orçamento. Não é economia comprovada de tokens nem comparação causal; não somar a renovação como consumo negativo.
- Aprendizados operacionais: automação reutilizável, filtros novos sempre validados com --list, PowerShell RemoteSigned limitado a Process quando necessário, preparação pelo Codex separada da execução pelo operador, evidências em diretórios exclusivos preservadas. Política não alterada pelo agente.
- Pré da 13.2.8 informado 6/54/42, contexto 212000/500000 e modelo operacional SOL 6.1 Médio. Pós e estimativas próprias desta auditoria indisponíveis. Registros históricos preservados, CSV permanece com 27 campos.

## Incremento recebido na TEST-13.2.9

- 13.2.8: pré 6/54/42, pós 9/55/47, contexto 212000→232700/500000, crescimento líquido 20700. Consumo observado 3/1 p.p., orçamento 3/1, INPUT/OUTPUT estimados pelo operador 1500/2500, proporção calculada 1,6667 (aproximadamente 1,67), complexidade estimada 4/10. Retrabalho identificado zero conforme operador; parecer APTO, 15 arquivos auditados e cinco snapshots autorizados/decodificados sem erro. Estimativas não equivalem a contagem de tokenizer.
- Calibragem acumulada atualizada, não somada como nova intervenção: orçamento 50 p.p., consumo observado 28 p.p., diferença 22 p.p.; (50-28)/50 = 44% abaixo do orçamento. Não interpretar como economia causal de tokens; manter separada a renovação de franquia.
- Pré da 13.2.9: 9/55/47 e 232700/500000, modelo operacional SOL 6.1 Médio informado. Commit expressamente autorizado apenas para 15 arquivos e sem push, ainda não declarado realizado neste registro. Pós e novo HEAD serão registrados na próxima atualização documental, evitando edição posterior ao commit nesta intervenção.

## Incremento TEST-13.3.1

13.2.9: DF3 9/55/47→13/55/48, observado 4/0 p.p., orçamento 2/1; contexto 232700→241700, crescimento líquido 9000. INPUT/OUTPUT estimados 1250/2400, proporção 1,92, SOL 6.1 Médio conforme operador. Uma repetição de git add após bloqueio; commit f40f978, 15 arquivos +1052/-12, árvore limpa e sem push confirmados na intervenção anterior. Não converter crescimento líquido em tokens processados.

Novo padrão SOL 6.1 Baixo; Médio somente por exceção sinalizada no início do prompt. TAC preventivo restabelecido: sinalizar análise extensa e custo estimado antes de ampliar escopo; limites históricos detalhados não fornecidos, não presumir valores. Pré atual 13/55/48, pós indisponível; configuração efetiva desta execução não verificável a partir do padrão solicitado.

## Incremento TEST-13.3.2

13.3.1: 13/55/48→15/56/51; orçamento e observado 2/1 p.p.; contexto 241700→253300, crescimento líquido 11600. INPUT/OUTPUT estimados pelo operador 550/1650, razão 3,00; SOL 6.1 Baixo confirmado pelo operador. Complexidade informada 5/10 e qualidade técnica 9/10 são avaliações subjetivas, não métricas objetivas. Reproduções manuais sem prompts adicionais: 2/2 e 10/10 no teste curto, não homologação do cenário integrado histórico. Pré atual 15/56/51; pós indisponível. Padrão Baixo/TAC preservados.
## Incremento TEST-13.3.4

13.3.2: 15/56/51→18/56/53, orçamento 2/1 p.p., observado 3/0; contexto 253300→265300, crescimento líquido 12000. INPUT/OUTPUT estimados pelo operador 530/2500, razão calculada 4,71698 (aproximadamente 4,72). Complexidade inicial 3/10 reavaliada 5/10 e qualidade 9,4/10 são avaliações subjetivas. Busca histórica em 60 JSONs. Resultado manual 13.3.3: 1/2 em 1246,435865s; sem consumo/token informado para essa execução. Pré 13.3.4 18/56/53; demais métricas próprias indisponíveis. Não inferir economia ou causa técnica das avaliações.

## Incremento TEST-13.3.5
13.3.4: 18/56/53→21/57/55, orcamento e observado3/1 p.p.; contexto265300→275600, crescimento liquido10300. INPUT/OUTPUT estimados600/2200, razao3,6667 (aproximadamente3,67), tokenizer nao informado. Complexidade6/10 e qualidade9,5/10 informadas sao subjetivas. Diagnostico pos-virada concluido, causa raiz nao comprovada. Pre atual21/57/55; pos indisponivel. Instrumento preparado, nao executado pelo agente.


## Incremento TEST-13.3.6
13.3.5:21/57/55→23/57/57, orcamento3/1 p.p., observado2/0; contexto275600→282700, crescimento liquido7100. INPUT/OUTPUT estimados450/2200, razao4,8889 (aproximadamente4,89), tokenizer nao informado; complexidade6/10 e qualidade9,5/10 subjetivas. Execucao manual13.3.5.1:controle aprovado/sondas reprovado,38 coletas extras114 leituras e22,3498264s de custo medido. Custo das sondas nao e consumo de tokens. Pre atual23/57/57; pos indisponivel. Causa raiz nao comprovada.


## Incremento TEST-13.3.7
13.3.6:23/57/57→27/57/58, orcamento3/1 e observado4/0 p.p.; contexto282700→290200, crescimento liquido7500. INPUT/OUTPUT estimados500/2300, razao4,60, tokenizer nao informado. Complexidade6/10 e qualidade9,6/10 subjetivas. Pre atual27/57/58; pos indisponivel. Oito verificacoes matematicas offline nao adicionam testes oficiais nem comprovam validade estatistica.


## Incremento TEST-13.3.8
13.3.7:27/57/58→29/58/59, orcamento e observado2/1 p.p.; contexto290200→295200, crescimento liquido5000. INPUT/OUTPUT estimados350/1650, razao4,7143 (aproximadamente4,71), tokenizer nao informado. Complexidade3/10 e qualidade9,7/10 subjetivas. Validacao matematica offline8/8, nao validade estatistica. Pre atual29/58/59; pos indisponivel. Instrumento sintetico preparado sem coleta pelo agente.


## Incremento TEST-13.3.9
13.3.8:29/58/59→31/58/60, orcamento2/1 observado2/0 p.p.; contexto295200→301600, crescimento liquido6400. INPUT/OUTPUT estimados350/1450, razao4,1429 (aproximadamente4,14), tokenizer nao informado. Complexidade5/10 qualidade9,7/10 subjetivas. Controles sinteticos3/3 conforme operador, sem validade estatistica comprovada. Pre atual31/58/60; pos indisponivel.


## Incremento TEST-13.3.10
13.3.9:31/58/60→33/58/62, orcamento3/1 observado2/0 p.p.; contexto301600→307700, crescimento liquido6100. INPUT/OUTPUT estimados450/1700, razao3,7778 (aproximadamente3,78), tokenizer nao informado. Complexidade6/10 e qualidade preliminar9,7/10 subjetivas; equivalencia de preparacao nao assegurada, conforme auditoria atual. Resultado13.3.9.1:60 leituras30 navegacoes semCRUD/excecoes, diferencial31912 bytes, sem prova causal. Pre atual33/58/62; pos indisponivel.


## Incremento TEST-13.3.11
13.3.10:33/58/62→36/59/63, orcamento2/1 observado3/1 p.p.; contexto307700→317200, crescimento liquido9500. INPUT/OUTPUT estimados450/2100, razao4,6667 (aproximadamente4,67), tokenizer nao informado. Complexidade4/10 qualidade9,4/10 subjetivas. Revisao retrospectiva13.3.9:original preliminar9,7/10 preservada, revisada7,5/10 por omissao do reload e verificacao da carga efetiva, nao comparabilidade demonstrada. Avaliacoes nao sao medidas objetivas. Pre atual36/59/63; pos indisponivel.


## Incremento TEST-13.3.12
13.3.11:36/59/63→39/59/65, orcamento2/1 observado3/0 p.p.; contexto317200→324400, crescimento liquido7200. INPUT/OUTPUT estimados450/2000, razao4,4444 (aproximadamente4,44), tokenizer nao informado. Complexidade estimada4/10 e qualidade preliminar9,3/10 preservadas como subjetivas. Execucao13.3.11.1:equivalencia logica/renderizacao confirmada pelo operador, recursos incompletos; qualidade experimental8,8/10 subjetiva distinta da avaliacao preliminar. Pre atual39/59/65; pos indisponivel.


## Incremento TEST-13.3.13
13.3.12:39/59/65→41/60/66, orcamento3/1 observado2/1 p.p.; contexto324400→329900, crescimento liquido5500. INPUT/OUTPUT estimados550/1650, razao3,00, tokenizer nao informado. Complexidade6/10 e qualidade preliminar9,6/10 subjetivas. Qualidade experimental13.3.12.1 informada9,7/10 tambem subjetiva; nao equivale a comprovacao estatistica/causal. Pre atual41/60/66; pos indisponivel. Snapshots preparados, nao coletados.


## Incremento TEST-13.3.14
13.3.13:41/60/66→44/60/67, orcamento3/1 observado3/0 p.p.; contexto329900→336200, crescimento liquido6300. INPUT/OUTPUT estimados500/1900, razao3,80, tokenizer nao informado; complexidade6/10 qualidade preliminar9,6/10 subjetivas. Evidencias13.3.13.1/2 fornecidas pelo operador apontam caminhos instrumentais, nao comprovam vazamento da aplicacao ou equivalencia integral dos dominadores simplificados. Pre atual44/60/67; pos indisponivel.


## Incremento TEST-13.3.16
13.3.14:44/60/67→46/61/69, orcamento3/1 observado2/1 p.p.; contexto336200→343600, crescimento liquido7400. INPUT/OUTPUT estimados650/1950, razao3,00, tokenizer nao informado; complexidade6/10 qualidade preliminar9,6/10 subjetivas. Reducoes experimentais de heap85,77%/66,48%, por medias76,92%, nao sao economia de tokens. Pre atual46/61/69; excecao Medio sinalizada pelo operador, pos indisponivel. Ha revalidacao pendente, nao aprovacao antecipada.


## Incremento TEST-13.3.17
13.3.16:46/61/69→50/61/71, orçamento4/1 e observado4/0 p.p.; contexto343600→355400 (11800 líquidos). INPUT/OUTPUT estimados650/3300, razão5,08; complexidade7/10; qualidade preliminar9,5/10 revisada a6,5/10 porque a alteração não resolveu o integrado. Uma edição repetida; Médio solicitado, configuração efetiva não confirmada. Avaliações subjetivas. Pré atual50/61/71; pós indisponível.


## Incremento TEST-13.3.17.1
13.3.17: modelo6.2 Medio solicitado, configuracao efetiva nao confirmada; DF3 50/61/71→63/63/74, orcamento6/2 e observado13/2 p.p.; contexto355400→371100, crescimento15700. Complexidade8/10, eficiencia orcamentaria4,6/10 e qualidade preliminar7,3/10 informadas pelo operador, avaliacoes subjetivas. Causa residual nao isolada. Retorno operacional SOL6.1 Baixo; pre atual63/63/74, pos indisponivel.

## TEST-13.3.19

Revisão de critério autorizada; controles offline e reclassificação histórica são validações do método, não novas aprovações oficiais. DF3 pré/pós, esforço efetivo e orçamento não informados: campos vazios, sem reaproveitar a leitura de outra etapa.


## AND-01.2 - Continuidade

Implementacao Android autorizada, 368/368 Node (10 novos), sincronizacao concluida. Homologacao pelo proprietario pendente; nao inferir aprovacao do APK a partir de Node. DF3 pre/pos, capacidade/contexto, modelo/effort confirmados, consumo em p.p. e estimativas INPUT/OUTPUT indisponiveis; logs em bytes, sem conversao para tokens. Um refinamento preventivo para saida pendente; nenhuma regressao identificada. Fonte unica de resultados: [resumo final](../test-evidence/and-01-2-final-5ea128ae-1fd9-4310-9e95-625ac3c0d07a/resumo-final.json). [Roteiro](ANDROID-VOLTAR.md).


## MOB-02 - Continuidade - 17/12/2026

- Proxima acao exclusiva do operador: executar check e testes mobile direcionados, depois homologar superficies reais e AND-01.2 conforme [roteiro MOB-02](MOB-02.md). Nao sincronizar/compilar nem avancar etapas nesta entrega. DF3 nova linha de base e dados indisponiveis registrados no roteiro; nao inferir aprovacao.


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


## CKP-369 / MOB-04.1 - Financeiro - 17/12/2026

- Identidade dos quatro botoes autorizados padronizada em mobile.css com valores compartilhados do Menu, sem duplicar gradiente/sombras. Cascata localizada, forma circular e disabled preservados. Decisoes/DF3 em [registro MOB-04.1](DECISOES_TECNICAS.md#ckp-369--mob-041---identidade-visual-financeiro---17122026).
- Exclusivamente CSS/documentacao; sem testes/check, sincronizacao, compilacao, commit/push/CPD. MOB-03 e evidencias preservadas; homologacao visual pendente.


## CKP-369 / MOB-04.2 - Estudo - 17/12/2026

- Ampliado o bloco CSS compartilhado MOB-04.1 para Planejamento, Adicionar e Ver Detalhes do Estudo; tokens e valores unicos mantidos, conflitos de sombra hover/active tratados sem alterar geometria. [Decisoes e DF3](DECISOES_TECNICAS.md#ckp-369--mob-042---identidade-estudo---17122026).
- Somente CSS/documentacao; sem execucoes ou publicacao. Preservar MOB-04.1, MOB-03 e evidencias; aguardar homologacao visual em lote pelo proprietario.


## CKP-369 / MOB-04.3 - Rotina - 17/12/2026

- Mesmo bloco CSS compartilhado ampliado para Manha/Tarde/Noite, Adicionar e Ver Detalhes; tokens unicos, icones esmeralda e outline da selecao preservados, sem alterar geometria. [Decisoes e DF3](DECISOES_TECNICAS.md#ckp-369--mob-043---identidade-rotina---17122026).
- Somente CSS/documentacao; sem execucoes/publicacao. Preservar MOB-04.1/MOB-04.2, MOB-03 e evidencias. Aguardar homologacao visual em lote pelo proprietario.


## CKP-369 / MOB-04.5 - Mes Meus Planos - 17/12/2026

- Ajustadas regras existentes, inclusive FIN-19.3: ambos seletores mensais exclusivos do cabecalho Financeiro Meus Planos com display:none em mobile, sem alterar logica ou demais componentes. [Decisoes e DF3](DECISOES_TECNICAS.md#ckp-369--mob-045---ocultar-mes-financeiro-meus-planos---17122026).
- Somente CSS/documentacao; sem execucoes/publicacao. Evidencias preservadas; aguardar homologacao visual em lote.


## CKP-369 / MOB-04.5.1 - Remocao definitiva - 17/12/2026

- Excluidos criacao/eventos/atualizacoes e CSS exclusivos do seletor mensal Financeiro Meus Planos; nao existe mais controle oculto. Preservados seletor principal, competencia/filtros/sincronizacao e helpers genericos. Testes adaptados, sem execucao. [Exclusoes, dependencias e DF3](DECISOES_TECNICAS.md#ckp-369--mob-0451---remocao-definitiva-do-seletor-meus-planos---17122026).
- Sem testes/check, compilacao, sincronizacao ou CPD; check JS adiado pela restricao explicita, obrigatorio ao operador antes de homologar. Evidencias preservadas; aguardar proprietario.


## CKP-369 / MOB-04.5.1-T - Teste Estudo - 18/12/2026

- Comparacao com versao anterior identificou duas chamadas consultar fora de escopo; restaurados month.value e dispatch(change) do seletor Estudo, mantendo integralmente as assercoes. Producao e remocao do seletor Financeiro intactas. [Causa e DF3](DECISOES_TECNICAS.md#ckp-369--mob-0451-t---referencia-do-teste-estudo---18122026).
- Sem testes/check, compilacao, sincronizacao ou CPD; evidencias preservadas. Aguardar execucao pelo operador.


## CKP-369 / MOB-04.6 - Despesa inativo - 18/12/2026

- Novo −Despesa ao lado de +Novo, disabled e sem acao, somente na montagem mobile; geometria compartilhada com +Novo, tokens vermelhos reutilizaveis, grupo com encaixe responsivo sem reduzir titulo/fontes. [Decisoes e DF3](DECISOES_TECNICAS.md#ckp-369--mob-046---botao-despesa-inativo---18122026).
- Sem testes/check, compilacao, sincronizacao, commit/push/CPD. Check JS adiado por restricao; evidencias preservadas, aguardar operador e homologacao visual.


## CKP-369 / MOB-04.7.1 - Acao Despesa - 18/12/2026

- No mobile, +Novo disabled sem handler residual; −Despesa habilitado com chamada original sem parametros e mesmo formulario. CSS mantem aparencias; teste direcionado preparado. [Decisoes e DF3](DECISOES_TECNICAS.md#ckp-369--mob-0471---transferencia-funcional-para-despesa---18122026).
- Sem testes/check, compilacao, sincronizacao, commit/push/CPD. Check JS pendente do operador; evidencias preservadas, homologacao Android pendente.


## CKP-369 / MOB-04.7.1-V - Visual Despesa - 18/12/2026

- Corrigida especificidade da regra vermelha existente e ampliados estados normal/hover/active/focus; foco recolorido via token vermelho sem remover indicador ou mudar geometria. [Causa e DF3](DECISOES_TECNICAS.md#ckp-369--mob-0471-v---identidade-despesa-habilitado---18122026).
- Somente CSS/documentacao; sem testes/check, compilacao ou CPD. JS e demais componentes intactos nesta atividade; aguardar homologacao visual.


## CKP-369 / MOB-04.7.2 - Receita - 18/12/2026

- +Receita habilitado abre o dialogo existente; lapis/SVG/handler/referencia nao sao criados no mobile. CSS verde protegido em estados interativos; regras compartilhadas com duvida preservadas para __duvida. −Despesa independente. [Decisoes, dependencias e DF3](DECISOES_TECNICAS.md#ckp-369--mob-0472---receita-substitui-lapis-mobile---18122026).
- Teste direcionado adaptado sem execucao. Sem testes/check, compilacao, sincronizacao, commit/push/CPD; evidencias preservadas, aguardar operador.


## CKP-369 / MOB-04.7.2-D - Duvidas mobile - 18/12/2026

- Campos2/3/4 nao criam botoes ? no mobile; ramo nao mobile preservado. Excluido CSS exclusivo __duvida, inclusive acabamento MOB-04.7.2, mantendo linhaValor/valor/campo e regras compartilhadas. Sem dependencia direta em testes. [Decisoes e DF3](DECISOES_TECNICAS.md#ckp-369--mob-0472-d---remover-duvidas-mobile---18122026).
- Sem testes/check, compilacao, sincronizacao ou CPD. Evidencias preservadas; aguardar operador.


## CKP-369 / MOB-04.6-T - Escopo matchMedia - 18/12/2026

- Corrigida somente declaracao cabecalhoFinanceiroMobile para typeof escopo.matchMedia e viewport original. Sem mock global, CSS ou testes alterados. [Causa e DF3](DECISOES_TECNICAS.md#ckp-369--mob-046-t---escopo-matchmedia---18122026).
- Sem testes/check, compilacao ou CPD; alteracoes locais e evidencias preservadas. Execucao/homologacao pendentes do operador.


## CKP-369 / MOB-04-E2E-T - Dois pontos E2E - 18/12/2026

- abrirModal financeiro usa −Despesa por label exato dentro de painel; grafico usa virada automatica para janeiro2027 via clock fixo e CheckClock.atualizar, confirmada pela lista UI. Assercao historica, valores, rolagens, registros e snapshots preservados. [Detalhes e DF3](DECISOES_TECNICAS.md#ckp-369--mob-04-e2e-t---acionador-despesa-e-virada-automatica---18122026).
- Somente testes/documentacao; producao intacta. Sem testes/check ou compilacao; evidencias preservadas, aguardar operador.


## CKP-369 / MOB-04.9.1 e MOB-04.9.2 - Pendencias CPD-05 - 18/12/2026

- Quatro botoes circulares abrem o mesmo formulario sobre Inicio via host temporario que preserva ancestralidade CSS, datas/foco/posicoes; fechamento restaura dialogo/formulario. Carrossel ignora geometria oculta, conserva indice valido e reconstitui efeito ao retornar; navegacao direta invalida retorno pendente. [Decisoes, testes e DF3](DECISOES_TECNICAS.md#ckp-369--mob-0491---cadastro-sobre-a-tela-inicial---18122026).
- Testes preparados, nao executados; sem check, sincronizacao, compilacao ou conclusao CPD. Check JS pendente do operador. Evidencias e snapshots pendentes anteriores preservados; zero novas homologacoes.


## CKP-369 / CAL-01.1 - Calendario flutuante - 18/12/2026

- Botao (+) visual unico apos selecao explicita,80% da largura da celula,3px acima, tokens verdes existentes e area de toque44px; sem acao de cadastro. Estado dataSelecionada reutilizado, remocao por perda de selecao/mes/ano e reposicionamento por geometria. [Funcoes, seletores, testes, comandos e DF3](DECISOES_TECNICAS.md#ckp-369--cal-011---botao-flutuante-do-calendario---18122026).
- Branch feat/android-apk, base bde24c7 conferidas; alteracoes locais nao verificadas. Sem testes/check, sincronizacao, compilacao ou commit/push. Homologacao Android pendente do operador.


## CKP-369 / CAL-01.2 - Refinamento flutuante - 18/12/2026

- Botao somente em data explicitamente selecionada sem registros reais, inclusive concluidos; dados centrais reutilizados. Vao8px,80%/centro preservados; circulo protegido contra minimos genericos, pseudoarea44px sem pintura. [Decisoes, testes e DF3](DECISOES_TECNICAS.md#ckp-369--cal-012---data-vazia-vao8px-e-circulo---18122026).
- Sem testes/check, sincronizacao, compilacao ou commit/push; CAL-01.1 local e evidencias preservadas. Aguardar operador e homologacao Android.


## CKP-369 / CAL-01.3 - Indicadores simultaneos - 18/12/2026

- Separadas condicoes de abertas vencidas/nao vencidas com classificacao temporal existente. Pseudoelementos5px vermelho/esquerda e verde/direita, gap4px; unico ponto centralizado; concluido/historico preservados sem novas regras de prazo. (+) continua ausente para qualquer registro salvo. [Decisoes, testes e DF3](DECISOES_TECNICAS.md#ckp-369--cal-013---indicadores-simultaneos---18122026).
- Check406/406 da base informado pelo operador; novo escopo nao executado. Sem testes/check, sincronizacao, compilacao ou commit/push; evidencias preservadas e homologacao pendente.


## CKP-369 / CAL-01.4 - Acao no painel da data - 18/12/2026

- (+)32px no fluxo do painel, antes da data/mensagem, substitui +Criar Plano mobile pelo mesmo handler/seletor de cinco modulos/data. Condicao de data vazia real mantida. Excluidos offsets/diametro proporcional/ResizeObserver/overflow/empilhamento exclusivos antigos; CAL-01.3 preservada. [Decisoes, testes e DF3](DECISOES_TECNICAS.md#ckp-369--cal-014---acao-circular-no-painel-da-data---18122026).
- Check408/408 anterior informado; novo escopo nao executado. Sem testes/check, sincronizacao, compilacao, snapshots ou commit/push. Evidencias preservadas, homologacao pendente.


## CKP-369 / CAL-01.5 - Botao universal - 18/12/2026

- Por decisao do proprietario, removida somente condicao !registros.length do circular mobile em mostrarSelecao. Datas ocupadas/concluidas tambem permitem criar plano; erro de leitura continua protegido. CAL-01.2 substituida apenas nesse requisito; CSS/CAL-01.3/fluxo CAL-01.4 intactos. [Decisoes, testes e DF3](DECISOES_TECNICAS.md#ckp-369--cal-015---exibicao-universal-da-acao-circular---18122026).
- Testes adaptados sem execucao; sem check, sincronizacao, compilacao, snapshots ou commit/push. Evidencias e base local preservadas; aguardar operador.


## CKP-369 / CAL-01.5.1 - Navegacao anual - 18/12/2026

- Falha407/408 informada: selecao era zerada mas painel antigo nao era limpo na troca de ano. Acrescentada uma chamada limparElemento(avisoCalendario) ao invalidar selecao anual. Teste/assercao mantidos. [Causa e DF3](DECISOES_TECNICAS.md#ckp-369--cal-0151---limpeza-na-navegacao-anual---18122026).
- Sem testes/check, sincronizacao, compilacao, snapshots ou commit/push. CSS e fluxos intactos; evidencias preservadas, aguardar operador.


## CKP-369 / CAL-01.5.2 - Resumo anual preservado - 18/12/2026

- Regressao407/408 informada: limpeza integral CAL-01.5.1 removia resumo preservado pelo contrato anual. Substituida somente por remocao do circular quando presente. Ambos os testes/assercões originais intactos; nova selecao continua renderizando normalmente. [Causa e DF3](DECISOES_TECNICAS.md#ckp-369--cal-0152---compatibilidade-do-resumo-anual---18122026).
- Sem testes/check, sincronizacao, compilacao, snapshots ou commit/push. Evidencias preservadas; aguardar operador.

## CAL-02.1 - Menu radial do Calendario - 18/12/2026

- Preparado menu radial localizado com a base autorizada, sem segundo fluxo de cadastro: SVGs originais, paleta existente, raio adaptativo, teclado/foco/Voltar e reduced-motion. Testes direcionados preparados, nao executados; aguardar operador e Android real.
- [Registro tecnico unico, comandos e DF3](DECISOES_TECNICAS.md#cal-021---menu-radial-do-calendario---18122026). PRE48/37 informado; POS/cota/capacidade/modelo efetivo nao confirmados. INPUT~30000/OUTPUT~16000, razao~0,53, estimativas manuais sem tokenizer/faturamento. Sem novas homologacoes, alteracoes externas ao escopo ou perda de evidencias.

## CAL-02.2 - Refinamento visual radial - 18/12/2026

- Ajustes visuais localizados: cor herdada corretamente, seletor SVG limitado a raiz para preservar detalhes aninhados, simbolo simetrico e raios reutilizando geometria/transicoes, sem nova infraestrutura funcional.
- [Registro unico de causas, testes preparados e DF3](DECISOES_TECNICAS.md#cal-022---refinamento-visual-radial---18122026). Nova linha de base sem PRE/POS confirmados; INPUT~10000/OUTPUT~9000, razao~0,90, estimativa manual nao tokenizer/faturamento. Sem execucao ou nova homologacao; preservar evidencias e aguardar operador.

## CAL-02.3 - Menu radial flutuante - 18/12/2026

- Reutilizacao localizada da geometria/animacoes e contrato Voltar existentes: camada fora dos ancestrais do Calendario, sem reflow, bloqueio/restauracao de fundo/foco/scroll, sem timers ou controles funcionais clonados.
- [Registro unico tecnico e DF3](DECISOES_TECNICAS.md#cal-023---menu-radial-flutuante-com-ofuscamento---18122026). PRE66/40 informado, POS pendente; tokens/modelo/consumo nao medidos ficam indisponiveis. Por decisao do operador, falta de metricas nao bloqueia implementacoes futuras autorizadas. Testes preparados, nao executados; evidencias preservadas, homologacao pendente.

## CAL-03.0 — Checkpoint e inventário — 18/12/2026

[Inventário documental único](CAL-03.0_INVENTARIO_BOTOES_CALENDARIO.md) concluído por leitura dirigida, sem mudança de código, CSS ou testes. Check CAL-02.3 informado pelo operador:412/412, zero falhas/cancelamentos/skipped/TODO,11,73s; E2E e Android pendentes, CPD-06 aberto. DF3 atual sem PRE/POS/modelo/tokens/consumo confirmados; registrar indisponíveis, sem bloquear. Nenhuma validação ou publicação executada nesta etapa.

## CAL-03.1 — Remoção das consultas — 18/12/2026

Remoção localizada do gerador/deduplicação/callbacks exclusivos das consultas, preservando cadastro, radial, helpers, estilos compartilhados, resumo, dados e indicadores. [Decisão e DF3](DECISOES_TECNICAS.md#cal-031--remoção-integral-das-consultas--18122026) e [inventário atualizado sem apagar histórico](CAL-03.0_INVENTARIO_BOTOES_CALENDARIO.md#adendo-vigente--cal-031--18122026).36 testes previstos no arquivo; agregado413 condicionado à base412. Nada executado ou homologado nesta etapa; métricas não fornecidas ficam pendentes, sem bloqueio. CPD-06 aberto, E2E/Android pendentes.

## CAL-03.2 — Cadastro direto nos ícones — 18/12/2026

Confirmação mobile eliminada integralmente; cinco ícones reutilizam cadastro após fechamento, sem pré-seleção e com teclado por foco/Enter/Espaço. Consumidor legado não mobile preservado; compartilhados e contratos CAL-01/CAL-02/CAL-03.1 intactos. [Decisão/DF3](DECISOES_TECNICAS.md#cal-032--eliminação-de-continuar-no-mobile--18122026) e [inventário vigente](CAL-03.0_INVENTARIO_BOTOES_CALENDARIO.md#adendo-vigente--cal-032--18122026).38 unitários preparados (+2), dois cenários E2E novos por projeto; sem execução ou nova homologação. Métricas atuais indisponíveis não bloqueiam trabalho. CPD-06 aberto.

## CAL-03.2.1 — Sincronização dos testes — 18/12/2026

[Registro técnico e DF3](DECISOES_TECNICAS.md#cal-0321--sincronização-determinística-dos-testes--18122026): espera de dois ciclos de microtasks substituída por setImmediate após finished para aguardar a cadeia catch/Promise.all/then da VM. Apenas dois pontos de teste alterados, assertions intactas, sem alteração de produção. Resultado anterior informado413/415 em11,23s; nenhum novo resultado executado. Métricas atuais não fornecidas ficam pendentes; contagem38/415 preservada.


## CAL-03.3 ? Navega??o direta mobile ? 18/12/2026

Base CAL-03.2.1 aprovada e check415/415 informados pelo operador. Cinco ?cones reutilizam Ver detalhes sem formul?rio/data; foco por toque ajustado somente no outline n?o focus-visible. Implementa??o local pendente de homologa??o; CPD-06 aberto. Nenhuma execu??o/publica??o;415 unit?rios esperados, E2E14 por projeto mobile (28), contagem est?tica. [Contrato, altera??es, evid?ncias e DF3 PR?0/43](DECISOES_TECNICAS.md#cal-033--navega??o-direta-e-foco-mobile--18122026).

## CPD-06.1 — Regressões E2E mobile — 18/12/2026

Base do operador:415/415 unitários/integrados e454/478 E2E;24 falhas em360×800/390×844. Primeiro inline restaurado ao conteúdo homologado, hashes originais preservados; guarda do scroll snap exclui radial aberto/fechando. Testes ajustados por causa demonstrada, sem reduzir cobertura/contagem, sem CSS/redesign/dependências. [Sete grupos, causas comprovadas, correções e riscos](DECISOES_TECNICAS.md#cpd-061--correção-localizada-das-regressões-mobile--18122026).

Nenhuma execução de testes/check/E2E/sync/build/snapshots/commit/push. Meta415/415 e478/478 pendente do operador, não aprovação. Causa específica do não fechamento do backdrop Mobile-360 ainda não conclusiva; guard do snap corrige defeito demonstrado390, sem inferir que resolveu360. CPD-06 aberto, sem nova ressalva autorizada. DF3 PRÉ4/43; PÓS a informar; demais métricas indisponíveis em campos separados, sem inventar valores. GPT-6.1 Médio solicitado, configuração efetiva não confirmada.

## CPD-06.2 — Quatro residuais mobile — 19/12/2026

Operador confirmou CPD-06.1: check415/415, E2E direcionado34/38 e CSP integralmente aprovada;20/24 falhas eliminadas. DF3 CPD-06.1 PRÉ4/43→PÓS12/44, consumo+8/+1pp. Nova base CPD-06.2 PRÉ12/44, PÓS a informar; GPT-6.1 Baixo solicitado sem confirmação efetiva.

CAL-02.2: raiz do SVG Rotina não declara fill; contrato corrigido somente no teste por comparação estrutural e preenchimento efetivo com original, mantendo seleção branca e Compromisso aninhado. CAL-02.3: causa do não fechamento ainda não comprovada; preparada instrumentação opcional CAL_BACKDROP_DIAGNOSTICO=1 com JSON anexo e remoção dos listeners em finally. [Fatos, riscos e comando exclusivo para execução pelo operador](DECISOES_TECNICAS.md#cpd-062--svg-e-diagnóstico-residual-do-backdrop--19122026). Sem alterações de produção/CSP/snap ou execução de testes/check/E2E/sync/build/snapshots/commit/push. CPD-06 aberto; quatro casos aguardam execução, duas falhas de backdrop ainda sem correção funcional demonstrada. Evidências preservadas.

## CPD-07.1 - 19/12/2026

Implementados somente AUD-MP-01.01/.02/.07: isolamento assincrono financeiro, recebimento preservado e cancelamento uniforme. Pendente de homologacao; nenhuma execucao de testes/check/E2E/build/sync ou publicacao. +13 unitarios e +6 E2E previstos (428/484; total912), nao resultados. DF3 PRE22/43; POS indisponivel; GPT-6.1 Medio solicitado, efetivo nao confirmado. [Detalhes, limites e cobertura](DECISOES_TECNICAS.md#cpd-071---integridade-financeira---19122026).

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

## CAL-04.3.3 - R01 e R02 - 19/12/2026

Base operador CHECK437/437, E2E26/30, Android17/17; CPD-07 aberto. Sombra solida original restaurada, halo misto existente ajustado com centro transparente/camada abaixo SVG. E2E existente ampliado sem execucao; base931 mantida. Revisao logica R02 somente leitura, nenhuma correcao funcional; CAL-04.3.1 e CPD-07 preservados. CAL-02.2: incompatibilidade de contrato do teste; CAL-02.3: causa inconclusiva, ambos intocados. Homologacao visual pendente. DF3 PRE16/55, POS indisponivel, Medio solicitado nao confirmado. [Causas, matriz R02, evidencias, riscos e cobertura](DECISOES_TECNICAS.md#cal-0433---r01-sombra-e-r02-revisao-logica---19122026). Nenhum teste/check/sync/build/commit/push/deploy/merge.

## CAL-04.3.4 - Visual residual - 19/12/2026

Normal/atrasado aprovados fisicamente e preservados. Ausente recebe sombra externa solida#216844 mantendo interna; misto troca halo mascarado por sombras direcionais complementares no losango. Camada antiga removida, sem alteracao logica/SVG/geometria. Somente verificacoes de sombra CAL-04.3 adaptadas; base931 mantida. node --check E2E e diff --check aprovados, sem testes/sync/build/publicacao. DF3 atual indisponivel. Homologacao fisica pendente. [Detalhes, causas e limites](DECISOES_TECNICAS.md#cal-0434---homologacao-visual-residual---19122026).

## CAL-04.3.5 - Ultima intervencao E2E - 19/12/2026

CAL-02.2: trace identifica Compromisso interno com fill vindo de CSS .rotina-status-svg/currentColor, nao de atributo; expectativa ajustada por estrutura mantendo none/branco/cores nao dinamicas. Duas falhas potencialmente tratadas, sem reexecucao. CAL-02.3: touchEnd ja existe; causa inconclusiva, teste intocado. Base931 mantida; node --check E2E e diff --check aprovados, sem testes ou publicacao. DF3 atual indisponivel. [Evidencias, causa e limites](DECISOES_TECNICAS.md#cal-0435---ultima-intervencao-nas-divergencias-e2e---19122026). Aguardar quatro casos pelo operador, sem aceite automatico de ressalvas.

## CAL-04.3.6 - Simulacao unificada - 19/12/2026

Somente CAL-02.3: toque posterior ao gesto agora usa touchStart/touchEnd CDP na mesma sessao, no mesmo ponto4,4 relativo ao backdrop; detach em finally apos assertions. Gesto/hit-test/geometria/foco/rolagem/diagnostico preservados. CAL-02.2 e producao intocados; base931 mantida. node --check E2E e diff --check aprovados; sem testes/publicacao. Hipotese nao comprovada, duas falhas nao declaradas resolvidas; aguardar operador. DF3 atual indisponivel. [Detalhes](DECISOES_TECNICAS.md#cal-0436---unificacao-da-simulacao-de-toque---19122026).

## CPD-07.5 - Preparacao integral - 19/12/2026

Cobertura visual estrutural CPD-07.3.1 acrescentada ao cenario financeiro existente, sem novo caso; base437+494=931. Sintaxe7 testes e diff --check aprovados; sem execucao de testes ou mudanca de producao/CSS/snapshots. Homologacao integral e encerramento CPD-07 pendentes do operador. Somente CAL-02.3 Mobile360/390 com aceite formal nesta etapa, causa inconclusiva e testes preservados; ultima evidencia test-evidence/cal-04-3-6-3a3f0f4dc8c24d6395226b0770174fd9. CAL-02.2 resolvida/aprovada, sem ressalva ativa. Historicos anteriores nao reescritos nem estendidos a novas falhas. [Consolidacao e verificacoes](DECISOES_TECNICAS.md#cpd-075---preparacao-da-homologacao-integral---19122026). DF3 atual indisponivel.

## OBS-01 - Observabilidade, diagnostico e manutencao em producao

**Prioridade obrigatoria antes do lancamento comercial. Planejamento futuro, nao implementado neste CPD.**

- Avaliar primeiro a infraestrutura existente, antes de escolher novas dependencias ou servicos.
- Registro estruturado e limitado de eventos tecnicos.
- Captura de excecoes JavaScript e falhas nativas relevantes.
- Identificacao de versao, ambiente e contexto tecnico.
- Relatorios de diagnostico exportaveis e canal de relato de problemas.
- Monitoramento de desempenho.
- Estrategia de rollback e compatibilidade dos dados.
- Procedimento de triagem, reproducao e correcao de incidentes.
- Testes de regressao associados aos defeitos corrigidos.
- Privacidade, consentimento quando aplicavel, retencao limitada e minimizacao dos dados.
- Excluir valores financeiros, comprovantes e conteudo pessoal dos registros tecnicos.

Escopo sem escolha antecipada de fornecedor ou autorizacao de instrumentacao; implementacao depende de etapa futura propria.

## CPD-08.1 - Tipografia Financeiro - 19/12/2026

Textos Comprovantes/Extrato: 14px para 16px em uma declaracao existente de mobile.css; demais propriedades intocadas. Alteracao local, impacto visual baixo; homologacao Mobile-360/390 e ampliacao pendente. Validacao limitada a git diff --check; sem testes ou publicacao. [Registro tecnico e DF3](DECISOES_TECNICAS.md#cpd-081---ajuste-tipografico-financeiro---19122026).

## CPD-08.2 - Extrato opcao 12 - 19/12/2026

SVG de Extrato substituido em index.html pelo documento com lupa aprovado, viewBox 26x26 e traco 1.35; sem alteracao de CSS, dimensoes externas ou estado desabilitado. CPD-08.1 preservado e homologado pelo proprietario conforme autorizacao recebida. Impacto visual baixo; CPD-08.2 aguarda homologacao Mobile-360/390. Validacao restrita a git diff --check, sem testes/publicacao. [Registro tecnico e DF3](DECISOES_TECNICAS.md#cpd-082---extrato-opcao-12-consulta-financeira---19122026).

## CPD-08.2.1 - Escala visual Extrato - 19/12/2026

mobile.css: escala visual1.35 com origem central apenas no SVG de Extrato, no escopo existente ate652px; caixa18x22px e HTML intocados. CPD-08.1/.2 preservados; impacto baixo, homologacao Mobile-360/390 pendente do proprietario. Validacao exclusiva git diff --check; sem testes/publicacao. [Registro tecnico e DF3](DECISOES_TECNICAS.md#cpd-0821---equilibrio-visual-do-icone-extrato---19122026).

## CPD-08.3 - Comprovantes unificados - 19/12/2026

Implementacao mobile local: dialogo unico por dois acessos, retorno sem redirecionar inicio, consulta mensal/elegibilidade e links existentes preservados. Data e ordenacao somente visuais; filtros por tipo e consultas novas adiados. CPD08.1 e Extrato escala manual1.25 preservados. Testes preparados, nao executados; homologacao visual/funcional Mobile360/390 e controles nativos pelo operador pendente. [Arquitetura, limites e DF3](DECISOES_TECNICAS.md#cpd-083---interface-unificada-de-comprovantes---19122026).
## CPD-08.3.1 - Refinamento visual - 19/12/2026

Seis ajustes mobile somente CSS: ficha flutuante85dvh no padrao cadastro, controles em superficie comum, icone esmeralda, Voltar MOB04 com toque44px, Segoe UI e divisorias homologadas existentes. JS/HTML, navegacao, fonte16px e escala Extrato1.25 intocados; acesso Meus Planos fora do escopo. Assertions ampliadas no E2E existente, sem execucao; somente diff --check, homologacao fisica pendente. DF3 PRE11/2 informado, demais metricas indisponiveis. [Detalhes e limites](DECISOES_TECNICAS.md#cpd-0831---refinamento-visual-comprovantes---19122026).

## CPD-08.3.2 - Correcoes visuais
CPD08.3.1 parcial5/10, POS13/2 e +2pp/0pp informados. CPD08.3.2 PRE13/2: controles compactos, cor SVG efetiva corrigida e Voltar44/36px com seta SVG; homologacao fisica pendente, sem testes executados. [Detalhes](DECISOES_TECNICAS.md#cpd-0832---correcoes-visuais---19122026).


## CPD-08.3.3 - Hierarquia da ordenacao
Select44% alinhado a direita, rotulo14px/400 e texto11px/400; somente CSS mobile. Altura32px e demais componentes preservados. CPD08.3.2 POS14/2, +1pp/0pp informado, sem homologacao integral; CPD08.3.3 PRE14/2, homologacao fisica pendente. Somente diff --check; testes intocados e nao executados. [Detalhes e DF3](DECISOES_TECNICAS.md#cpd-0833---hierarquia-visual-da-ordenacao---19122026).


## CPD-08.3.4 - Guardar e controles
Guardar visual disabled, quatro botoes iguais36px/toque44px, quinta opcao Adicionados sem efeitos. Teste existente adaptado nao executado; somente diff --check. Homologacao pendente. DF3 atual indisponivel, ultima leitura14/2 CPD08.3.2. [Detalhes](DECISOES_TECNICAS.md#cpd-0834---guardar-e-controles).


## CPD-08.3.5 - Seletor personalizado
Combobox/listbox sincronizado ao select oculto; retorno prioritario via cancel existente, sem efeitos financeiros. Teste adaptado nao executado, homologacao fisica pendente. DF3 conjunto08.3.3/.4:14/2 para17/3,+3pp/+1pp, individuais indisponiveis; PRE08.3.5 17/3. [Detalhes](DECISOES_TECNICAS.md#cpd-0835---seletor-personalizado).


## CPD-08.3.6 - Botoes Comprovantes
Gap8, fonte12/500, raio11 e superficie38/toque44; apenas CSS e assertions geometricas existentes. N1, E2E isolado dispensado, validacao acumulada obrigatoria e homologacao fisica pendente. CPD08.3.5 POS18/3,+1pp/0pp; CPD08.3.6 PRE18/3, estimativa+1-2pp/0-1pp, POS indisponivel. [Detalhes e limites](DECISOES_TECNICAS.md#cpd-0836---refinamento-dos-quatro-botoes).


## CPD-08.3.7 - Correcao acumulada
F01 fixture injeta contrato Comprovantes e separa filtro/delegacao; F02 E2E usa ficha modal real; F03 pointerdown preserva foco para confirmar selecao. Visual Android anterior30/30 preservado; CHECK anterior436/437 e E2E40/44, reexecucao pendente. CPD08.3.6 POS19/3,+1pp/0pp; PRE08.3.7 19/3 estimativa+3-6pp/0-1pp. [Causas, snapshots e limites](DECISOES_TECNICAS.md#cpd-0837---correcao-tecnica-acumulada).


## CPD-08.4 - 20/12/2026
CPD-08.3.7 homologada pelo operador: CHECK 437/437; E2E direcionado consolidado 44/44; total automatizado 481/481; snapshots 8/8 revisados e aprovados; fisico 8/8 apos correcao e anterior 30/30. DF3 PRE19/3 POS22/3, consumo +3pp/0pp; nenhuma nova ressalva.
Componente compartilhado de anexo integrado ao cadastro mensal/avista; regras financeiras e CPD08.3 preservadas. Pendente: proprietario definir associacao parcelada antes de liberar anexos nessa modalidade; executar CHECK/E2E direcionado com output exclusivo test-evidence por execucao, revisar snapshots afetados sem atualizacao automatica e homologar Android360/390 incluindo ampliacao e rolamento. PRE22/3, estimativa +3-5pp/+0-1pp, POS indisponivel. Nao homologado.


## CPD-08.5 - Correcao da invariante - 20/12/2026
Regra CPD08.4 de despesa pendente com anexo revogada. Novo cadastro nao parcelado: sem anexo pendente, com anexo valido pago na mesma operacao. Edicao pendente rejeita novo arquivo fora do pagamento; paga permite adicionar/substituir/remover sem mudar pago. Parcelado continua sem associacao coletiva, usando fluxo existente sem mudar geracao.
Validacao automatizada/fisica pendente. Nao existe nesta versao local um novo pop-up de pagamento ou fluxo dedicado de anexacao individual: nao foram inventados; anexacao individual no pagamento permanece limitacao a resolver com o proprietario. Legados nao migrados nem excluidos.


## CPD-08.5.1 - Pagamento e comprovantes individuais - 20/12/2026
CPD08.5 corrigido pelo operador: PRE5/14 POS9/15, +4pp/+1pp, implementacao parcial e homologacao pendente. CPD08.5.1 PRE9/15; estimativa operador+6-10pp/+1-2pp, SOL GPT-6.1 Medio solicitado (configuracao efetiva nao confirmada), triagem7.4, impactoN3; POS indisponivel.
Limitacao anterior de ausencia do fluxo individual superada pela implementacao local em financeiro/formulario.js. Nao homologado: operador deve executar CHECK, E2E direcionado e Android fisico, revisar snapshots afetados sem atualizar automaticamente. Legados exigem decisao do proprietario; nenhuma migracao ou exclusao automatica. Comandos e garantias em DECISOES_TECNICAS.md, secao CPD08.5.1.


## CPD-08.5.2 - Consolidacao funcional - 20/12/2026
CPD08.5.1 PRE9/15 POS18/16, +9pp/+1pp informado pelo operador, dentro da estimativa+6-10pp/+1-2pp. Implementacao local concluida e homologacao parcial interrompida:7 aprovados,9 reprovados,2 bloqueados,19 pendentes,total37. Nao extrapolar aprovacao.
CPD08.5.2 ultima leitura18/16; PRE efetivo nao confirmado, POS indisponivel; estimativa operador+7-12pp/+1-3pp, SOL GPT-6.1 Medio solicitado sem confirmacao da configuracao efetiva, triagem7.8,N3.
CPD08.5.2: homologacao automatizada/fisica pendente. PROT-HOM-01 registrado; assistente de homologacao elaborara novo checklist apos esta intervencao. Informacao ordinal bloqueada pela ausencia do gerador/indice na base atual: confirmar fonte/metadados ou definir geracao em escopo proprio, sem inventar agrupamento legado nem alterar valores financeiros. Referencia tecnica e comandos em DECISOES_TECNICAS.md.
CPD-08.6 futura: redesign dos cartoes de despesas conforme referencia visual aprovada pelo proprietario. Nao implementado nem autorizado como parte da CPD08.5.2.


## CPD-08.5.3 - Geracao mensal independente - 20/12/2026
CPD08.5.2 corrigido pelo operador: PRE5/19 POS18/20, consumo+13pp/+1pp; estimativa+7-12pp/+1-3pp. Franquia5h ficou1pp acima do maximo previsto; semanal dentro da previsao. Implementacao parcial, ordinal nao concluido naquela etapa, homologacao pendente.
CPD08.5.3 ultima leitura18/20, PRE efetivo/POS atuais nao medidos; estimativa operador+8-14pp/+1-3pp, SOL GPT-6.1 Medio solicitado sem confirmacao efetiva, triagem8.4,N3.
Limite estrutural da CPD08.5.2 resolvido localmente para novos cadastros pela geracao autorizada de parcelas mensais independentes com ordinal permanente. Legados nao convertidos: nao inferir grupo, indice ou parcelas anteriores/futuras. Cada valor e individual, sem compra-total adicional ou multiplicacao no mes. Falta validar CHECK/E2E direcionado e homologacao fisica conjunta08.5.2/.3 conforme PROT-HOM-01; nenhum resultado presumido. CPD08.6 continua futura e nao implementada. Comandos em DECISOES_TECNICAS.md.


## CPD-08.5.4 - Tres falhas do CHECK
CPD08.5.3 PRE18/20 POS28/22, +10pp/+2pp dentro estimativa8-14pp/1-3pp; CHECK operador487/490,3 falhas,0 cancelados/ignorados/TODO, homologacao pendente. CPD08.5.4 PRE referencia28/22, estimativa3-6pp/0-1pp, SOL Baixo solicitado nao confirmado, triagem5.8,N2 com acumuladoN3.
F01 expectativa obsoleta substituida por comprovante opcional compartilhado; F02 fixture usa receita valida e verifica arquivo capturado; F03 abertura media652 restaurada no trecho FIN13.9.7. Nenhum teste executado; meta490/490 depende do operador. E2E completo obrigatorio antes de encerrar CPD08; PROT-HOM-01 preservado.


## CPD-08.5.5 - Caixa e sincronizacao
CHECK operador490/490 sem falhas/skips/TODO; CPD08.5.4 PRE28/22 POS31/23 +3pp/+1pp. HOM08.5:54 criterios,40 aprovados,2 reprovados,11 bloqueados,1 pendente; nao concluida. CPD08.5.5 PRE referencia31/23 estimativa12-20pp/2-4pp SOL Medio solicitado nao confirmado, complexidade9/10 triagem9.1,N3.
Implementacao local: campos individuais editaveis no pagamento, estrutura bloqueada, dataPagamento centralizada e saldo de caixa acumulado com legado explicitamente indisponivel. Snapshot financeiro compartilhado no assinante existente. Regressao automatizada/fisica pendente, causas fisicas A03/A06-A08 nao confirmadas em runtime; testar antes de declarar resolucao. HOM50/51 reservados, CPD08.6 nao iniciado; E2E completo obrigatorio encerramento.


## AUT-AND-01.3 - Variante Android isolada
Operador confirmou CHECK494/494 e AUT-AND01.1/.2 aprovadas: Samsung M55 SM-M556B Android16, ADB WiFi, Node26.13.1 NPM11.20 Java21.0.13 Appium4.1 UiAutomator2 10.8.8 e Doctor sem correcoes obrigatorias. CPD08/HOM08.5.6 permanecem abertos. PRE44/25, previsao4-7pp/0-2pp; GPT6.1 Medio solicitado, configuracao efetiva nao confirmada; POS indisponivel.
Pendente AUT-AND01.3: receber restante da secao8 e restricoes/comandos finais; validar tarefas/APKs, manifests merged e coexistencia no dispositivo antes de homologar. Toda futura limpeza/reset/desinstalacao deve invocar validarPacoteHomologacao no ponto de execucao, sem fallback pessoal; helper sozinho nao restringe comandos ADB manuais. CPD08 preservado, nenhuma automacao no dispositivo iniciada.

## AUT-AND-01.5.13 - Pendencia Android
Causa do Back apos exclusao automatizada ainda indeterminada. Diagnosticos fisicos e limites registrados em [DECISOES_TECNICAS](DECISOES_TECNICAS.md#aut-and-01513---diagnostico-dirigido---21122026). Coleta opt-in de foco preparada, nao executada; ainda faltam prova de encerramento da confirmacao nativa e entrega do unico Back ao Capacitor. Sem navegacao automatica apos excluir, sem nova homologacao. CapturarTela: possivel lacuna temporal entre identidade e captura registrada separadamente, fora da correcao. CPD08 aberto.

## AUT-AND-01.5.14 — Evidência Android pendente
Observar janela nativa, foco e sinal do Capacitor na comparação de confirmação manual e W3C, com o mesmo clique automatizado e Back único. [Protocolo e condição de autorização](DECISOES_TECNICAS.md#aut-and-01514--investigação-do-back-android). Não iniciar homologação nem alterar produção/capacidades com base na .13.1.


## AUT-AND-01.5.15 — Validação pendente do contraste
Validar compatibilidade da janela/foco e executar A/B apenas após autorização física. Usar [roteiro do operador](AUT-AND-01-EXECUTOR.md#aut-and-01515--diag-and02-06); nenhum resultado antecipado.


## AUT-AND-01.5.17 — Validação física pendente
Validar a correlação da janela na consulta completa durante DIAG-AND02-06 somente após autorização. [Procedimento e limites](AUT-AND-01-EXECUTOR.md#aut-and-01517--consulta-de-foco-do-diag-and02-06).

## AUT-AND-01.5.35.2 — Validação Mobile pendente

Validação dos dois cenários pelo operador, em execução autorizada com evidência exclusiva. [Escopo e estado](CHECKPOINT.md#aut-and-015352--saneamento-e2e-de-comprovantes).

## AUT-AND-01.5.35.4 — Validação Mobile pendente

Revalidar os dois cenários nos dois projetos Mobile pelo operador, com evidências exclusivas; revisar os baselines atingidos sem atualizar snapshots nesta intervenção. [Estado](CHECKPOINT.md#aut-and-015354--saneamento-e2e-do-saldo-financeiro).

## AUT-AND-01.5.35.9 — Cobertura pendente dos formulários

Validação Mobile de A e C pelo operador; pagamento iniciado no Início e navegação mensal continuam bloqueados conforme [checkpoint](CHECKPOINT.md#aut-and-015359--integridade-dos-formulários-financeiros).

## AUT-AND-01.5.35.14 — Cobertura vigente

Pagamento no Início fora do contrato; navegação mensal segue não implementada. Validação Mobile da adequação pendente pelo operador. [Estado](CHECKPOINT.md#aut-and-0153510-a-14--pagamento-somente-em-meus-planos).

## AUT-AND-01.5.35.30 — Validação visual pendente

Confirmar ausência do quadrado em ambos os tamanhos Mobile e preservação da identificação no formulário quando aplicável. [Estado](CHECKPOINT.md#aut-and-0153530--artefato-visual-no-formulário-de-despesas).

## CPD-08.5.8 — Validação pendente

Validar CHECK, cenários Mobile e Back físico antes de avançar. [Protocolo de homologação](DECISOES_TECNICAS.md#cpd-0858--consulta-mensal-mobile-em-meus-planos).

## CPD-08.5.8.1 — CHECK pendente

Confirmar retorno a 578/578 antes de avançar. [Estado](CHECKPOINT.md#cpd-08581--compatibilidade-do-check).

## CPD-08.6.2 — Validação pendente

Confirmar aparência e ações dos cartões em Mobile-360/390 com evidências exclusivas. [Checklist](DECISOES_TECNICAS.md#cpd-0862--cartões-de-despesas-mobile).

## CPD-08.6.3 — Homologação pendente

Validar os rótulos, ícones, contraste visual e quebra da faixa em Mobile-360/390. Nenhum avanço para outra etapa.

## CPD-08.6.10 — Validação visual pendente

Conferir o estado vazio e a preservação dos comprovantes existentes em Mobile-360/390. [Estado](CHECKPOINT.md#cpd-08610--sem-comprovante-em-despesas-mobile).

## CPD-08.6.14 — Validação pendente

Operador valida link, foco, encaixe, download e Editar em Mobile-360/390 com evidência exclusiva. [Estado](CHECKPOINT.md#cpd-08614--comprovante-no-cartão-de-despesa-mobile).

## CPD-08.6.17 — Aguardar autorização de validação

Confirmar rótulos e download nos dois tamanhos Mobile; asserções anteriores podem refletir o contrato substituído.

## CPD-08.6.18 — Aguardar validação física

Após autorização, executar CHECK e validar o APK de homologação sem tocar no pacote pessoal. [Procedimento](DECISOES_TECNICAS.md#cpd-08618--download-nativo-de-comprovantes-no-android).

## CPD-08.6.19 — continuação
Implementação local não homologada. Validar Android 10+, bytes, nomes duplicados, falhas, notificações e abertura; Android 7–9 informa indisponibilidade. Adaptar testes de cartão e fluxo nativo somente quando autorizado. [Decisão](DECISOES_TECNICAS.md#cpd-08619--mediastore-e-separação-funcional).

## CPD-08.6.21 — resultado
Diagnóstico encerrado com ressalvas: ocorrências históricas não reproduzidas e causas indeterminadas; confirmação individual em tempo real não coberta em todas as tentativas. Ver [checkpoint](CHECKPOINT.md#cpd-08621--conclusão-com-ressalvas).

## CPD-08.7.1 — retomada
CPD-08.6 definitivamente homologada pelo proprietário, inclusive ressalvas, Android 7–9 e identidade visual. CPD-08 permanece aberta: CHECK e E2E Mobile acumulados dependem de autorização posterior; comandos e limites em [decisões](DECISOES_TECNICAS.md#cpd-0871--auditoria-e-comandos-preparados). Preservar evidências ignoradas pelo Git e capturas em Downloads.

## CPD-08.7.4.2 — validação pendente
Consulta financeira Mobile usa input date nativo e converte o dia em competência mensal; implementação local não homologada. Validar os dois viewports, cancelamento e Back nativos, consulta integral e filtros. A decisão sobre seleção histórica do gráfico na virada continua separada; não avançar grupos A/C/D. Ver [checkpoint](CHECKPOINT.md#cpd-08742--calendário-nativo-na-consulta-financeira).

## CPD-08.7.4.10 — homologação concluída
O proprietário informou a homologação funcional e visual aprovada do calendário mensal Mobile, com ressalvas de método registradas em [checkpoint](CHECKPOINT.md#cpd-087410--homologação-do-calendário-mensal-encerrada). Permanecem oito falhas da regressão integral; fila B gráfico, C snapshots, D heap, A calendário flutuante. Aguardar autorização antes do Grupo B.

## CPD-09.01.2 — validação pendente
Correção do gráfico Mobile preparada e não homologada; CHECK e E2E Mobile-360 aguardam autorização e operador. Não avançar as demais falhas; ver [checkpoint](CHECKPOINT.md#cpd-09012--seleção-do-gráfico-financeiro-mobile).

## CPD-09.01.5 — validação pendente
Posicionamento da seleção preservada ajustado, não homologado; operador deverá executar CHECK e E2E Mobile-360 após autorização, sem atualizar snapshots. Ver [checkpoint](CHECKPOINT.md#cpd-09015--posicionamento-horizontal-mobile).

## CPD-09.01.7 — Mobile-360 aprovado
Primeira falha encerrada após aceite do proprietário da homologação automatizada; física dispensada nesta etapa isolada. Próxima tarefa: CPD-09.02, gráfico Mobile-390, não iniciada. Resultados e evidências no [checkpoint](CHECKPOINT.md#cpd-09017--encerramento-da-primeira-falha).

## CPD-09.02.2 — Mobile-390 aprovado
Segunda falha encerrada após aceite do proprietário da homologação automatizada; física dispensada nesta etapa isolada. Próxima tarefa: CPD-09.03, snapshot Meus Planos Mobile-360, não iniciada. Ver [checkpoint](CHECKPOINT.md#cpd-09022--encerramento-da-segunda-falha).

## CPD-09.03.5 — snapshots Mobile-360 aprovados
Terceira falha encerrada com aceite do proprietário e dispensa física nesta etapa isolada; preservadas as ressalvas da inspeção programática. Próxima tarefa CPD-09.04 snapshot Meus Planos/Financeiro Mobile-390, não iniciada; ver [checkpoint](CHECKPOINT.md#cpd-09035--encerramento-da-terceira-falha).

## CPD-09.04.5 — quarta falha encerrada
CPD-09.04 encerrada com aceite do proprietário. Progresso de 4/8 (50%). Manter prioridade de automação na próxima tarefa, CPD-09.05 — Snapshot da tela principal do Financeiro Mobile-390, ainda não iniciada. Preservar a recomendação de homologação física acumulada antes da publicação e a pendência histórica do CSV. Ver [checkpoint](CHECKPOINT.md#cpd-09045--encerramento-da-quarta-falha).

## CPD-09.05.3 — quinta falha encerrada
Encerramento aceito por não reprodução consistente, com causa original indeterminada. Progresso de 5/8 (62,5%). Próxima tarefa CPD-09.06 — Stress/Heap Mobile-390, não iniciada. Manter prioridade de automação, recomendação de homologação física acumulada antes da publicação e pendência histórica do CSV. Ver [checkpoint](CHECKPOINT.md#cpd-09053--encerramento-da-quinta-falha).

## CPD-09.06.3 — correção metodológica pendente
CPD-09.06 ativa. A correção do Heap aguarda decisão sobre extensão de duração e timeout para garantir exposição efetiva mínima por fase. Sexta falha permanece aberta. Ver [checkpoint](CHECKPOINT.md#cpd-09063--diagnóstico-metodológico-do-heap).

## CPD-09.06.4 — implementação aguardando decisão
Extensão e timeout autorizados. A implementação aguarda decisão sobre revisão do gerador diagnóstico, dependente de marcadores e expectativas do agendamento anterior. Ver [checkpoint](CHECKPOINT.md#cpd-09064--dependência-do-gerador-de-diagnóstico).

## CPD-09.06.5 — homologação pendente
Implementação Heap e gerador adaptados, com verificação estática concluída. O operador executará a homologação Mobile-390 e Mobile-360. Sexta falha aberta. Ver [checkpoint](CHECKPOINT.md#cpd-09065--implementação-metodológica-heap).

## CPD-09.06.10 — sexta falha encerrada
Aceite automatizado formal do proprietário nas duas resoluções, com ressalvas e dispensa física restrita a esta etapa. Progresso 6/8 (75%), CPD-09 aberta. Próximas tarefas não iniciadas, CPD-09.07 calendário flutuante Mobile-360 e CPD-09.08 Mobile-390. A avaliação cumulativa antes do próximo CPD de publicação permanece obrigatória. Ver [checkpoint](CHECKPOINT.md#cpd-090610--encerramento-formal-da-sexta-falha).

## CPD-09.07.5 — sétima falha encerrada administrativamente
Aceite funcional direto do proprietário, com risco residual conhecido e homologação automatizada inconclusiva. Progresso 7/8 (87,5%). CPD-09 permanece aberta e CPD-09.08 calendário flutuante Mobile-390 não foi iniciada. Ver [checkpoint](CHECKPOINT.md#cpd-09075--encerramento-formal-da-sétima-falha).

## CPD-09.08.2 — oito ocorrências encerradas administrativamente
Seis ocorrências encerradas com validações automatizadas satisfatórias e ressalvas, duas por aceite funcional com risco residual conhecido. CPD-09 permanece aberta para validação acumulada e encerramento técnico. A ocorrência Mobile-390 conserva resultado automatizado 0/1. Ver [checkpoint](CHECKPOINT.md#cpd-09082--encerramento-administrativo-da-oitava-falha).

## CPD-09.10.3 — validação do acionador pendente
Implementada a alternância imediata mobile durante transições e preparada cobertura de toques rápidos. O operador executará os testes e a verificação obrigatória `npm.cmd run check`. Ver [checkpoint](CHECKPOINT.md#cpd-09103--acionador-radial-durante-transições).

## CPD-09.10.6 — validação unitária pendente
Contrato unitário ajustado após CHECK 577/578 informado pelo operador. Execução e confirmação permanecem com o operador. Ver [checkpoint](CHECKPOINT.md#cpd-09106--adequação-do-contrato-unitário-radial).

## CPD-09.10.12 — erro 10 encerrado
Nove de nove ocorrências funcionalmente homologadas, sem pendências de aceite funcional. Identificador 09 não atribuído. CPD-09 permanece aberta para regressão acumulada e encerramento definitivo. Ver [checkpoint](CHECKPOINT.md#cpd-091012--encerramento-formal-do-erro-10).

## CPD-09.14.3 — homologação Android acumulada pendente
Consolidação Mobile registrada. CPD-09 permanece aberta exclusivamente para homologação acumulada Android e encerramento definitivo. Ver [checkpoint](CHECKPOINT.md#cpd-09143--consolidação-da-regressão-mobile).

## CPD-09.16.1 — preparada para encerramento
Homologação acumulada Android concluída, com 6/6 blocos e 53/53 etapas. CPD-09 tecnicamente preparada para encerramento, aguardando autorização de commit e push. Ver [checkpoint](CHECKPOINT.md#cpd-09161--consolidação-final-da-homologação-android).


## CPD-10.5.60-DOC-20261227 - Continuidade operacional

Consultar o checkpoint e os protocolos antes de qualquer tarefa.
Preservar fila unica, evidencias, historico e documentacao local.
Consumo DF3 e demais metricas quantitativas nao confirmadas ficam
indisponiveis, sem estimativas inventadas.
[Registro consolidado](CPD-10.5.60-REGISTRO-20261227.md).


## CPD-10.5.60-05.16.4

Reutilizar homologacoes anteriores quando tecnicamente aplicavel.
Distinguir resultados acumulados de novas execucoes integrais.
Preservar evidencias bloqueadas e reprovadas.
Proxima tarefa exclusiva: regressao geral Mobile.


## CPD-10.5.60-05.18.2 - Aprendizado operacional

Consultar contratos CSS e cabecalhos CSV reais.
Nunca presumir nomes de colunas.
Preservar historico e reutilizar evidencias validas.
Distinguir regressao integral de resultado acumulado.
Nao atribuir consumo de IA sem evidencia.

## CPD-11.2.1 — Concorrência e confirmação

Capturar IDs confirmados, reler e comparar conjunto elegível imediatamente antes de uma gravação síncrona; alteração exige nova confirmação. Isso não implementa compare-and-swap entre contextos independentes. Validação pelo operador pendente.

## CPD-11.4.1 — Testes de exclusão

Após introdução de diálogo HTML de escolha, testes anteriores de exclusão de parcela precisam selecionar explicitamente a opção pretendida; handler de confirmação nativa não interage com esse diálogo. Retestes pendentes.

## AUD-01.4.7 — Validação de transições
Controlar o frame de publicação e reexecutar callbacks cancelados para verificar o contrato de prontidão. Registrar DOM, geometria e pintura como evidências independentes; aprovação por snapshot estabilizado não comprova ausência de exposição transitória.

## AUD-01.4.10 — Funções extraídas para testes
Ao adicionar estado lexical a uma função avaliada por recorte, verificar o escopo e as interfaces do fixture. Modele o ramo Mobile explicitamente para evitar que ausência de matchMedia reduza a cobertura.

## AUD-01.4.13 — Oráculo geométrico
Não usar diferença de strings SVG como substituto da execução de um callback quando o resultado pode ser idempotente. Medir separadamente o consumidor selecionado e a geometria projetada com uma perturbação controlada.

## AUD-01.4.17 — Atributo e geometria renderizada
Distinguir escrita síncrona de d, caixa do SVG vivo e pintura. Para o contrato dos atributos publicados, medir caminhos recém-montados com a API geométrica do navegador.

## PROT-GUARD-01
Consulta e nao regressao de padroes; checkpoints de cinco minutos ativos. DF3 indisponivel, sem inferir consumo ou configuracao efetiva.


## PROT-GUARD-02 v1.1 | 2026-12-28T05:23:01.296Z | 24/24 isolados | test-evidence/GUARD02-51923069-f9ac-440c-a84a-588e8b785a03 | DF3 indisponivel | aceite pendente | AUD-01.4.26 suspensa | sem CPD
Encerrar requer revisao, prazo, hashes e liberacao Homologar. Proxima acao: conferir migracao e obter aceite.

## AUD-01.4.27 - VIS-02
Separar prontidao visual de parser concluido: verificar recursos decodificados, bootstrap e contingencia com bloqueios controlados de rede, sem pausas no caminho normal.

## AUD-01.4.30 - Artefato versus codigo-fonte
Diagnosticar divergencia verificando o ZIP retirado do aparelho, nao apenas o fonte local. Para atualizacao sem perda de dados, comparar ID, certificado, versionCode, SDK/ABI e integridade dos assets; confirmar a identidade do APK instalado imediatamente antes de adb install -r e verificar seu hash depois.

## VIS-02 - Encerramento definitivo
Preservar resultados complementares: confirmacao por SHA-256 do APK e do artefato coletado; ADB TotalTime para abertura nativa, CDP para estado renderizado e amostragem do video para transientes. Video recuperado nao apaga a falha inicial de coleta; registrar ressalvas, e nao tratar ausencia na amostra como prova continua.

## NEO-01.1 - Revisao visual no app test
Separar inspecao remota, experimento CSS transitorio e promocao para producao. Preservar anexos efetivos com hash e registrar divergencia de nomes. Medir contraste no pior ponto do gradiente, nao apenas nos tokens nominais.

## NEO-01.2 - CSSOM e limites da validacao
O CSSOM expande shorthands; a lista de propriedades de pintura deve aceitar longhands seguros sem aceitar layout. Validacao CSSOM sem injecao nao equivale a homologar contraste, cascata aplicada ou estética.

## NEO-01.3 - Cascata e estabilidade da afericao
Separar ramos :is() de IDs e classes quando precisam de prioridades distintas. Verificar pseudo-elementos sobrepostos e aguardar fim das transicoes de pintura antes de comparar sombras computadas.

## NEO-01.4 - Superficies e contraste computado
Validar superficie e curva separadamente na cascata; um pseudo rosa nao prova fundo rosa. Amostrar stops computados para triagem de contraste, sem equiparar a auditoria pixel a pixel. Aumentar peso visual por pintura preserva metricas.

## NEO-01.5 - Icones SVG e contraste
Inspecionar stroke/fill e opacidades no path, alem de color no ancestral. Quando stroke herda currentColor, mudar o ancestral localizado conserva desenho e transparencia. Medir o titulo efetivamente renderizado no DOM, nao um seletor auxiliar ausente.

## NEO-01.6 - Faixa visual sem reflow
Dimensionar a pintura no pseudo-elemento, nao o controle. CSSOM resolve insets percentuais em pixels; calcular a proporcao pela largura e pelos recuos computados. Comparar capacidade de titulos em canvas sem modificar dados.

## NEO-01.7 - Geometria pintada
Insets simetricos no CSSOM nao garantem centralizacao quando largura e transform legados coexistem. Comparar capturas com e sem a camada permite medir a faixa efetivamente pintada.

## NEO-01.8 - Validar pintura real
Medir faixa cromatica no PNG, nao inferir espessura do retangulo DOM. Para tonalidade, comparar regioes equivalentes excluindo texto, etiqueta e decoracao.

## NEO-01.10 - Geometria sem deformacao
Reservar espaço dos irmãos ao alterar flex-basis; validar largura, overflow e SVG sem transformar o conteúdo. Pintura do trilho requer confirmação por pixels, não apenas CSSOM.

## REV03 - CSSOM
Valores com var() podem preservar .7; shorthands logicos podem produzir margin-inline-start/end. Nao inferir rollback sem evento ou estado confirmado.

## GOV-01 - Aprendizado operacional
- Planejamento nao substitui implementacao.
- Executar continuamente as etapas tecnicas do escopo autorizado.
- Reutilizar consultas e validacoes ainda validas.
- Nao encerrar interacoes apenas com promessas quando houver condicoes para executar.
- Entregar resultado, codigo executavel, evidencias ou bloqueio objetivo.
- Corrigir falhas autonomamente, preservando controles e historico.
- Distinguir checkpoint, commit, push e deploy.
- DF3 permanece apenas como historico, sem novas metricas obrigatorias.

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

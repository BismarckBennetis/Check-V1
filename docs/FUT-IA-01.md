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

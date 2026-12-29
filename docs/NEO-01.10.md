# NEO-01.10 — Complementação V9

A V9 mantém o arquivo da V8 intacto. O trilho interno e o cursor usam 3 px CSS, alinhados e sem borda para não reduzir a área pintada; o invólucro de interação permanece em 10 px. O recuo de -6 px tenta compensar o recorte identificado nas versões anteriores. A confirmação de pixels no dispositivo é obrigatória: dimensões CSS isoladas não comprovam pintura.

Extrato: a largura V8 é medida antes da aplicação; flex-basis usa 70% dessa medida e margens simétricas reservam os 30% restantes, sem redistribuir os demais botões. Nenhum scaleX é aplicado ao botão, ao texto ou ao ícone. O executor compara altura, identidade tipográfica, dimensões do SVG, texto, demais geometrias, rolagem e ausência de overflow. A barra é verificada separadamente por geometria e amostragem de pixels; contraste, fundo exterior e campos seguem os contratos V8. Falha na aplicação deve restaurar V8.

Validação nesta retomada: sintaxe Node e hash da V8 conferidos; CSSOM, medição física, compatibilidade efetiva e funcionalidade permanecem pendentes de execução pelo operador. As classes e resultados anteriores não foram homologados novamente. Nenhum CHECK/E2E executado.

## REV03 - Contrato CSS
Falha registrada na coleta NEO-01.10-7b03d395-aa9a-48da-8bd3-0f683b8cf3e8: flex-basis rejeitado antes da aplicacao V9. Causa: comparacao literal exigia 0.7, enquanto a folha usa .7 e o CSSOM pode conservar a forma com var(); margin-inline tambem se expande em propriedades logicas, nao necessariamente fisicas. Correcao valida somente versao v9, seletor exato e fatores 0.7/0.15, flex e min-width esperados. Casos positivos e negativos preparados na acao contrato-v9. Tentativa de executa-los via ADB expirou; resultados ainda nao comprovados. Evidencia da falha nao confirma que V8 foi restaurada. Reteste fisico pelo operador.

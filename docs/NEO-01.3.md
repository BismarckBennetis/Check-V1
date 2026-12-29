# NEO-01.3 — Financeiro V2 experimental

A V1 física recebeu 5,5/10 e não foi aprovada esteticamente. Sua [folha original](../experiments/check-neo-01/financeiro-v1.css) permanece byte a byte igual à cópia da coleta NEO-01.2-7942b2e2-4651-478e-ab07-f223aebbebc6. A [V2](../experiments/check-neo-01/financeiro-v2.css) é uma folha separada, ainda exclusiva do cartão inicial Financeiro Mobile.

Diagnóstico com V1 ativa: título branco por seletor de ID; cartões de despesas escuros pela regra com dois IDs; campos internos com gradiente escuro do seletor longo no fim de mobile.css; fundo escuro sobreposto pelo ::before do cabeçalho. Nos gradientes/etiquetas, os ramos :is() mistos da V1 carregavam a especificidade de IDs financeiros mesmo em ramos de classe e superavam as correções rosa. O calendário real é o SVG instalado dentro de .check-finance-day-calendar.

A V2 trata essas áreas com seletores localizados: ID do título, hierarquia exata das despesas, pseudo do cabeçalho, curvas verdes e rosas separadas, etiquetas arredondadas e relevo direcional. Não há regras de layout novas. O executor seleciona automaticamente uma única conexão ADB Wi-Fi autorizada, valida o pacote test e compara as propriedades computadas, a geometria e os textos.

Validação física: 22 regras CSSOM, 16 verificações computadas, geometria preservada, V1 restaurada. A primeira aferição da sombra leu uma transição em andamento; corrigido aguardando o fim das transições de pintura do próprio cartão. Evidência: test-evidence/NEO-01.3-cdp-e6391835054e4e59b047085dde11aa09/computado.json. O comparativo do operador aplica V1 e V2 no mesmo viewport e mantém V2 experimental após sucesso. Aceite estético pendente.

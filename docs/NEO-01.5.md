# NEO-01.5 — Financeiro V4 experimental

Base: [V3](../experiments/check-neo-01/financeiro-v3.css), [NEO-01.4](./NEO-01.4.md), referência CHECK-NEO-01 e GUARD 120. As três folhas anteriores mantêm SHA-256 idêntico às cópias das respectivas coletas; evidências anteriores não foram alteradas.

A [V4](../experiments/check-neo-01/financeiro-v4.css) reforça títulos e valores com traço de 0,38 px (antes 0,22 px), sem alterar fonte ou métricas. DESPESAS mantém uma única superfície menta com raio de 14 px, brilho superior e sombra inferior; os controles internos não pintam fundos ou sombras. Os principais gradientes e os cartões rosa de atraso foram preservados.

No CDP da V3, o calendário de Contas Vencidas tinha preenchimento none, opacidade 1 e traço rgb(241, 118, 123), herdado por currentColor. A V4 escurece somente a cor que alimenta o traço, para rgb(156, 25, 51); nem pintura do interior nem desenho SVG foram modificados. Os círculos e caminhos monetários diretos dos cartões de despesas mudaram de rgb(57, 226, 124) para rgb(6, 71, 46), sem alcançar alfinetes ou indicadores semânticos. A primeira verificação de contraste do cabeçalho buscava um rótulo auxiliar ausente no DOM inicial; o alvo foi corrigido para o h3 DESPESAS real.

Na WebView física 384×776, 30 regras CSSOM; cumprido o contrato de estilos computados, geometria, conteúdo e posições de rolagem. Dos 15 pares, exemplos de mínimos por amostragem dos gradientes computados: calendário de vencidas 4,26:1; moeda 6,13:1; texto DESPESAS 9,22:1. Trata-se de estimativa sobre as superfícies computadas, não auditoria pixel a pixel. Experimento de validação restaurou V3. Evidência: test-evidence/NEO-01.5-cdp-f7559b73fa4f4c3f8660f1e71959616d.

Operador usa comparar-v4 com seleção ADB auto; captura o mesmo viewport antes/depois e mantém V4 temporariamente em caso de sucesso. Sem promover ao APK; aceite estético pendente.

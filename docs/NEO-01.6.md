# NEO-01.6 — Financeiro V5 experimental

Base [V4](../experiments/check-neo-01/financeiro-v4.css), [NEO-01.5](./NEO-01.5.md) e referência CHECK-NEO-01. V1 a V4 têm SHA-256 idênticos às respectivas coletas.

A [V5](../experiments/check-neo-01/financeiro-v5.css) suaviza realces e sombras, dá gradiente vertical aos botões e arredonda Ver Detalhes sem mudar a área de toque. Contas Vencidas recebe acabamento rosa no painel, no trilho e no cursor, com invólucro transparente. A barra vertical de Despesas usa os filhos .ci-scrollbar-trilho e .ci-scrollbar-cursor existentes, com menta rebaixada e indicador esmeralda, sem alterar eventos ou dimensões.

DESPESAS preserva o header e os controles: apenas a faixa do ::before tem 78% centralizados e raio 10 px. A primeira checagem recebeu pixels, não percentuais; a razão foi recalculada a partir das dimensões computadas. Os campos dos dois lados mantêm a mesma pintura menta clara e suas curvas. O teste CDP confirmou 39 regras, 15 pares de contraste (mínimo amostrado 4,26:1), geometria e rolagem preservadas. Dez títulos reais sem overflow; a amostra sintética de 347 px em campo de 158 px preserva a política existente de reticências, sem alteração de dados. V4 restaurada.

Evidência: test-evidence/NEO-01.6-cdp-4c0199ba86f6420f87bdf7cab14332c4/validacao-final.json. Operador exporta comparar-v5 via ADB auto; V5 fica ativa temporariamente após sucesso. Aceite estético pendente.

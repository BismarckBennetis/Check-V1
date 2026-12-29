# NEO-01.4 — Financeiro V3 experimental

Base: [V2](../experiments/check-neo-01/financeiro-v2.css), [levantamento](./NEO-01.3.md) e [mockup CHECK-NEO-01](./referencias/check-neo-01/). V1/V2 conferidas por SHA-256 contra as respectivas coletas; sem regravação das evidências anteriores.

O CDP confirmou que a V2 tinha curvas rosa, mas superfícies ainda menta: o :is() compartilhado com IDs da agenda elevava a especificidade da pintura geral dos indicadores. A V3 separa seletores menta e rosa; os dois cartões de atraso agora têm pintura, curvas, sombras e bordas no eixo rosa/vermelho. Os SVGs originais são mantidos e recebem verde escuro ou vermelho conforme o significado existente.

Na moldura, o anel interno sólido de 3 px deu lugar a luz superior esquerda, sombra inferior direita e raio mais orgânico, sem mudar a borda geométrica. O ::before de DESPESAS não pinta fundo nem sombra; o relevo fica no cabeçalho. O peso visual aumenta via traço de 0,22 px, sem trocar fonte ou alterar métricas.

Validação física ADB/CDP em 384×776: 27 regras CSSOM, 23 checagens computadas e 12 pares de contraste. Menores razões medidas: 5,11:1 em texto e ícones. O cálculo usa a tinta efetiva e amostras sRGB dos gradientes computados, não certifica contraste de todos os pixels após sobreposições/sombras. Geometria, conteúdo e posições de rolagem preservados; V2 restaurada. Evidência: test-evidence/NEO-01.4-cdp-d974969f15064adc8e804bac659f8545/validacao.txt.

O operador usa comparar-v3 com seleção ADB auto. O mesmo viewport produz os PNGs V2 e V3; em sucesso, a V3 fica ativa até recarregar/remover. Aceite estético pendente. Sem produção, recompilação, reinstalação, novos testes web ou publicação.

# CHECK-NEO-01 — Especificação visual reutilizável
Versão 1.0 | Check.ing | Mobile

## Direção aprovada
Neumorfismo claro em verde menta, com fundo verde profundo, superfícies elevadas e controles rebaixados. Referências: mockups aprovados do Financeiro e da tela inicial. Não reutilizar a direção metálica escura anterior.

## Tokens propostos (aproximações das imagens, não valores extraídos)
```css
:root {
  --neo-bg: #234b3b;
  --neo-surface: #c9dfd5;
  --neo-surface-light: #e0eee7;
  --neo-ink: #092c20;
  --neo-green: #075a39;
  --neo-green-active: #00c968;
  --neo-danger-surface: #efc4c8;
  --neo-danger: #a51e38;
  --neo-raised: -3px -3px 7px rgba(255,255,255,.65), 4px 5px 9px rgba(17,65,46,.28);
  --neo-inset: inset 3px 3px 6px rgba(17,65,46,.25), inset -3px -3px 6px rgba(255,255,255,.65);
  --neo-radius: 16px;
}
```
## Aplicação por camada
- Fundo externo: verde profundo, gradiente suave opcional, sem textura chamativa.
- Painéis principais: menta clara, gradiente discreto, relevo elevado, cantos arredondados; luz superior esquerda e sombra inferior direita.
- Cartões secundários: menta próxima à superfície principal, relevo menor; preservar detalhes curvos verdes existentes sem excesso de saturação.
- Cabeçalho: esmeralda escuro com logotipo preservado e relevo suave.
- Navegação: botões inativos menta com texto escuro; ativos e ações principais esmeralda com texto branco. Estados pressionados rebaixados.
- Calendário: células elevadas discretas, números escuros; preservar distinção semântica de datas selecionadas, especiais e com eventos.
- Financeiro: títulos e valores em verde quase preto; etiquetas esmeralda com texto branco; alertas em rosa claro com vermelho escuro; preservar significado dos ícones.
- Barras de progresso e trilhas de rolagem: efeito rebaixado; preenchimento claramente distinguível.
- Bordas: finas, luminosidade discreta; evitar contornos cromados fortes, neon excessivo e sombras pesadas.

## Restrições de implementação
Preservar estrutura, textos, valores, ícones, funcionalidades, estados, navegação e comportamento de rolagem. Escopo mobile Android/Capacitor e web mobile. Não alterar desktop. Aplicar um painel por vez. Não confundir mockup com implementação aprovada.

## Validação
Verificar contraste WCAG 2.2 AA (4,5:1 texto normal; 3:1 texto grande e indicadores/componentes quando aplicável), foco visível, estados distinguíveis sem depender apenas da cor, zoom 200%, resoluções Mobile-360/390, fluidez e ausência de cortes. Ajustar tokens conforme medições reais. Avaliar impacto e necessidade de E2E antes de CPD conforme PROT-TEST-01. Testes executados pelo operador local, salvo autorização explícita.

## Comando reutilizável
“Aplicar CHECK-NEO-01 ao painel [nome], preservando estrutura e funcionalidades. Usar as referências aprovadas, adaptar somente a camada visual e apresentar a proposta para homologação antes do CPD.”

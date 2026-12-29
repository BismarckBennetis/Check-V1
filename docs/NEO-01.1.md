# NEO-01.1 — Preparação do Financeiro Mobile

## Referências e limites

- [Especificação CHECK-NEO-01 v1.0](./referencias/check-neo-01/CHECK-NEO-01.md) e [mockup Financeiro verde e rosa](./referencias/check-neo-01/Painel%20Financeiro%20Verde%20e%20Rosa.png): cópias byte a byte dos anexos efetivos. Os nomes citados no pedido divergem: os arquivos disponíveis são o Markdown sem “(1)” e o PNG, não o WebP. Nenhum original foi alterado ou convertido.
- Alvo: cartão inicial Financeiro no app de teste, Mobile-360 e Mobile-390. Não incluir Financeiro de Meus Planos, diálogos, calendário, cabeçalho global, navegação, demais cartões, Desktop ou app pessoal.
- A fidelidade é visual, não estrutural: não reproduzir status/navigation bars do Android, valores de exemplo, remoção de Comprovantes, mudanças de rótulos ou ordem de ações mostradas no mockup.

## Mapa para a próxima etapa

| Área | Seletores atuais | Direção visual |
| --- | --- | --- |
| Superfície e cabeçalho | [`.grade-cards > .card-financeiro`, `.financeiro-cabecalho`, `.financeiro-identificacao`, `.botao-detalhes`](../index.html#L1176) | Fundo profundo somente dentro do Financeiro experimental; menta elevada, tinta verde escura e detalhe esmeralda. |
| Progresso | [`.financeiro-progresso-trilho`, `.financeiro-progresso-preenchimento`, `.financeiro-progresso-percentual`](../index.html#L1187) | Trilho rebaixado e preenchimento legível, inclusive em 0%; não alterar largura calculada nem ARIA. |
| Indicadores | [`.financeiro-indicadores`, `.financeiro-renda`, `.financeiro-indicador-prioritaria`, `.financeiro-indicador-pago`, `.financeiro-indicador-atrasadas`, `.financeiro-indicador-valor-atrasado`](../index.html#L1207) | Superfícies menta, etiquetas esmeralda e alertas rosa com tinta vermelha escura; reutilizar curvas e ícones. |
| Ações | [`.financeiro-acoes`, `.botao-comprovantes`, `.botao-extrato`, `.botao-nova-despesa`](../index.html#L1494) | Gradiente esmeralda, branco legível e relevo; preservar as três ações, o toque e o foco. |
| Despesas e vencidas | [`#container-agenda-financeiro-hoje`, `#agenda-financeiro-hoje`, `#lista-financeiro-hoje`](../index.html#L1865), [`.financeiro-vencidas`, `#lista-financeiro-vencidas`](../index.html#L1596) | Despesas menta e vencidas rosa; trilhos distintos e cartões elevados. Cobrir [itens vazios e preenchidos](../financeiro/renderizadores.js#L471), etiquetas, campos extras e controles de rolagem. |

## Isolamento e conflitos

Proposta, ainda não aplicada: marcador transitório `data-check-neo="financeiro"` apenas no cartão direto de `.grade-cards` e stylesheet de autoria separado, editado no DevTools e limitado por `@media (max-width: 652px)` mais o marcador. Tokens só no cartão; nenhuma regra em `:root` ou `body`, nenhum armazenamento, script de produção, mudança na CSP ou override persistente. Remover marcador e folha ou recarregar a WebView encerra a experiência futura. Nesta etapa, DevTools somente para inspeção, sem aplicar marcador nem CSS.

- Cascata: [tema escuro](../tema-dark.css#L399), gradientes no fim de [mobile.css](../mobile.css#L14724), estilos compartilhados e ações de alta especificidade. Revisar `background-image` além de `background-color`; inspecionar pseudo-elementos, foco e estados pressionado/desabilitado. Não usar substituição global de classes compartilhadas nem `!important` indiscriminado.
- Contraste nominal sRGB, sem gradientes: tinta/menta 10,77:1; branco/esmeralda 8,30:1; vermelho escuro/rosa 4,71:1; branco/verde ativo 2,20:1 (não usar essa última dupla para texto e confirmar contraste do verde ativo com o trilho). Validar a pior região real, foco e componentes; não transmitir estado só pela cor.
- Responsividade/funcionalidade: preservar grid, área de toque, fluxo, rolagem, snap, ordem/visibilidade de ações e renderizadores. Conferir futuramente nos dois viewports e zoom 200%: títulos longos, valores extensos, vazio/preenchido, sombras e etiquetas sem corte. Não tocar em `check-inicio-pendente`, animações do logo ou carregamento VIS-02.

## Ambiente remoto

Reutilizar ADB Wi-Fi e o socket DevTools já usado na [homologação VIS-02](./AUT-AND-01-EXECUTOR.md): PID exclusivo de `com.checking.app.test`, forward para porta dinâmica local e alvo único de `https://localhost/`. A [configuração existente](../capacitor.config.json) carrega o app empacotado e não define servidor remoto de live reload. A inspeção CDP dispensa build; numa etapa autorizada, a folha temporária poderá ser ajustada no contexto atual sem reinstalação. Não alterar `server.url` nem habilitar depuração via mudança no APK. Se o socket não estiver disponível, registrar bloqueio.

Aceite desta etapa: referências preservadas, mapa e riscos registrados, procedimento entregue; implementação e homologação visual ficam pendentes de autorização separada.

# NEO-01.2 — Financeiro V1 experimental

Fonte visual: [levantamento NEO-01.1](./NEO-01.1.md) e [referências originais](./referencias/check-neo-01/). O [CSS Financeiro V1](../experiments/check-neo-01/financeiro-v1.css) fica fora dos assets do aplicativo. Reutiliza dimensões, ícones, rótulos e ações do cartão existente; a moldura verde profunda, o menta, o esmeralda e o rosa são aplicados apenas dentro do cartão.

O [executor Android](../scripts/android/neo-financeiro.cjs) conecta por PID do pacote test, abre um forward temporário e valida a folha via CSSOM sob media query Mobile e marcador no cartão. Não carrega recursos externos, altera a CSP, grava preferências ou muda código do aplicativo. Antes de aceitar aplicação/atualização, compara dimensões e rolagem do cartão, listas e controles, além do conteúdo textual; uma divergência reverte a alteração. A comparação captura o viewport corrente da WebView, não uma simulação de outro tamanho nem uma captura das barras nativas do Android.

Operações: `inspecionar` valida sem aplicar; `comparar` exige estado original e gera os PNGs antes/depois, CSS utilizado e JSON; `aplicar` inicia a V1; `atualizar` relê a folha local sem recompilar; `remover` retira exclusivamente a folha e o marcador próprios. Recarregar a WebView também desfaz a sessão; desligar o forward por si só não remove o CSS. Os ajustes futuros devem continuar limitados às propriedades de pintura.

Critérios pendentes de aceite: fidelidade, contraste efetivo por estado, foco, ausência de cortes e legibilidade no aparelho. A aplicação experimental não homologa estética nem autoriza integração no APK. VIS-02 e produção permanecem intactas.

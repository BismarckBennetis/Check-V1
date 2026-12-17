# MOB-02 — Rolagem vertical universal

Implementação em `feat/android-apk`, pendente de execução e homologação do proprietário. PROT-MOBILE-01: exclusivamente 360×800 e 390×844. Nenhum teste, check, sincronização ou build executado nesta etapa; nenhum commit/push/merge/deploy.

## Causas e solução localizada

- `overscroll-behavior: contain` interrompia a continuidade vertical nas listas de Rotina, Financeiro/Hoje, Compromisso/Lembrete e painéis de Meus Planos. Sobrescrita somente do eixo vertical para `auto`; overflow, alturas, recortes e eixo horizontal preservados.
- Extensões transparentes das barras personalizadas usavam `touch-action: none`, interceptando áreas vizinhas. Agora essas extensões não participam do hit-test; o trilho visível continua funcional, sem alteração visual.
- Barras horizontais capturavam o ponteiro e deslocavam a lista no início do toque, antes de conhecer o eixo. Agora permitem pan vertical nativo, capturando apenas após intenção horizontal de 8px; toque curto no trilho e mouse preservados.
- Proteção contra clique residual, antes localizada na Rotina, complementada nas superfícies do app com observadores passivos de ponteiro e captura de click somente após arraste/cancelamento do mesmo gesto. Sem listeners de toque ou cancelamento de pointermove; teclado e novo toque não são bloqueados.
- Diálogos mantêm contenção para não rolar o fundo. AND-01.2 e seus arquivos/handlers não foram alterados. Sem conteúdo excedente não há deslocamento artificial; barras verticais visíveis continuam controlando suas listas.

## Execução exclusiva pelo operador — PowerShell

Os comandos abaixo **não foram executados**. Usar uma nova pasta por execução, inclusive em tentativas inconclusivas. O check inclui todos os testes Node; executar antes de homologar JavaScript de produção.

```powershell
$evidencia = Join-Path 'test-evidence' ('mob-02-' + [guid]::NewGuid().ToString())
New-Item -ItemType Directory -Path $evidencia -ErrorAction Stop | Out-Null
npm.cmd run check *> (Join-Path $evidencia 'check.log')
if ($LASTEXITCODE -ne 0) { throw 'Check reprovado; preservar log e interromper homologacao.' }
$env:PLAYWRIGHT_JSON_OUTPUT_FILE = Join-Path $evidencia 'resultado.json'
try {
    npx.cmd playwright test tests/e2e/mobile-scroll.spec.cjs --project=Mobile-360 --project=Mobile-390 --output=(Join-Path $evidencia 'artefatos') --reporter=list,json
    if ($LASTEXITCODE -ne 0) { throw 'MOB-02 reprovado ou inconclusivo; preservar todas as evidencias.' }
} finally {
    Remove-Item Env:PLAYWRIGHT_JSON_OUTPUT_FILE -ErrorAction SilentlyContinue
}
```

O teste de gesto nativo usa fixture temporária com overflow garantido; não equivale à homologação de todas as superfícies reais. Os demais casos verificam os cinco formulários/painéis, barras e clique residual. Nenhum snapshot aprovado é atualizado.

## Homologação manual obrigatória

Em ambas as resoluções, em Financeiro, Estudo, Rotina, Compromisso, Lembrete, Calendário e Meus Planos: iniciar gestos ascendentes/descendentes sobre textos, cartões, cabeçalhos, espaços vazios, controles e proximidades das barras; conferir rolagem externa e listas internas com e sem overflow, inclusive em seus limites. Validar também formulários, diálogos aninhados e menu.

Conferir carrossel, listas horizontais, barras por toque/arraste, seletores, botões, campos e teclado; nenhum arraste deve abrir, salvar, excluir ou concluir atividade. Validar deslocamento diagonal e retorno do Android/AND-01.2. Não considerar aprovado enquanto houver regressão; preservar evidências anteriores e incluir `test-evidence/` nos backups. Capturas exportadas manualmente, se necessárias, em Downloads.

## DF3 — nova linha de base

Pré/pós X/Y/Z, capacidade/contexto, modelo/effort efetivamente confirmado, consumo observado 5h/semanal, crescimento líquido, logs em bytes e retrabalho quantitativo: indisponíveis. Nenhuma troca de modelo presumida. INPUT/OUTPUT visível/proporção: indisponíveis, sem medição/tokenizador; não inferir faturamento. Zero problemas homologados nesta etapa; implementação aguarda operador. Fontes históricas preservadas.

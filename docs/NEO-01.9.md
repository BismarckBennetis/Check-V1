# NEO-01.9 — Registro recuperado da V8

O [comparativo](../test-evidence/NEO-01.9-b4a7e0d631df499cbef2c3270f9d2e9a/comparacao.json) registra fundo RGB 35/75/59 em seis pontos, cursor pintado 4,27 px CSS, controle 10 px e delta zero nos campos amostrados. Não confundir verificação automatizada com aceite visual. A folha local tem SHA-256 CB4F439BE0077D39FEEEF2721283FD3A9FC58509B6F531A52D52DC091B20C1FB, idêntico à cópia da coleta. Evidências preservadas.

## Incorporação oficial — homologação no APK pendente

A V8 local foi [preservada byte a byte](../test-evidence/NEO-V8-referencia-6f2382028caf4f65ba98fcd594ab29ce/financeiro-v8.css), SHA-256 `C2A0177E0F20B77C57E790AC8E20FAE1BD670A9F79144E43F7D039C752C67D78`. Contra a coleta histórica, só mudam as larguras declaradas do trilho e do cursor, agora 10 px. ADB não listou aparelho, portanto a folha efetivamente ativa e a largura pintada não foram confirmadas nesta sessão. O código oficial restringe a V8 ao Financeiro Mobile e reserva no Extrato a largura original, com 70% para o botão e 15% de cada lado. Não modifica a altura, eventos ou dados.

## CHECK e E2E — PowerShell, na raiz do projeto

```powershell
$ErrorActionPreference = 'Stop'
$evid = Join-Path (Resolve-Path .) ('test-evidence/NEO-V8-apk-' + [guid]::NewGuid().ToString('N'))
New-Item -ItemType Directory -Path $evid | Out-Null
npm.cmd run check
if ($LASTEXITCODE -ne 0) { throw 'CHECK falhou' }
$env:PLAYWRIGHT_JSON_OUTPUT_NAME = Join-Path $evid 'e2e.json'
try {
    npx.cmd playwright test financeiro-cartoes.spec.cjs extrato-acessos.spec.cjs mobile-scroll.spec.cjs --project=Mobile-360 --project=Mobile-390 --output (Join-Path $evid 'artefatos') --reporter=json
    if ($LASTEXITCODE -ne 0) { throw 'E2E falhou' }
} finally {
    Remove-Item Env:PLAYWRIGHT_JSON_OUTPUT_NAME
}
```

## Comparação, build e instalação

Antes de atualizar: com o Check.ing Test exibindo o desenho aprovado, use **chrome://inspect → Inspect** para abrir somente a WebView de homologação. No Console, execute a expressão abaixo e salve o objeto em `aprovado.json` na pasta de evidências. Preserve uma captura aprovada com a mesma data, posição da barra e conteúdo que serão usados após a instalação. Não reinicie antes de guardar essa referência.

```javascript
copy(JSON.stringify({
  viewport: [innerWidth, innerHeight],
  injecao: document.getElementById("check-neo-financeiro-v1")?.textContent ?? null,
  fundo: getComputedStyle(document.body).backgroundColor,
  medidas: ["#barra-vertical-financeiro-hoje .ci-scrollbar-trilho",
    "#barra-vertical-financeiro-hoje .ci-scrollbar-cursor",
    ".card-financeiro .financeiro-acoes > .botao-comprovantes:not(.botao-extrato)"].map(seletor => {
      const el = document.querySelector(seletor);
      if (!el) return { seletor, ausente: true };
      const {width, height} = el.getBoundingClientRect();
      const {background, boxShadow, color} = getComputedStyle(el);
      return {seletor, width, height, background, boxShadow, color};
    })
}, null, 2))
```

```powershell
adb devices -l
$serial = Read-Host 'Serial ADB do aparelho de homologacao listado como device'
if ($serial -notmatch '^[A-Za-z0-9_.:\[\]-]+$') { throw 'Serial invalido' }
if ((adb -s $serial get-state) -ne 'device') { throw 'Aparelho indisponivel' }
$pacote = 'com.checking.app.test'
if ((adb -s $serial shell getprop ro.product.model) -ne 'SM-M556B') { throw 'Modelo diferente do aparelho de homologacao' }
if ((adb -s $serial shell pm path $pacote) -notmatch '^package:') { throw 'Check.ing Test nao instalado; interromper' }
if (!(Test-Path (Join-Path $evid 'aprovado.json'))) { throw 'Preserve a referencia aprovada antes de atualizar' }
npm.cmd run android:sync
if ($LASTEXITCODE -ne 0) { throw 'Sincronizacao falhou' }
Push-Location android
try {
    .\gradlew.bat :app:assembleHomologacaoDebug
    if ($LASTEXITCODE -ne 0) { throw 'Build falhou' }
} finally { Pop-Location }
$apk = Resolve-Path 'android/app/build/outputs/apk/homologacao/debug/app-homologacao-debug.apk'
Get-FileHash $apk | ConvertTo-Json | Set-Content (Join-Path $evid 'apk-sha256.json')
adb -s $serial install -r $apk.Path
if ($LASTEXITCODE -ne 0) { throw 'Atualizacao rejeitada: nao desinstalar nem limpar dados' }
adb -s $serial shell am start -n "$pacote/com.checking.app.MainActivity"
if ($LASTEXITCODE -ne 0) { throw 'Abertura falhou' }
```

Compare com a referência no mesmo estado: cores, relevos, sombras, contraste, alinhamento, trilho/cursor e largura/altura do Extrato. Confira rolagem e abertura/retorno do Extrato. Repita a leitura DevTools, salve em `instalado.json` e confirme `injecao: null`. Recarregue pelo DevTools e repita a comparação. Depois execute:

```powershell
adb -s $serial shell am force-stop $pacote
if ($LASTEXITCODE -ne 0) { throw 'Fechamento falhou' }
adb -s $serial shell am start -n "$pacote/com.checking.app.MainActivity"
if ($LASTEXITCODE -ne 0) { throw 'Reabertura falhou' }
```

Após reabrir, salve a leitura em `reiniciado.json`; compare visualmente e confirme novamente que não há injeção. Registre cada divergência ou ausência de medida antes de declarar homologação.


## NEO-V8-HOMOLOGACAO-DEFINITIVA-20261228

- Status: DEFINITIVAMENTE HOMOLOGADA.
- Data da homologacao: 28/12/2026.
- Aprovacao expressa pelo proprietario.
- Referencia visual oficial Mobile: NEO V8.
- Implementacao permanente no codigo oficial.
- CHECK: 593/593 aprovados.
- E2E Mobile: 20/20 aprovados.
- Build Android: aprovado.
- Instalacao no Check.ing Test: aprovada.
- Homologacao fisica: 7/7 criterios aprovados.
- Persistencia apos reinicio: aprovada.
- Evidencia: test-evidence/NEO-V8-instalacao-20261228-230828051.

### Criterios homologados

1. Cores, gradientes e contrastes.
2. Sombras e efeitos neumorficos.
3. Trilho e cursor.
4. Dimensionamento do Extrato.
5. Altura, fonte e icone do Extrato.
6. Rolagem e funcionalidades.
7. Persistencia visual apos reinicio.

### Continuidade

- NEO V8 encerrada no escopo tecnico e visual.
- Preservar o design como referencia oficial.
- Preservar arquivos experimentais e evidencias.
- Nao reabrir sem necessidade identificada.
- KISS permanece vigente.
- PROT-GUARD-01 permanece descontinuado.
- DF3 permanece descontinuado.
- Nenhuma V9 autorizada nesta etapa.
- Proximo passo: commit e push seletivos,
  mediante autorizacao do proprietario.
- Deploy nao autorizado.

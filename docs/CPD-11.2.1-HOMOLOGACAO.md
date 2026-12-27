# CPD-11.2.1 — Homologação pendente

Estados: Aprovado, Reprovado, Pendente ou Bloqueado. Progresso inicial: 0/8 executados; 8 pendentes. Executar cada critério em Android e Web Mobile, 360×800 e 390×844, usando exclusivamente dados fictícios descartáveis.

<details><summary>1. Escolha e cancelamento — 0/3 executados</summary>

| ID | Local e pré-condição | Ação do operador | Resultado esperado | Estado / observações |
|---|---|---|---|---|
| H01 | Meus Planos > Financeiro; parcela pendente identificada | Acionar Excluir | Diálogo nomeado oferece somente esta, todas pendentes e Cancelar; controles legíveis, sem corte ou rolagem horizontal. | Pendente |
| H02 | Mesmo diálogo; acionador visível | Cancelar e repetir com Voltar Android ou Escape web | Fecha sem alterar dados; foco retorna ao acionador. | Pendente |
| H03 | Mesmo diálogo; série com duas pendentes | Escolher todas e cancelar confirmação | Quantidade 2 é informada; cancelamento não grava nem remove parcelas. | Pendente |

</details>

<details><summary>2. Exclusão e preservação — 0/3 executados</summary>

| ID | Local e pré-condição | Ação do operador | Resultado esperado | Estado / observações |
|---|---|---|---|---|
| H04 | Meus Planos; série com três parcelas | Excluir somente uma e recarregar | Apenas a escolhida desaparece; demais mantêm numeração original e indicadores refletem o resultado. | Pendente |
| H05 | Início > contas vencidas; série com pendentes e paga com comprovante, outro grupo e receita | Escolher todas, conferir quantidade e confirmar; recarregar | Somente pendentes confirmadas desaparecem; paga, comprovante, outra série e receita permanecem; indicadores atualizam. | Pendente |
| H06 | Meus Planos; despesa avulsa e parcelado legado sem grupo | Solicitar exclusão e cancelar | Confirmação anterior permanece, sem diálogo de seleção nem alteração dos dados. | Pendente |

</details>

<details><summary>3. Integridade e acessibilidade — 0/2 executados</summary>

| ID | Local e pré-condição | Ação do operador | Resultado esperado | Estado / observações |
|---|---|---|---|---|
| H07 | Confirmação coletiva aberta com conjunto conhecido; ambiente fictício de teste | Alterar a situação ou composição da série antes de confirmar | Operação é cancelada, informa nova confirmação; nenhuma exclusão adicional ocorre. | Pendente |
| H08 | Diálogo aberto; navegação por teclado/leitor disponível | Percorrer controles e cancelar; repetir confirmação | Título e descrição são anunciáveis, foco permanece no diálogo e retorna a controle disponível ao fechar. | Pendente |

</details>

Execução automatizada exclusivamente pelo operador, no PowerShell, a partir da raiz do projeto; cada bloco cria diretório exclusivo e preserva evidências. Não atualizar snapshots.

```powershell
$cpd11Dir = Join-Path (Get-Location) ('test-evidence/CPD-11.2.1-direcionado-' + (Get-Date -Format 'yyyyMMdd-HHmmssfff'))
New-Item -ItemType Directory -Path $cpd11Dir -ErrorAction Stop | Out-Null
npm.cmd run check 2>&1 | Tee-Object -FilePath (Join-Path $cpd11Dir 'check.log')
$cpd11CheckExit = $LASTEXITCODE
if ($cpd11CheckExit -ne 0) { Write-Host "CHECK falhou: $cpd11CheckExit. Interrompido."; return }
$env:PLAYWRIGHT_JSON_OUTPUT_NAME = Join-Path $cpd11Dir 'resultado.json'
npx.cmd playwright test tests/e2e/financeiro-exclusao-parcelas.spec.cjs --project=Mobile-360 --project=Mobile-390 --reporter=list,json --output (Join-Path $cpd11Dir 'artefatos') 2>&1 | Tee-Object -FilePath (Join-Path $cpd11Dir 'playwright.log')
Write-Host "EXIT CODE: $LASTEXITCODE | Evidências: $cpd11Dir"
Remove-Item Env:PLAYWRIGHT_JSON_OUTPUT_NAME
```

Após análise dos resultados e autorização da etapa de regressão, executar E2E integral antes do CPD:

```powershell
$cpd11Integral = Join-Path (Get-Location) ('test-evidence/CPD-11.2.1-integral-' + (Get-Date -Format 'yyyyMMdd-HHmmssfff'))
New-Item -ItemType Directory -Path $cpd11Integral -ErrorAction Stop | Out-Null
$env:PLAYWRIGHT_JSON_OUTPUT_NAME = Join-Path $cpd11Integral 'resultado.json'
npx.cmd playwright test --project=Mobile-360 --project=Mobile-390 --reporter=list,json --output (Join-Path $cpd11Integral 'artefatos') 2>&1 | Tee-Object -FilePath (Join-Path $cpd11Integral 'playwright.log')
Write-Host "EXIT CODE: $LASTEXITCODE | Evidências: $cpd11Integral"
Remove-Item Env:PLAYWRIGHT_JSON_OUTPUT_NAME
```

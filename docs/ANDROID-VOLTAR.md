# AND-01.2 — Voltar nativo do Android

Implementação autorizada em `feat/android-apk`; homologação visual/funcional pendente. PROT-MOBILE-01: somente 360×800 e 390×844. Sem commit, push, merge, deploy, Playwright ou CPD.

## Prioridade (uma ação por acionamento)

IME, seletores Android e confirmações do WebView permanecem sob controle nativo. Quando `backButton` chega ao JavaScript:

1. Cancelar somente o diálogo superior, pela ordem de abertura. Parcelas voltam à despesa; despesas usam o botão Cancelar; receitas usam `closeForm`; demais diálogos preservam `cancel`/`close` e `preventDefault`.
2. Cancelar eventual formulário visível não modal com `closeForm`.
3. Recolher menu lateral pelo handler existente.
4. Voltar de Meus Planos à principal pelo handler do logo, limpando a página persistida; não percorrer abas ou filtros.
5. Abrir “Fechar o aplicativo?” / “Deseja encerrar o Check.ing agora?”. Cancelar e Voltar fecham só a confirmação. Somente Fechar chama `App.exitApp()`, bloqueando toques duplicados.

Política de dados preservada: Cancelar descarta preenchimento conforme os handlers atuais; sem salvamento automático nem nova confirmação de descarte. Registros salvos não são desfeitos. O plugin encerra a Activity (`finish()`), não força a morte do processo Android.

## Arquitetura mínima

- [android-back.js](../android-back.js): um listener `backButton`, inicialização idempotente e exclusiva do Android nativo. Sem listener Cordova `backbutton`, Escape, `popstate` ou histórico artificial. Um observador de `open` mantém a ordem dos diálogos reutilizados.
- [mobile.js](../mobile.js): compartilha os handlers existentes. [index.html](../index.html): carrega o adaptador após a interface.
- [android-back.css](../android-back.css): carregado somente no Android, com acabamento baseado no diálogo de receita mensal e título branco.
- `@capacitor/app` 8.1.2 exige core >=8.0.0; projeto usa core/android 8.7.1. Utiliza `Capacitor.Plugins.App`, exportado pelo bridge Android, sem bundler ou script remoto.
- [preparar-android.cjs](../scripts/preparar-android.cjs): lista explícita de recursos públicos copiados para `www`, sem testes, dados de usuário ou evidências; `npm.cmd run android:sync` prepara e sincroniza assets e plugin. Não editar assets gerados manualmente.

## Gerar APK — PowerShell na raiz

Pré-requisitos: dependências instaladas, JDK 21 e Android SDK configurados conforme o projeto.

```powershell
npm.cmd run android:sync
Push-Location android
try { .\gradlew.bat assembleDebug } finally { Pop-Location }
$apkDestino = Join-Path ([Environment]::GetFolderPath('UserProfile')) ('Downloads/Check.ing-AND-01.2-' + (Get-Date -Format 'yyyyMMdd-HHmmss') + '.apk')
Copy-Item -LiteralPath android/app/build/outputs/apk/debug/app-debug.apk -Destination $apkDestino
```

APK não compilado/instalado nesta etapa. Validar em aparelho/perfil de teste ou atualizar com assinatura compatível, sem desinstalar/limpar dados do aplicativo de uso.

## Homologação do proprietário — ambas as dimensões

- Botão e gesto: teclado de texto/número deve consumir primeiro o retorno sem fechar formulário. Repetir com seletores de data/arquivo e confirmações de exclusão/duplicidade, preservando o estado inferior.
- Cadastro/edição dos cinco módulos e receita: Voltar equivale a Cancelar, preserva salvos, não grava/exclui nada e permite reabrir corretamente. Conferir foco e dados temporários conforme o cancelamento existente.
- Parcelas sobre despesa: primeiro retorno cancela parcelas/restaura tipo; segundo cancela despesa. Reabrir diálogos em ordem diferente da DOM: só o superior deve fechar.
- Agendas, escolha de receita e diálogos de leitura; menu sobre Meus Planos fecha antes de voltar à principal; painel selecionado permanece preservado.
- Raiz: centralização, backdrop escuro, contorno/ícones esmeralda, título branco, botões, fonte ampliada, foco inicial Cancelar. Cancelar/Voltar não encerram; Fechar encerra; reabrir preserva registros.
- Retornos rápidos e retomadas: nenhuma ação duplicada ou saída sob formulário. Não gerar capturas desnecessárias.

Riscos residuais: versões Android/WebView podem diferir no consumo de Voltar por IME/seletores; build exige assets sincronizados. Node não homologa o comportamento nativo nem o visual. Web/desktop não recebem listener/modal/CSS Android; sem testes desktop.

## Evidências

[Execução exclusiva](../test-evidence/and-01-2-2fd7161a-4808-4ee6-9951-fd12eda064d9/): 10/10 [testes direcionados](../tests/android-back.test.cjs); check obrigatório 368/368; sincronização Android concluída. Primeira tentativa de sync falhou no sandbox (`uv_os_get_passwd`); log preservado e repetição aprovada fora dele. Sem E2E nem homologação em dispositivo.

[Validacao final apos refinamento do bloqueio de saida duplicada](../test-evidence/and-01-2-final-5ea128ae-1fd9-4310-9e95-625ac3c0d07a/resumo-final.json): check 368/368, plugin sincronizado e assets Android iguais as fontes. Resultados iniciais preservados.

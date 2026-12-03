# Check — versão mobile (Check-V2)

O Check é entregue nesta pasta como uma aplicação web de interface mobile, composta por HTML, CSS e JavaScript sem etapa de compilação. Esta versão mantém a arquitetura funcional existente e aplica uma correção controlada na altura dos cinco painéis, acrescenta testes automatizados e organiza materiais históricos fora da raiz.

## Executar localmente

Sirva esta pasta por HTTP e abra o endereço local no navegador do celular ou no modo de dispositivo móvel do navegador:

```bash
python -m http.server 8080
```

Acesse `http://localhost:8080`. Para testar em um celular conectado à mesma rede, use o endereço IP local do computador no lugar de `localhost`.

Não abra `index.html` diretamente por `file://`: servir por HTTP evita diferenças de comportamento relacionadas à origem e ao armazenamento do navegador.

## Verificações automatizadas

É necessário Node.js 18 ou superior. Na raiz do projeto:

```bash
npm run check
```

O comando verifica a sintaxe dos dois JavaScripts ativos e executa os testes com o runner nativo `node:test`. Não há dependências npm de runtime nem processo de build.

## Estrutura

```text
Check-V2/
├── index.html             # Estrutura e conteúdo da interface
├── script.js              # Dados, módulos e calendário
├── mobile.js              # Navegação e interações mobile
├── style.css              # Estilos-base e estrutura visual
├── tema-dark.css          # Tema visual escuro
├── mobile.css             # Regras responsivas e carrossel mobile
├── imagens/               # Logo e ícones usados pela interface
├── tests/                 # Testes automatizados locais
├── docs/                  # Arquitetura, auditoria e roteiro manual
├── historico/             # Auditorias, backups e configuração antiga
├── package.json           # Comandos de verificação
└── LICENSE
```

## Dados e privacidade

Os registros são mantidos no `localStorage` do navegador, separados por módulo. Nesta versão do código não há backend, conta, sincronização entre dispositivos ou cópia de segurança remota. Limpar os dados do navegador pode apagar os registros; exportação/importação e sincronização não foram adicionadas nesta atualização.

## Escopo desta atualização

A Check-V2 preserva a estrutura atual. Não divide os arquivos JavaScript em módulos nem muda o esquema persistido, porque essas alterações ampliariam o risco de regressão sem uma suíte completa de testes de interface. Consulte `docs/AUDITORIA-CHECK-V2.md` e `docs/ARQUITETURA.md` para detalhes, riscos e itens ainda pendentes de validação manual em aparelhos reais.

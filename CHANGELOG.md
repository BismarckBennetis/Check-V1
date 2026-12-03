# Histórico de alterações

## Check-V2 — 2026-12-03

- Corrigida a regra efetiva mobile que anulava a altura dos cinco painéis com `height: auto !important`.
- Padronizadas `height`, `min-height` e `max-height` em 720px para Financeiro, Estudo, Rotina, Compromisso e Lembrete na faixa mobile.
- Mantida a largura dos cartões em 100% do carrossel, com `flex: 0 0 100%`; removida a exceção que usava 720px como largura flexível do Financeiro.
- Removido fechamento de chave excedente em `mobile.css`, corrigido comentário duplicado e eliminada repetição de seletores.
- Criados testes automatizados com `node:test` para integridade do projeto e CRUD/validação da camada real `CheckData`.
- Organizados backups CSS, auditorias antigas e configuração do Live Server em `historico/`.
- Criada documentação de arquitetura, auditoria, execução e roteiro de validação manual mobile.
- Mantido o esquema local versão 1 e a lógica dos cinco módulos, sem alteração de formato de dados.

## Escopo não incluído

- Não foi criado backend, login, sincronização ou backup em nuvem.
- Não foi criado pacote APK ou integração com Capacitor/Cordova.
- Não foram reescritos ou divididos os controladores JavaScript.
- Não foi alterado o design dos módulos além da correção da altura/largura dos cinco painéis.

## Check-V2 — cartões vazios da agenda Financeiro

- Substituído o aviso genérico da lista `#lista-financeiro-hoje` por até três cartões-modelo vazios com os quatro rótulos e os ícones originais.
- Os espaços-modelo são apenas elementos de interface; não são gravados no `CheckData`.
- Quando existem menos de três despesas para o dia selecionado, os cartões vazios completam as três posições. Despesas reais continuam a ser renderizadas pelo fluxo existente.
- Reativada a rolagem vertical interna e a barra verde independente da agenda financeira em mobile, sem reativar as barras dos outros painéis.
- Mantida a lógica de cadastro, edição, pagamento, prioridade e persistência existente.


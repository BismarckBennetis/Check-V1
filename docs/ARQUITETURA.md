# Arquitetura atual do Check mobile

## 1. Visão geral

A aplicação é uma interface web mobile estática. O navegador carrega `index.html`, aplica as três folhas de estilo na ordem declarada e executa `script.js` antes de `mobile.js`, ambos no fim do `body`.

Fluxo de carregamento:

1. `index.html` declara viewport, ícones, fontes, estrutura dos painéis e dos formulários.
2. Pequenos scripts no `head` restauram, antes da primeira renderização, a página ativa e o índice do painel salvo.
3. `style.css` aplica estilos e estrutura-base.
4. `tema-dark.css` aplica o tema visual escuro.
5. `mobile.css` aplica o carrossel e as adaptações mobile; algumas regras finais fora de `@layer` são intencionais para prevalecer sobre regras-base anteriores.
6. `script.js` registra utilitários, armazenamento, controladores dos módulos e calendário.
7. `mobile.js` registra menu, página “Meus Planos”, abas, animações e comportamento do carrossel.

A ordem dos arquivos é uma dependência: os módulos em `script.js` usam objetos globais criados anteriormente no mesmo arquivo; `mobile.js` pressupõe que o HTML e os controladores principais já existam.

## 2. Camada de dados — `CheckData`

A camada é criada pelo bloco `configurarArmazenamentoCheck` de `script.js` e expõe `window.CheckData` como objeto congelado.

API pública:

- `listar(modulo)` — lê e valida os registros do módulo.
- `adicionar(modulo, dados)` — normaliza, identifica e persiste um registro.
- `atualizar(modulo, id, dados)` — atualiza um registro preservando seu identificador e data de criação.
- `remover(modulo, id)` — remove pelo identificador.
- `obterMetadado(modulo, chave)` e `definirMetadado(modulo, chave, valor)` — leem e gravam estado auxiliar do módulo.
- `modulos` — lista dos cinco módulos suportados.
- `versaoEsquema` — versão 1.

Chaves persistidas: `check:dados:<modulo>`. Cada chave armazena um envelope com `versaoEsquema`, `modulo`, `atualizadoEm`, `metadados` e `registros`.

Após uma alteração, a camada emite o evento `check:dados-alterados` em `window`, com o módulo no campo `detail.modulo`. Os controladores usam esse evento para atualizar seus resumos e listas.

A camada valida tipos, campos obrigatórios, datas reais no formato `AAAA-MM-DD`, horários, valores monetários em centavos, opções de cada módulo e o formato dos comprovantes. Dados JSON corrompidos geram erro e não são substituídos silenciosamente.

### Limites da persistência atual

- O armazenamento é local ao navegador e à origem; não sincroniza entre aparelhos.
- Não há backend ou autenticação nesta pasta.
- O esquema atual é versão 1. O código aceita envelopes com versão 0 ou 1, mas esta auditoria não encontrou uma rotina geral de migração de dados.
- Comprovantes são serializados em data URL base64 dentro do mesmo envelope local; isso consome espaço do armazenamento do navegador.
- A aplicação não implementa exportação nem restauração geral de backup.

## 3. Camada de aplicação — `CheckApp`

O controlador Financeiro inicializa `window.CheckApp` e fornece elementos compartilhados usados pelos outros módulos. Entre os recursos expostos estão:

- fábrica compartilhada de painéis e formulários (`criarPainel`);
- construção de botões e elementos;
- limpeza de conteúdo dinâmico;
- formatação de datas e moeda;
- seleção de mês;
- estados vazios mobile;
- registro dos controladores individuais;
- abertura de “Meus Planos” e criação de plano a partir de uma data.

Os demais módulos são funções autoexecutáveis independentes, mas acopladas ao contrato de `CheckApp` e `CheckData`. Cada módulo registra seu controlador, renderiza a interface e reage ao evento global de dados alterados.

## 4. Módulos funcionais

| Módulo | Dados principais | Responsabilidade visível no código |
|---|---|---|
| Financeiro | receita, despesa e conta; valor em centavos; data; pagamento; prioridade; comprovante | Formulários e listas financeiras, resumo do painel inicial, vencimentos, comprovantes e ações de pagamento/prioridade. |
| Estudo | assunto e atividade; assunto relacionado; início e prazo; horário; horas diárias; dias da semana; conclusão e prioridade | Cadastro e acompanhamento de assuntos/atividades, períodos e resumo de progresso. |
| Rotina | título; data; horário; período manhã/tarde/noite; conclusão | Atividades diárias, agrupamento por período e confirmações auxiliares persistidas como metadados. |
| Compromisso | título; data; horário; local; conclusão; prioridade | Compromissos por data e período de visualização, com agenda e pendências. |
| Lembrete | título; data; horário; conclusão | Lembretes por data, próximos itens e indicador de progresso. |

Os campos acima resumem a normalização efetivamente feita por `CheckData`; não substituem as opções completas dos formulários.

## 5. Calendário

O controlador `configurarCalendarioCheck` percorre os módulos publicados por `CheckData`, combina os registros e os associa a datas. O calendário destaca dias com registros e permite abrir o módulo correspondente ou iniciar um plano na data selecionada. A atualização do calendário também responde a `check:dados-alterados`.

## 6. Interações mobile — `mobile.js`

O arquivo concentra interações de interface que não pertencem às regras de negócio dos módulos:

- abrir/fechar menu lateral, clique fora, tecla Escape e devolução de foco;
- restaurar a última página entre início e “Meus Planos”;
- alternar os cinco painéis de “Meus Planos” e seus atalhos;
- desenhar e animar a curva SVG de navegação, com respeito a `prefers-reduced-motion`;
- ajustar datas abreviadas;
- aplicar efeito de profundidade ao carrossel;
- detectar painel atual, salvar/restaurar o painel ativo e reagir a redimensionamento/orientação.

O painel ativo usa `sessionStorage` (`check_mobile_painel_ativo`). A página ativa e o painel escolhido em “Meus Planos” usam chaves de `localStorage` específicas da navegação.

## 7. Camada visual

- `style.css`: estilos-base e estrutura visual compartilhada.
- `tema-dark.css`: identidade e tema escuro.
- `mobile.css`: layout mobile, carrossel horizontal, espaçamentos, dimensões e ajustes específicos dos componentes.

A ordem de importação importa. `mobile.css` inclui regras em `@layer responsive` e regras posteriores sem camada; regras sem camada podem prevalecer sobre regras em camadas, por isso mudanças de dimensão precisam ser avaliadas no ponto efetivo da cascata, não apenas na primeira ocorrência do seletor.

## 8. Acoplamentos e riscos de alteração

1. **Contrato global:** módulos de estudo, rotina, compromisso e lembrete dependem do `CheckApp` inicializado no bloco Financeiro.
2. **Evento compartilhado:** mudanças na forma de emitir ou tratar `check:dados-alterados` podem deixar resumos desatualizados em mais de uma tela.
3. **HTML como contrato:** IDs, classes, `data-*` e estrutura dos cartões são consultados diretamente pelo JavaScript e CSS.
4. **Ordem CSS:** especificidade, camadas e regras tardias em `mobile.css` podem anular regras aparentemente corretas no topo do arquivo.
5. **Persistência sem servidor:** mudanças na forma de serializar registros podem afetar dados já existentes no navegador.
6. **Inicialização imperativa:** os controladores registram eventos e renderizam diretamente elementos do DOM; mover scripts ou alterar IDs exige testes de inicialização.

### Agenda de despesas do dia

A lista `#lista-financeiro-hoje` pode completar três posições visuais com cartões-modelo vazios (`.financeiro-despesa-vazia`) quando há menos de três despesas para a data selecionada. Esses cartões não possuem `data-record-id` e não passam por `CheckData`; são somente espaços de apresentação. O conteúdo real continua vindo do `CheckData` e a barra `#barra-vertical-financeiro-hoje` controla exclusivamente o `scrollTop` dessa lista. O esquema financeiro atual não armazena um campo de modo de pagamento; o rótulo existe no cartão visual, mas preencher esse dado exigirá uma alteração própria no esquema e no formulário.

## 9. Orientação para futuras mudanças

Antes de editar, identificar: (a) módulo dono do comportamento; (b) funções compartilhadas que ele utiliza; (c) eventos de atualização; (d) IDs/classes consultados; (e) regras CSS posteriores e media queries; (f) impacto sobre os registros já persistidos. Depois, executar `npm run check` e o roteiro manual de `PLANO-DE-TESTES-MOBILE.md` na área afetada e nas integrações adjacentes.

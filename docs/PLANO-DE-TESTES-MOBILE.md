# Plano de testes manuais — Check mobile

Este roteiro é complementar aos testes automatizados. Os itens abaixo são **pendentes de execução em dispositivos reais**; não devem ser marcados como aprovados apenas porque `npm run check` passou.

## Preparação

- Servir a pasta por HTTP (não abrir por `file://`).
- Usar Android Chrome e iOS Safari.
- Cobrir, quando possível, larguras CSS de 360, 375, 390 e 430px.
- Iniciar com armazenamento limpo em um perfil de teste e repetir uma rodada com registros já salvos.

## A. Carregamento e navegação

- [ ] A página inicial abre sem mensagem de erro ou componente sobreposto.
- [ ] O menu lateral abre e fecha pelo botão.
- [ ] O menu fecha por toque fora e pela tecla Escape quando houver teclado físico.
- [ ] O foco retorna ao botão que abriu o menu.
- [ ] “Meus Planos” abre, restaura a última aba e retorna à página inicial.
- [ ] Recarregar a página mantém a página/aba/painel esperado sem exibir flashes de conteúdo incorreto.

## B. Cinco painéis do carrossel

- [ ] Financeiro, Estudo, Rotina, Compromisso e Lembrete apresentam 720px de altura no escopo mobile.
- [ ] Cada painel ocupa 100% da largura disponível do carrossel.
- [ ] O gesto horizontal navega entre painéis sem deslocamento lateral do layout inteiro.
- [ ] O snap termina alinhado ao início de cada painel.
- [ ] A rolagem vertical da tela e a rolagem dos componentes internos não ficam presas.
- [ ] O efeito de profundidade acompanha a posição do carrossel sem tremor perceptível.
- [ ] Ao rotacionar o aparelho ou redimensionar a janela, o painel ativo continua selecionado.
- [ ] Com “reduzir movimento” ativado no sistema, as animações são reduzidas conforme esperado.

### B.1 Agenda DESPESAS — HOJE (Financeiro)

- [ ] Sem despesas para a data, a lista mostra três cartões vazios com os rótulos Despesa, Vencimento, Modo de Pagamento e Valor.
- [ ] Os cartões-modelo mantêm os ícones de moeda e alfinete e não criam registros no `CheckData`.
- [ ] Com uma ou duas despesas, os registros ocupam as primeiras posições e os cartões vazios completam três posições.
- [ ] Com três ou mais despesas, todos os registros aparecem e a lista permite acessar os demais por rolagem.
- [ ] O gesto vertical dentro da lista rola somente as despesas; o painel Financeiro e o carrossel não se movem.
- [ ] A barra verde independente aparece quando há conteúdo excedente, acompanha a rolagem e pode ser arrastada por toque.
- [ ] A barra desaparece quando a lista não tem conteúdo excedente.

## C. Operações de cada módulo

Executar, em cada um dos cinco módulos:

- [ ] Criar um registro com os campos válidos.
- [ ] Tentar salvar campos obrigatórios vazios e verificar a mensagem de validação.
- [ ] Editar um registro e confirmar que o identificador e a data de criação não mudam.
- [ ] Alternar conclusão, pagamento ou prioridade conforme o módulo.
- [ ] Excluir um registro e confirmar atualização da lista e do resumo.
- [ ] Recarregar a página e confirmar persistência.

Casos específicos:

- [ ] Financeiro: receita, despesa, conta, valor em centavos, vencimento, pagamento e comprovante.
- [ ] Estudo: assunto, atividade, assunto relacionado, prazo, horas diárias e seleção de dias.
- [ ] Rotina: atividade por manhã/tarde/noite e confirmação manual do dia.
- [ ] Compromisso: data, horário, local, prioridade e visualizações disponíveis.
- [ ] Lembrete: data, horário, conclusão e indicador de progresso.

## D. Integração entre módulos e calendário

- [ ] Criar um registro em cada módulo e confirmar que o painel inicial correspondente atualiza.
- [ ] Confirmar que o calendário marca os dias com registros.
- [ ] Selecionar uma data com registros e abrir o módulo correto.
- [ ] Criar um plano a partir de uma data selecionada.
- [ ] Alterar ou excluir registro e confirmar atualização do calendário e dos resumos.

## E. Armazenamento e resiliência

- [ ] Fechar e reabrir o navegador e confirmar que os registros permanecem no mesmo perfil.
- [ ] Testar com armazenamento indisponível ou quota excedida em um perfil descartável.
- [ ] Confirmar que uma falha de leitura apresenta erro sem apagar os dados existentes.
- [ ] Confirmar que dados de teste não são misturados com dados pessoais de produção.

## Registro de execução

Para cada aparelho, anotar modelo, sistema, navegador, largura em CSS px, data, casos executados, resultado e captura de tela dos problemas. Manter os registros de teste fora da pasta de dados de produção.

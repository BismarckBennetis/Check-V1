(function (root) {
    "use strict";
    var dialogo, estado, manager, acionador;
    function criar() {
        var app = root.CheckApp;
        dialogo = document.createElement("dialog");
        dialogo.className = "comprovantes-dialog";
        dialogo.setAttribute("aria-labelledby", "comprovantes-titulo");
        dialogo.innerHTML = '<header><button type="button" data-voltar aria-label="Voltar"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M14 6L8 12L14 18"/></svg></button><h2 id="comprovantes-titulo">Extrato</h2><span data-documento></span></header>' +
            '<div class="comprovantes-data"><button type="button" aria-label="Selecionar periodo do extrato" aria-haspopup="dialog"><svg viewBox="0 0 512 512" aria-hidden="true"><use href="#icone-calendario-confirmacao"/></svg></button><span></span></div>' +
            '<label class="comprovantes-ordem">Ordenar por <select aria-label="Ordenar extrato"><option value="recentes">Mais recentes</option><option value="antigos">Mais antigos</option><option value="maior-valor">Maior valor</option><option value="menor-valor">Menor valor</option></select></label>' +
            '<div class="comprovantes-tipos"><button type="button" data-extrato-tipo="receita" aria-pressed="true">Receitas</button><button type="button" class="comprovantes-despesas" data-extrato-tipo="despesa" aria-pressed="false">Despesas</button><button type="button" data-extrato-anexos aria-pressed="false">Somente com comprovante</button></div><div class="comprovantes-lista" role="list" aria-label="Registros do extrato"></div><footer role="status"></footer>';
        var icone = document.querySelector('.card-financeiro .botao-comprovantes:not(.botao-extrato) > svg');
        if (icone) dialogo.querySelector('[data-documento]').appendChild(icone.cloneNode(true));
        document.body.appendChild(dialogo);
        var fecharSeletor = instalarOrdenacao();
        dialogo.querySelector('[data-voltar]').addEventListener('click', function () {
            if (!fecharSeletor(true)) dialogo.close();
        });
        dialogo.addEventListener('cancel', function (evento) {
            if (fecharSeletor(true)) evento.preventDefault();
        });
        dialogo.addEventListener('close', function () {
            fecharSeletor(false);

            estado.origem = null;
            if (acionador && acionador.isConnected) acionador.focus({ preventScroll: true });
        });
        instalarPeriodoExtrato();
        instalarFiltrosExtrato();
        dialogo.querySelector('select').addEventListener('change', function (evento) {
            estado.ordenacao = evento.target.value;
            renderizarExtrato();
        });
        estado = { origem: null, competencia: app.dataISO(new Date()).slice(0, 7), ordenacao: 'recentes', tipo: 'receita', somenteComprovantes: false };
    }
    function instalarOrdenacao() {
        var select = dialogo.querySelector('select');
        select.hidden = true;
        select.tabIndex = -1;
        select.setAttribute('aria-hidden', 'true');
        // O label original nao deve ativar o select nativo oculto.
        var rotulo = select.parentNode;
        var linha = document.createElement('div');
        linha.className = rotulo.className;
        while (rotulo.firstChild) linha.appendChild(rotulo.firstChild);
        rotulo.replaceWith(linha);
        var caixa = document.createElement('div');
        caixa.className = 'comprovantes-seletor';
        caixa.innerHTML = '<button type="button" class="comprovantes-seletor-gatilho" role="combobox" aria-label="Ordenar por" aria-haspopup="listbox" aria-expanded="false" aria-controls="comprovantes-ordenacao-opcoes"><span data-ordenacao-texto></span><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M6 9L12 15L18 9"/></svg></button><div id="comprovantes-ordenacao-opcoes" class="comprovantes-seletor-opcoes" role="listbox" aria-label="Opções de ordenação" hidden></div>';
        linha.appendChild(caixa);
        var gatilho = caixa.querySelector('button'), lista = caixa.querySelector('[role="listbox"]');
        var ativo = 0, opcoes = Array.from(select.options);
        var itens = opcoes.map(function (opcao, indice) {
            var item = document.createElement('div');
            item.id = 'comprovantes-opcao-' + opcao.value;
            item.setAttribute('role', 'option');
            item.textContent = opcao.textContent;
            // A opcao nao focavel nao deve transferir foco ao dialogo no pointerdown:
            // o focusin externo fecharia a lista antes do click de confirmacao.
            item.addEventListener('pointerdown', function (evento) { evento.preventDefault(); });
            item.addEventListener('click', function () { confirmar(indice); });
            lista.appendChild(item);
            return item;
        });
        function sincronizar() {
            gatilho.querySelector('span').textContent = select.options[select.selectedIndex].textContent;
            itens.forEach(function (item, indice) { item.setAttribute('aria-selected', String(indice === select.selectedIndex)); });
        }
        function fechar(foco) {
            if (lista.hidden) return false;
            lista.hidden = true;
            gatilho.setAttribute('aria-expanded', 'false');
            gatilho.removeAttribute('aria-activedescendant');
            if (foco) gatilho.focus({ preventScroll: true });
            return true;
        }
        function destacar() {
            gatilho.setAttribute('aria-activedescendant', itens[ativo].id);
            itens.forEach(function (item, indice) { item.classList.toggle('comprovantes-opcao-ativa', indice === ativo); });
            itens[ativo].scrollIntoView({ block: 'nearest' });
        }
        function posicionar() {
            if (lista.hidden) return;
            var campo = gatilho.getBoundingClientRect(), janela = dialogo.getBoundingClientRect();
            var abaixo = Math.max(0, janela.bottom - campo.bottom - 16);
            var acima = Math.max(0, campo.top - janela.top - 16);
            var subir = abaixo < lista.scrollHeight && acima > abaixo;
            caixa.classList.toggle('comprovantes-seletor-acima', subir);
            lista.style.maxHeight = (subir ? acima : abaixo) + 'px';
        }
        function abrir() {
            lista.hidden = false;
            gatilho.setAttribute('aria-expanded', 'true');
            ativo = select.selectedIndex;
            posicionar(); destacar();
        }
        function confirmar(indice) {
            if (select.selectedIndex !== indice) {
                select.selectedIndex = indice;
                select.dispatchEvent(new Event('change', { bubbles: true }));
            }
            fechar(true);
        }
        select.addEventListener('change', sincronizar);
        gatilho.addEventListener('click', function () { if (!fechar(false)) abrir(); });
        gatilho.addEventListener('keydown', function (e) {
            if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
                e.preventDefault();
                if (lista.hidden) abrir();
                else { ativo = (ativo + (e.key === 'ArrowDown' ? 1 : -1) + itens.length) % itens.length; destacar(); }
            } else if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault(); if (lista.hidden) abrir(); else confirmar(ativo);
            } else if (e.key === 'Escape' && !lista.hidden) {
                e.preventDefault(); e.stopPropagation(); fechar(true);
            } else if (e.key === 'Tab') fechar(false);
        });
        dialogo.addEventListener('pointerdown', function (e) { if (!caixa.contains(e.target) && !e.target.closest('[data-voltar]')) fechar(false); });
        dialogo.addEventListener('focusin', function (e) { if (!caixa.contains(e.target) && !e.target.closest('[data-voltar]')) fechar(false); });
        // Observador local unico: adapta a lista a zoom, texto e viewport sem listener global.
        var observador = new ResizeObserver(posicionar);
        observador.observe(dialogo); observador.observe(gatilho);
        sincronizar();
        return fechar;
    }

    function abrirPeriodoCompartilhado(dialogo, titulo, opcoes, selecionado, escolher, elemento, criarBotao, limpar) {

                var ano = Number(selecionado.slice(0, 4));
                var meses = ["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"];

                titulo.textContent = "Selecionar período";
                opcoes.classList.add("financeiro-consulta-periodo");
                function desenhar(foco) {
                    limpar(opcoes);
                    var navegacao = elemento("div", "financeiro-periodo-ano");
                    var anterior = criarBotao("‹", "", function () { ano--; desenhar("anterior"); });
                    var proximo = criarBotao("›", "", function () { ano++; desenhar("proximo"); });
                    anterior.setAttribute("aria-label", "Ano anterior");
                    proximo.setAttribute("aria-label", "Próximo ano");
                    anterior.disabled = ano <= 1;
                    proximo.disabled = ano >= 9999;
                    var rotulo = elemento("strong", "", String(ano));
                    rotulo.setAttribute("aria-live", "polite");
                    navegacao.append(anterior, rotulo, proximo);
                    opcoes.appendChild(navegacao);
                    var grade = elemento("div", "financeiro-periodo-meses");
                    var ativo;
                    meses.forEach(function (nome, indice) {
                        var valor = String(ano).padStart(4, "0") + "-" + String(indice + 1).padStart(2, "0");
                        var botao = criarBotao(nome, "", function () {
                            dialogo.close();
                            escolher(valor);
                        });
                        botao.setAttribute("aria-pressed", String(valor === selecionado));
                        if (valor === selecionado) ativo = botao;
                        grade.appendChild(botao);
                    });
                    opcoes.appendChild(grade);
                    if (foco === "anterior") (anterior.disabled ? proximo : anterior).focus();
                    else if (foco === "proximo") (proximo.disabled ? anterior : proximo).focus();
                    return ativo || grade.firstElementChild;
                }
                var focoInicial = desenhar();
                dialogo.showModal();
                focoInicial.focus();
            }

    function atualizarData() {
        var partes = estado.competencia.split('-').map(Number);
        var data = new Date(2000, partes[1] - 1, 1, 12);
        var mes = data.toLocaleDateString('pt-BR', { month: 'long' });
        dialogo.querySelector('.comprovantes-data span').textContent =
            mes[0].toUpperCase() + mes.slice(1) + ' - ' + partes[0];
        dialogo.querySelector('.comprovantes-data button').setAttribute(
            'aria-label', 'Selecionar periodo: ' + estado.competencia
        );
    }

    function instalarFiltrosExtrato() {
        dialogo.querySelectorAll('[data-extrato-tipo]').forEach(function (botao) {
            botao.addEventListener('click', function () {
                estado.tipo = botao.dataset.extratoTipo;
                renderizarExtrato();
            });
        });

        dialogo.querySelector('[data-extrato-anexos]').addEventListener('click', function () {
            estado.somenteComprovantes = !estado.somenteComprovantes;
            renderizarExtrato();
        });
    }

    function sincronizarFiltrosExtrato() {
        dialogo.querySelectorAll('[data-extrato-tipo]').forEach(function (botao) {
            botao.setAttribute('aria-pressed',
                String(botao.dataset.extratoTipo === estado.tipo));
        });

        dialogo.querySelector('[data-extrato-anexos]').setAttribute(
            'aria-pressed', String(estado.somenteComprovantes)
        );
    }

    function editarRegistroExtrato(id) {
        if (!dialogo.open || !manager || manager.financeiroOperacao) return;

        var registro = root.CheckData.listar('financeiro').find(function (item) {
            return item.id === id;
        });

        if (!registro || (registro.tipo !== 'receita' && !registro.pago)) {
            renderizarExtrato();
            return;
        }

        var formulario = registro.tipo === 'receita'
            ? manager.financeiroReceitaDialog
            : manager.financeiroNovoDialog;

        if (!formulario || formulario.open) return;

        var paiOriginal = formulario.parentNode;
        var proximoOriginal = formulario.nextSibling;
        var transferido = !document.body.classList.contains(
            'pagina-meus-planos-ativa'
        ) && paiOriginal !== document.body;

        function restaurarFormulario() {
            if (!transferido || !paiOriginal) return;

            paiOriginal.insertBefore(
                formulario,
                proximoOriginal &&
                proximoOriginal.parentNode === paiOriginal
                    ? proximoOriginal : null
            );

            transferido = false;
        }

        if (transferido) {
            document.body.appendChild(formulario);
        }

        var lista = dialogo.querySelector('.comprovantes-lista');
        var rolagem = lista.scrollTop;

        try {
            if (registro.tipo === 'receita') {
                manager.openForm(registro);
            } else {
                manager.financeiroFormulario.editar(registro);
            }
        } catch (erro) {
            restaurarFormulario();
            throw erro;
        }

        if (!formulario.open) {
            restaurarFormulario();
            return;
        }

        formulario.addEventListener('close', function () {
            restaurarFormulario();
            if (!dialogo.open) return;

            renderizarExtrato();
            lista.scrollTop = rolagem;

            var botoes = Array.from(lista.querySelectorAll('[data-extrato-editar]'));
            var retorno = botoes.find(function (botao) {
                return botao.dataset.extratoEditar === id;
            });

            if (!retorno) {
                retorno = dialogo.querySelector('[data-extrato-tipo][aria-pressed="true"]');
            }

            if (retorno) retorno.focus({ preventScroll: true });
        }, { once: true });
    }

    function renderizarExtrato() {
        sincronizarFiltrosExtrato();
            var lista = dialogo.querySelector('.comprovantes-lista');
            lista.replaceChildren();
            try {
                // Reutiliza consulta mensal, elegibilidade e ordem ja existentes.
                var registros = root.CheckData.listar('financeiro').filter(function (registro) {
                    return registro.data.slice(0, 7) === estado.competencia &&
                        registro.tipo === estado.tipo &&
                        (!estado.somenteComprovantes || !!registro.comprovante) &&
                        (registro.tipo === 'receita' ||
                            (registro.tipo === 'despesa' && registro.pago === true));
                });
                registros.sort(function (a, b) {
                    var resultado;
                    switch (estado.ordenacao) {
                        case 'antigos':
                            resultado = a.data.localeCompare(b.data);
                            break;
                        case 'maior-valor':
                            resultado = b.valorCentavos - a.valorCentavos;
                            break;
                        case 'menor-valor':
                            resultado = a.valorCentavos - b.valorCentavos;
                            break;
                        default:
                            resultado = b.data.localeCompare(a.data);
                    }
                    return resultado ||
                        String(a.id).localeCompare(String(b.id));
                });
                registros.forEach(function (registro) {
                    var cartao = root.CheckFinanceiroRenderizadores.criarLinhaComprovante(registro);
                    var acoes = cartao.querySelector('.extrato-registro-acoes');
                    if (!acoes) {
                        acoes = document.createElement('div');
                        acoes.className = 'extrato-registro-acoes';
                        cartao.appendChild(acoes);
                    }

                    var editar = document.createElement('button');
                    editar.type = 'button';
                    editar.className = 'extrato-registro-editar';
                    editar.dataset.extratoEditar = registro.id;
                    editar.setAttribute('aria-label', 'Editar ' + registro.titulo);
                    editar.title = 'Editar';
                    editar.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m15 5 4 4M4 20l4.5-1 12-12a2.8 2.8 0 0 0-4-4l-12 12L4 20Z"/></svg>';

                    editar.addEventListener('click', function () {
                        editarRegistroExtrato(registro.id);
                    });

                    acoes.appendChild(editar);
                    lista.appendChild(cartao);
                });
                if (!registros.length) lista.appendChild(root.CheckApp.elemento('p', '', 'Nenhum registro realizado neste mês.'));
                dialogo.querySelector('footer').textContent = registros.length + ' registro(s)';
            } catch (erro) {
                lista.textContent = 'Não foi possível consultar os comprovantes.';
                dialogo.querySelector('footer').textContent = 'Consulta indisponível';
            }


    }

    function instalarPeriodoExtrato() {
        var calendario = dialogo.querySelector('.comprovantes-data button');
        var periodo = document.createElement('dialog');

        periodo.className = 'financeiro-consulta-dialog extrato-periodo-dialog';
        periodo.setAttribute('aria-label', 'Selecionar per\u00edodo');

        function elemento(tag, classe, texto) {
            var el = document.createElement(tag);
            if (classe) el.className = classe;
            if (texto !== undefined) el.textContent = texto;
            return el;
        }

        function criarBotao(texto, classe, acao) {
            var botao = elemento('button', classe, texto);
            botao.type = 'button';
            botao.addEventListener('click', acao);
            return botao;
        }

        var titulo = elemento('h3', '', '');
        var opcoes = elemento('div', 'financeiro-consulta-opcoes');

        periodo.append(
            titulo,
            opcoes,
            criarBotao('Cancelar', '', function () {
                periodo.close();
            })
        );

        document.body.appendChild(periodo);

        periodo.addEventListener('close', function () {
            if (dialogo.open && !periodo.open) {
                calendario.focus({ preventScroll: true });
            }
        });

        calendario.addEventListener('click', function () {
            if (periodo.open) return;

            abrirPeriodoCompartilhado(
                periodo, titulo, opcoes, estado.competencia,
                function (valor) {
                    estado.competencia = valor;
                    atualizarData();
                    renderizarExtrato();
                },
                elemento, criarBotao,
                function (el) { el.replaceChildren(); }
            );
        });

        dialogo.addEventListener('close', function () {
            if (periodo.open) periodo.close();
        });
    }

    root.CheckComprovantes = {
        abrirPeriodo: abrirPeriodoCompartilhado,
        abrir: function (financeiro, origem) {
            if (!dialogo) criar();
            if (dialogo.open) return;
            manager = financeiro;
            acionador = document.activeElement;
            estado.origem = origem;
            estado.competencia = manager.filter;
            estado.somenteComprovantes = false;
            dialogo.dataset.origem = origem;
            atualizarData();
            renderizarExtrato();
            dialogo.showModal();
        }
    };
}(window));

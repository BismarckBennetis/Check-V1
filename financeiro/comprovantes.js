(function (root) {
    "use strict";
    var dialogo, estado, manager, acionador;
    function criar() {
        var app = root.CheckApp;
        dialogo = document.createElement("dialog");
        dialogo.className = "comprovantes-dialog";
        dialogo.setAttribute("aria-labelledby", "comprovantes-titulo");
        dialogo.innerHTML = '<header><button type="button" data-voltar aria-label="Voltar"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M14 6L8 12L14 18"/></svg></button><h2 id="comprovantes-titulo">Comprovantes</h2><span data-documento></span></header>' +
            '<div class="comprovantes-data"><button type="button" aria-label="Selecionar data dos comprovantes"><svg viewBox="0 0 512 512" aria-hidden="true"><use href="#icone-calendario-confirmacao"/></svg></button><span></span><input type="date" aria-label="Data dos comprovantes" tabindex="-1"></div>' +
            '<label class="comprovantes-ordem">Ordenar por <select aria-label="Ordenar comprovantes"><option value="recentes">Mais recentes</option><option value="antigos">Mais antigos</option><option value="maior-valor">Maior valor</option><option value="menor-valor">Menor valor</option><option value="adicionados">Adicionados</option></select></label>' +
            '<div class="comprovantes-tipos"><button type="button">Todos</button><button type="button">Receitas</button><button type="button" class="comprovantes-despesas">Despesas</button><button type="button" data-guardar disabled><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M12 16V3M7 8L12 3L17 8"/><path d="M4 13V21H20V13"/></svg><span>Guardar</span></button></div><div class="comprovantes-lista" role="list" aria-label="Documentos"></div><footer role="status"></footer>';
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
            manager.definirFiltroComprovantes(estado.filtroAnterior);
            estado.origem = null;
            if (acionador && acionador.isConnected) acionador.focus({ preventScroll: true });
        });
        var data = dialogo.querySelector('input');
        dialogo.querySelector('.comprovantes-data button').addEventListener('click', function () {
            try {
                if (data.showPicker) data.showPicker();
                else { data.focus(); data.click(); }
            } catch (erro) { data.focus(); data.click(); }
        });
        data.addEventListener('change', function () {
            if (!data.value) return;
            estado.dataSelecionada = data.value;
            atualizarData();
        });
        dialogo.querySelector('select').addEventListener('change', function (evento) {
            estado.ordenacao = evento.target.value;
        });
        estado = { origem: null, dataSelecionada: app.dataISO(new Date()), ordenacao: 'recentes' };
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
    function atualizarData() {
        // Data civil local: nunca passar YYYY-MM-DD ao construtor UTC.
        var partes = estado.dataSelecionada.split('-').map(Number);
        var data = new Date(partes[0], partes[1] - 1, partes[2], 12);
        var dia = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'][data.getDay()];
        var mes = data.toLocaleDateString('pt-BR', { month: 'long' });
        dialogo.querySelector('.comprovantes-data span').textContent = dia + ', ' + data.getDate() + ' de ' + mes[0].toUpperCase() + mes.slice(1) + ' - ' + data.getFullYear();
        dialogo.querySelector('input').value = estado.dataSelecionada;
    }
    root.CheckComprovantes = {
        abrir: function (financeiro, origem) {
            if (!dialogo) criar();
            if (dialogo.open) return;
            manager = financeiro;
            acionador = document.activeElement;
            estado.origem = origem;
            estado.filtroAnterior = manager.onlyReceipts;
            dialogo.dataset.origem = origem;
            atualizarData();
            var lista = dialogo.querySelector('.comprovantes-lista');
            lista.replaceChildren();
            try {
                // Reutiliza consulta mensal, elegibilidade e ordem ja existentes.
                var registros = manager.config.filterRecords(root.CheckData.listar('financeiro'), manager.filter, true);
                registros.sort(manager.config.sort);
                registros.forEach(function (registro) {
                    lista.appendChild(root.CheckFinanceiroRenderizadores.criarLinhaComprovante(registro));
                });
                if (!registros.length) lista.appendChild(root.CheckApp.elemento('p', '', 'Nenhum comprovante salvo para este mês.'));
                dialogo.querySelector('footer').textContent = registros.length + ' documento(s)';
            } catch (erro) {
                lista.textContent = 'Não foi possível consultar os comprovantes.';
                dialogo.querySelector('footer').textContent = 'Consulta indisponível';
            }
            manager.definirFiltroComprovantes(true);
            dialogo.showModal();
        }
    };
}(window));

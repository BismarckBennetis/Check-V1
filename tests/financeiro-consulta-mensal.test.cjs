const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

test('consulta mobile conserva conjunto elegível nas quatro ordens e nas transições', () => {
    const source = fs.readFileSync(require.resolve('../script.js'), 'utf8');
    const start = source.indexOf('function criarConsultaFinanceiraMobile(manager, raiz)');
    const end = source.indexOf('\n        function protegerCicloFoco', start);
    assert.ok(start >= 0 && end > start);
    function node(tag, cls = '', text = '') {
        return { tag, className: cls, textContent: text, children: [], attrs: {}, handlers: {},
            classList: { add() {}, remove() {} }, appendChild(child) { this.children.push(child); return child; },
            append(...children) { children.forEach(child => this.appendChild(child)); },
            setAttribute(k,v) { this.attrs[k]=v; }, addEventListener(k,v) { this.handlers[k]=v; },
            focus() {}, showModal() { this.open=true; }, close() { this.open=false; this.handlers.close?.(); },
            get firstElementChild() { return this.children[0]; } };
    }
    const context = { elemento:node, document:{}, limpar(n) { n.children=[]; },
        criarBotao(text,cls,fn) { const n=node('button',cls,text); n.click=fn; return n; } };
    const create = vm.runInNewContext('('+source.slice(start,end).trim()+')',context);
    const manager = { filter:'2026-12', render() {}, selecionarCompetenciaFinanceira(m) { this.filter=m; } };
    const root=node('div'), dialog=create(manager,root), barra=root.children[0];
    const rows=[
        {id:'p1',tipo:'despesa',pago:false,data:'2026-12-02',valorCentavos:300,numeroParcela:2,quantidadeParcelas:10},
        {id:'p2',tipo:'despesa',pago:false,data:'2026-12-15',valorCentavos:100},
        {id:'p3',tipo:'despesa',pago:false,data:'2026-12-08',valorCentavos:200},
        {id:'pago',tipo:'despesa',pago:true,data:'2026-12-03',valorCentavos:400},
        {id:'jan',tipo:'despesa',pago:false,data:'2027-01-02',valorCentavos:300,numeroParcela:3,quantidadeParcelas:10},
        {id:'receita',tipo:'receita',pago:true,data:'2026-12-04',valorCentavos:500}
    ];
    const consultar = () => Array.from(manager.filtrarConsultaMobile(rows.filter(r=>r.data.slice(0,7)===manager.filter)));
    const ids = () => consultar().map(r=>r.id);
    assert.deepEqual(ids(),['p2','p3','p1']);
    const expected=[['Mais recentes',['p2','p3','p1']],['Mais antigas',['p1','p3','p2']],['Maior valor',['p1','p3','p2']],['Menor valor',['p2','p3','p1']]];
    for(const [name, order] of expected) {
        barra.children[3].click(); dialog.children[1].children.find(x=>x.textContent===name).click();
        assert.deepEqual(ids(),order);
        assert.deepEqual(consultar().find(r=>r.id==='p1'),rows[0]);
    }
    barra.children[1].click(); assert.deepEqual(ids(),['receita']);
    barra.children[2].click(); manager.filter='2027-01'; assert.deepEqual(ids(),['jan']);
    assert.equal(consultar()[0].numeroParcela,3); assert.equal(consultar()[0].valorCentavos,300);
    manager.filter='2026-12'; assert.deepEqual(ids(),['p2','p3','p1']);
});

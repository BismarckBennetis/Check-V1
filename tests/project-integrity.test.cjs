const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const ROOT = path.resolve(__dirname, '..');
const read = (relativePath) => fs.readFileSync(path.join(ROOT, relativePath), 'utf8');

function localReferences(html) {
    const references = [];
    const attributePattern = /\b(?:src|href)\s*=\s*(["'])(.*?)\1/gs;

    for (const match of html.matchAll(attributePattern)) {
        const raw = match[2].trim();
        if (!raw || raw.startsWith('#') || /^(?:https?:|data:|mailto:|tel:|javascript:)/i.test(raw)) {
            continue;
        }

        const withoutQuery = raw.split(/[?#]/, 1)[0];
        if (!withoutQuery) continue;
        references.push(decodeURIComponent(withoutQuery));
    }

    return references;
}

function scanCssBraces(css) {
    let depth = 0;
    let line = 1;
    let state = 'code';
    let quote = '';
    const unmatchedClosings = [];
    const unclosedOpenings = [];

    for (let i = 0; i < css.length; i += 1) {
        const current = css[i];
        const next = css[i + 1] || '';
        if (current === '\n') line += 1;

        if (state === 'comment') {
            if (current === '*' && next === '/') {
                state = 'code';
                i += 1;
            }
            continue;
        }

        if (state === 'string') {
            if (current === '\\') {
                i += 1;
            } else if (current === quote) {
                state = 'code';
            }
            continue;
        }

        if (current === '/' && next === '*') {
            state = 'comment';
            i += 1;
        } else if (current === '"' || current === "'") {
            state = 'string';
            quote = current;
        } else if (current === '{') {
            depth += 1;
            unclosedOpenings.push(line);
        } else if (current === '}') {
            depth -= 1;
            if (depth < 0) {
                unmatchedClosings.push(line);
                depth = 0;
            } else {
                unclosedOpenings.pop();
            }
        }
    }

    return { unmatchedClosings, unclosedOpenings, depth };
}

test('todos os arquivos locais referenciados por index.html existem', () => {
    const html = read('index.html');
    const missing = localReferences(html).filter((reference) => {
        const resolved = path.resolve(ROOT, reference);
        return !resolved.startsWith(`${ROOT}${path.sep}`) || !fs.existsSync(resolved);
    });
    assert.deepEqual(missing, []);
});

test('os cinco painéis principais existem no HTML mobile', () => {
    const html = read('index.html');
    const required = [
        /class="[^"]*\bcard-financeiro\b[^"]*"/,
        /class="[^"]*\bcard-estudo\b[^"]*"/,
        /id="painel-rotina"/,
        /id="painel-compromisso"/,
        /id="painel-lembrete"/
    ];

    for (const selector of required) {
        assert.match(html, selector);
    }
});

test('IDs HTML não estão duplicados', () => {
    const html = read('index.html');
    const ids = [...html.matchAll(/\bid\s*=\s*(["'])(.*?)\1/gs)].map((match) => match[2]);
    const duplicates = ids.filter((id, index) => ids.indexOf(id) !== index);
    assert.deepEqual([...new Set(duplicates)], []);
});

test('HTML carrega as três folhas de estilo e os dois scripts ativos', () => {
    const html = read('index.html');
    for (const file of ['style.css', 'tema-dark.css', 'mobile.css', 'script.js', 'mobile.js']) {
        assert.ok(html.includes(`"${file}"`) || html.includes(`'${file}'`), `${file} não está referenciado`);
    }
});

test('os cinco painéis compartilham altura mobile de 725px sem !important', () => {
    const css = read('mobile.css');
    const marker = css.indexOf('ID: MOB-045 | ALTURA COMPARTILHADA DOS CINCO PAINÉIS');
    assert.notEqual(marker, -1, 'regra efetiva MOB-045 não encontrada');
    const trecho = css.slice(marker);
    const rule = trecho.match(/\.area-conteudo\s*>\s*\.grade-cards\s*>\s*\.card-financeiro\s*,[\s\S]*?#painel-lembrete\s*\{([^}]*)\}/);
    assert.ok(rule, 'regra compartilhada dos cinco painéis não encontrada');
    assert.match(rule[1], /height:\s*725px\s*;/);
    assert.match(rule[1], /min-height:\s*725px\s*;/);
    assert.match(rule[1], /max-height:\s*725px\s*;/);
    assert.match(rule[1], /flex:\s*0\s+0\s+100%\s*;/);
    assert.doesNotMatch(rule[1], /!important/);
    assert.doesNotMatch(css, /\.card-financeiro\s*\{[^}]*flex:\s*0\s+0\s+720px/s);
});

test('as três folhas CSS têm blocos de chaves balanceados', () => {
    for (const file of ['style.css', 'tema-dark.css', 'mobile.css']) {
        const result = scanCssBraces(read(file));
        assert.deepEqual(result.unmatchedClosings, [], `${file}: chaves de fechamento sem abertura`);
        assert.deepEqual(result.unclosedOpenings, [], `${file}: blocos não fechados`);
        assert.equal(result.depth, 0, `${file}: profundidade CSS diferente de zero`);
    }
});

test('os JavaScripts ativos passam na verificação de sintaxe do Node', () => {
    for (const file of ['script.js', 'mobile.js', 'calendario/painel.js']) {
        const result = spawnSync(process.execPath, ['--check', file], {
            cwd: ROOT,
            encoding: 'utf8'
        });
        assert.equal(result.status, 0, `${file}: ${result.stderr || result.stdout}`);
    }
});

test('a inicialização preserva a ordem de dependência dos scripts', () => {
    const html = read('index.html');
    const studyModule = html.lastIndexOf('src="estudo/painel.js"');
    const commitmentModule = html.lastIndexOf('src="compromisso/painel.js"');
    const reminderModule = html.lastIndexOf('src="lembrete/painel.js"');
    assert.notEqual(reminderModule, -1);
    assert.ok(reminderModule < html.lastIndexOf('src="script.js"'));
    const routineModule = html.lastIndexOf('src="rotina/painel.js"');
    const scriptCore = html.lastIndexOf('src="script.js"');
    const scriptMobile = html.lastIndexOf('src="mobile.js"');
    const calendarModule = html.lastIndexOf('src="calendario/painel.js"');
    assert.notEqual(calendarModule, -1);
    assert.ok(calendarModule < scriptCore);
    assert.notEqual(studyModule, -1, 'estudo/painel.js não encontrado no HTML');
    assert.notEqual(commitmentModule, -1, 'compromisso/painel.js não encontrado no HTML');
    assert.notEqual(scriptCore, -1, 'script.js não encontrado no HTML');
    assert.notEqual(scriptMobile, -1, 'mobile.js não encontrado no HTML');
    assert.notEqual(routineModule, -1);
    assert.ok(routineModule < scriptCore);
    assert.ok(studyModule < scriptCore, 'estudo/painel.js deve carregar antes de script.js');
    assert.ok(commitmentModule < scriptCore, 'compromisso/painel.js deve carregar antes de script.js');
    assert.ok(scriptCore < scriptMobile, 'mobile.js deve carregar depois de script.js');
});

test('os controladores dependem da camada compartilhada e reagem ao evento de dados', () => {
    const js = read('script.js');
    const estudo = read('estudo/painel.js');
    const compromisso = read('compromisso/painel.js');
    const rotina = read('rotina/painel.js');
    const lembrete = read('lembrete/painel.js');
    const calendario = read('calendario/painel.js');
    assert.match(js, /CheckCalendarioPainel\.configurarDependencias/);
    assert.ok(js.indexOf('CheckCalendarioPainel.prepararGrade(hoje)') < js.indexOf('function configurarArmazenamentoCheck'));
    assert.ok(js.indexOf('CheckCalendarioPainel.inicializar()') > js.indexOf('CheckLembretePainel.inicializar()'));
    assert.match(calendario, /eventTarget\.addEventListener\("check:dados-alterados"/);
    assert.match(js, /CheckLembretePainel\.configurarDependencias/);
    assert.match(lembrete, /eventTarget\.addEventListener\("check:dados-alterados"/);
        assert.match(js, /CheckLembretePainel\.configurarDependencias\(\{\s*CheckAgenda: escopo\.CheckAgenda,\s*app: escopo\.CheckApp,\s*CheckData: escopo\.CheckData,\s*document: document,\s*eventTarget: escopo\s*\}\);\s*escopo\.CheckLembretePainel\.inicializar\(\)/);
    assert.match(lembrete, /evento\.detail && evento\.detail\.modulo === "lembrete"/);
    const controladores = [
        'configurarModuloFinanceiro',
        'configurarModuloEstudo',
        'configurarModuloRotina',
        'configurarModuloLembrete'
    ];
    const posicoes = controladores.map((nome) => js.indexOf(`function ${nome}`));
    assert.ok(posicoes.every((posicao) => posicao >= 0), 'um controlador de módulo não foi encontrado');
    assert.deepEqual(posicoes, [...posicoes].sort((a, b) => a - b), 'a ordem dos controladores foi alterada');
    for (const nome of controladores) {
        assert.ok(js.includes(`function ${nome}`), `${nome} não foi encontrado`);
    }
    assert.ok(((js + estudo + compromisso + rotina + lembrete + calendario).match(/addEventListener\("check:dados-alterados"/g) || []).length >= 6,
        'os controladores centrais deixaram de observar o evento compartilhado');
    assert.match(estudo,
        /eventTarget\.addEventListener\("check:dados-alterados",\s*function \(evento\) \{[\s\S]*?evento\.detail && evento\.detail\.modulo === "estudo"[\s\S]*?renderizarInicio\(\)/,
        'o painel Estudo deve atualizar a página inicial quando seus dados mudarem');
    assert.match(js,
        /CheckEstudoPainel\.configurarDependencias\(\{[\s\S]*?app:\s*escopo\.CheckApp[\s\S]*?CheckData:\s*escopo\.CheckData/,
        'o painel Estudo deve receber os serviços compartilhados por injeção');
    assert.match(compromisso,
        /eventTarget\.addEventListener\("check:dados-alterados",\s*function \(evento\) \{[\s\S]*?evento\.detail && evento\.detail\.modulo === "compromisso"[\s\S]*?renderizarInicio\(\)/,
        'o painel Compromisso deve atualizar a página inicial quando seus dados mudarem');
    assert.match(js,
        /CheckCompromissoPainel\.configurarDependencias\(\{[\s\S]*?app:\s*escopo\.CheckApp[\s\S]*?CheckData:\s*escopo\.CheckData/,
        'o painel Compromisso deve receber os serviços compartilhados por injeção');
    assert.match(rotina, /eventTarget\.addEventListener\("check:dados-alterados",\s*function \(evento\) \{[\s\S]*?evento\.detail && evento\.detail\.modulo === "rotina"[\s\S]*?renderizarInicio\(\)/);
    assert.match(js, /CheckRotinaPainel\.configurarDependencias\(\{[\s\S]*?app:\s*escopo\.CheckApp[\s\S]*?CheckData:\s*escopo\.CheckData/);
});

const test = require('node:test');
const assert = require('node:assert/strict');
const { APP_HOMOLOGACAO, validarPacoteHomologacao } = require('../scripts/android/pacote-homologacao.cjs');

test('AUT-AND-01.3: guarda aceita somente o pacote exato de homologacao', () => {
    assert.equal(validarPacoteHomologacao(APP_HOMOLOGACAO), 'com.checking.app.test');
    for (const pacote of [undefined, null, '', 'com.checking.app', 'com.checking.app.test.extra', ' com.checking.app.test', 'COM.CHECKING.APP.TEST']) {
        assert.throws(() => validarPacoteHomologacao(pacote), /pacote não autorizado/);
    }
});

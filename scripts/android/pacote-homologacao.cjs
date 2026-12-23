'use strict';

// Infraestrutura do runner: nunca copiar para www nem importar no aplicativo.
const APP_HOMOLOGACAO = 'com.checking.app.test';
const ACTIVITY_HOMOLOGACAO = 'com.checking.app.MainActivity';
const CONTEXTO_HOMOLOGACAO = 'WEBVIEW_' + APP_HOMOLOGACAO;

function validarPacoteHomologacao(packageId) {
    if (packageId !== APP_HOMOLOGACAO) {
        throw new Error('Operação bloqueada: pacote não autorizado para homologação.');
    }
    return packageId;
}

module.exports = Object.freeze({
    APP_HOMOLOGACAO, ACTIVITY_HOMOLOGACAO, CONTEXTO_HOMOLOGACAO, validarPacoteHomologacao
});

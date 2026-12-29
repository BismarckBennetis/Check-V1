// Copia somente os recursos públicos; nunca inclui dados, testes ou evidências no APK.
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const destino = path.join(root, 'www');
const recursos = [
    'index.html', 'style.css', 'tema-dark.css', 'mobile.css', 'script.js', 'mobile.js',
    'mobile-prontidao.js', 'android-back.js', 'android-back.css', 'financeiro-agenda.js',
    'calendario', 'compartilhado', 'compromisso', 'estudo', 'financeiro',
    'imagens', 'lembrete', 'rotina'
];
fs.mkdirSync(destino, {recursive: true});
for (const recurso of recursos) {
    fs.cpSync(path.join(root, recurso), path.join(destino, recurso), {recursive: true});
}
console.log('Recursos públicos atualizados em www para sincronização Android.');

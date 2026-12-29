const fs = require('node:fs');
const crypto = require('node:crypto');

const sha = s =>
  crypto.createHash('sha256').update(s).digest('hex');

function inspect(source) {
  const failures = [];

  if (/\bfunction\s+(git|node|npm|adb)(?:\s|\()/i.test(source))
    failures.push('RFP-005');

  if (/\bcore\.whitespace=[\w-]+,[\w,-]+/.test(
    source.replace(/'[^'\r\n]*'|"[^"\r\n]*"/g, '')
  ))
    failures.push('RFP-009');

  if (/\bgit(?:\.exe)?\s+add\s+(?:\.|-A|--all)(?:\s|$)/im.test(source))
    failures.push('STAGING-AMPLO');

  return failures;
}

module.exports = { inspect, sha };

if (require.main === module) {
  try {
    const file = process.argv[2];
    if (!file) throw Error('SCRIPT_AUSENTE');

    const source = fs.readFileSync(file, 'utf8');
    const failures = inspect(source);

    console.log(JSON.stringify({
      protocolo: 'RFP-PRE-01',
      tipo: 'analise-estatica-parcial',
      script: file,
      sha256: sha(fs.readFileSync(file)),
      falhas: failures,
      aprovado: failures.length === 0
    }, null, 2));

    process.exitCode = failures.length ? 1 : 0;
  } catch (e) {
    console.error(e.message);
    process.exitCode = 1;
  }
}

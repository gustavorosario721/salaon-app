'use strict';

// Gera somente o hash PBKDF2 compatível com src/auth.js.
// Não conecta ao banco e não cria nem altera registros.
const crypto = require('node:crypto');
const { StringDecoder } = require('node:string_decoder');

if (!process.stdin.isTTY || typeof process.stdin.setRawMode !== 'function') {
  console.error('Execute este comando em um terminal interativo.');
  process.exit(1);
}

const decoder = new StringDecoder('utf8');
process.stdout.write('Senha da conta demonstrativa (mínimo 12 caracteres): ');
let password = '';
process.stdin.setRawMode(true);
process.stdin.resume();

function finish() {
  process.stdin.setRawMode(false);
  process.stdin.pause();
  process.stdout.write('\\n');
  if (password.length < 12) {
    password = '';
    console.error('A senha precisa ter pelo menos 12 caracteres.');
    process.exitCode = 1;
    return;
  }
  const salt = crypto.randomBytes(16);
  const key = crypto.pbkdf2Sync(password, salt, 260000, 32, 'sha256');
  const hash = 'pbkdf2$260000$' + salt.toString('hex') + '$' + key.toString('hex');
  password = '';
  console.log('Copie este hash para v_password_hash em database/seeds/demo.sql:');
  console.log(hash);
}

process.stdin.on('data', (chunk) => {
  for (const character of decoder.write(chunk)) {
    if (character === '\u0003') {
      process.stdin.setRawMode(false);
      process.stdout.write('\\nCancelado.\\n');
      process.exit(130);
    }
    if (character === '\r' || character === '\n') {
      finish();
      return;
    }
    if (character === '\b' || character === '\u007f') {
      password = password.slice(0, -1);
      continue;
    }
    if (character >= ' ') password += character;
  }
});

#!/usr/bin/env node
// Envoie dist/<nom>.zip à un site Ghost par l'API Admin, puis active le thème.
// Sans dépendance : JWT signé avec node:crypto, envoi avec fetch (Node 22+).
//
//   GHOST_ADMIN_API_URL=https://blog.savoire.net \
//   GHOST_ADMIN_API_KEY=<id>:<secret> \
//   node scripts/deploy-theme.mjs [chemin/du/theme.zip]
//
// Lancer `pnpm test:ci` avant (construit le zip et le passe à gscan).

import {createHmac} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {basename} from 'node:path';

const url = (process.env.GHOST_ADMIN_API_URL || '').replace(/\/+$/, '');
const key = process.env.GHOST_ADMIN_API_KEY || '';
const pkg = JSON.parse(await readFile(new URL('../package.json', import.meta.url), 'utf8'));
const file = process.argv[2] || `dist/${pkg.name}.zip`;

if (!url || !key.includes(':')) {
    console.error('GHOST_ADMIN_API_URL et GHOST_ADMIN_API_KEY (id:secret) sont requis.');
    process.exit(1);
}

function token() {
    const [id, secret] = key.split(':');
    const b64 = obj => Buffer.from(JSON.stringify(obj)).toString('base64url');
    const now = Math.floor(Date.now() / 1000);
    const unsigned = `${b64({alg: 'HS256', typ: 'JWT', kid: id})}.${b64({iat: now, exp: now + 300, aud: '/admin/'})}`;
    const signature = createHmac('sha256', Buffer.from(secret, 'hex')).update(unsigned).digest('base64url');
    return `${unsigned}.${signature}`;
}

async function call(method, path, body) {
    const res = await fetch(`${url}/ghost/api/admin${path}`, {
        method,
        headers: {Authorization: `Ghost ${token()}`, 'Accept-Version': 'v6.0'},
        body
    });
    const text = await res.text();
    if (!res.ok) {
        throw new Error(`${method} ${path} : ${res.status} ${text.slice(0, 500)}`);
    }
    return JSON.parse(text);
}

const form = new FormData();
form.append('file', new Blob([await readFile(file)], {type: 'application/zip'}), basename(file));

const uploaded = await call('POST', '/themes/upload/', form);
const name = uploaded.themes[0].name;
console.log(`Thème envoyé : ${name}`);

await call('PUT', `/themes/${encodeURIComponent(name)}/activate/`);
console.log(`Thème activé sur ${url}`);

import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../src/app.mjs';

let server;
let baseUrl;
before(async () => {
  server = createApp();
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});
after(async () => {
  await new Promise((resolve, reject) => server.close(err => err ? reject(err) : resolve()));
});

test('la page d’accueil renvoie du HTML', async () => {
  const response = await fetch(baseUrl);
  assert.equal(response.status, 200);
  assert.match(response.headers.get('content-type'), /text\/html/);
  assert.match(await response.text(), /Bienvenue sur CampusOps/);
});

test('la route de santé renvoie le statut ok', async () => {
  const response = await fetch(`${baseUrl}/health`);
  assert.equal(response.status, 200);
  assert.equal((await response.json()).status, 'ok');
});

test('la route info expose la configuration de base', async () => {
  const response = await fetch(`${baseUrl}/api/info`);
  const body = await response.json();
  assert.equal(response.status, 200);
  assert.equal(body.name, 'CampusOps');
  assert.ok(body.version);
});

test('une route inconnue renvoie une erreur 404', async () => {
  const response = await fetch(`${baseUrl}/route-inconnue`);
  assert.equal(response.status, 404);
  assert.equal((await response.json()).error, 'not_found');
});

test('les métriques exposent le compteur de requêtes', async () => {
  await fetch(`${baseUrl}/health`);
  const response = await fetch(`${baseUrl}/metrics`);
  const body = await response.text();
  assert.equal(response.status, 200);
  assert.match(body, /campusops_http_requests_total/);
});

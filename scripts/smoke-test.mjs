import { spawn } from 'node:child_process';
import { once } from 'node:events';
import net from 'node:net';

async function freePort() {
  const probe = net.createServer();
  probe.listen(0, '127.0.0.1');
  await once(probe, 'listening');
  const port = probe.address().port;
  await new Promise(resolve => probe.close(resolve));
  return port;
}

const port = await freePort();
const child = spawn(process.execPath, ['dist/server.mjs'], {
  env: { ...process.env, PORT: String(port), NODE_ENV: 'test' },
  stdio: ['ignore', 'pipe', 'pipe']
});
let output = '';
child.stdout.on('data', chunk => output += chunk.toString());
child.stderr.on('data', chunk => output += chunk.toString());
try {
  let response;
  for (let attempt = 0; attempt < 30; attempt += 1) {
    try { response = await fetch(`http://127.0.0.1:${port}/health`); break; }
    catch { await new Promise(resolve => setTimeout(resolve, 200)); }
  }
  if (!response?.ok) throw new Error(`Health check échoué. Sortie du serveur : ${output}`);
  console.log(`Smoke test OK : HTTP ${response.status} sur le port ${port}.`);
} finally {
  child.kill('SIGTERM');
  await Promise.race([once(child, 'exit'), new Promise(resolve => setTimeout(resolve, 1500))]);
}

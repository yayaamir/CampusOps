import { createServer } from 'node:http';
import os from 'node:os';

const html = `<!doctype html>
<html lang="fr">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>CampusOps | Tableau de bord pédagogique</title>
  <style>
    :root{font-family:Inter,system-ui,Segoe UI,Arial,sans-serif;color:#172033;background:#f2f5fa}
    *{box-sizing:border-box}body{margin:0}.top{background:#13223b;color:#fff;padding:22px 7vw;display:flex;align-items:center;justify-content:space-between;gap:18px;flex-wrap:wrap}
    .brand{font-size:21px;font-weight:800;letter-spacing:.2px}.pill{border:1px solid #50709a;border-radius:999px;padding:7px 12px;color:#d9e7ff;font-size:12px}
    main{max-width:1100px;margin:42px auto;padding:0 24px}.eyebrow{font-size:12px;font-weight:800;letter-spacing:1.5px;color:#3a6bb4;text-transform:uppercase}
    h1{font-size:clamp(30px,4vw,46px);margin:10px 0;color:#13223b}.intro{font-size:17px;color:#56647a;max-width:720px;line-height:1.6}
    .grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:18px;margin:28px 0}.card{background:#fff;border:1px solid #e2e8f0;border-radius:16px;padding:21px;box-shadow:0 8px 25px #1d35570a}
    .card small{color:#64748b;font-weight:700}.value{font-size:25px;font-weight:800;margin:8px 0;color:#13223b}.status{display:inline-block;border-radius:7px;background:#dcfce7;color:#166534;padding:6px 10px;font-weight:700;font-size:12px}
    .actions{display:flex;gap:12px;flex-wrap:wrap;margin-top:22px}.btn{border:0;border-radius:9px;padding:12px 17px;background:#2459a8;color:white;font-weight:700;text-decoration:none}.btn.secondary{background:#e5edf9;color:#1e4072}
    footer{margin-top:44px;border-top:1px solid #dce4ef;padding:18px 0;color:#64748b;font-size:13px}
  </style>
</head>
<body>
  <header class="top"><div class="brand">CampusOps <span style="color:#80b4ff">●</span></div><div class="pill">APPLICATION DE DÉMONSTRATION DEVOPS</div></header>
  <main>
    <div class="eyebrow">Centre de services numériques</div>
    <h1>Bienvenue sur CampusOps</h1>
    <p class="intro">Une application volontairement simple pour apprendre à versionner, tester, construire, conteneuriser, déployer et superviser un service web.</p>
    <div class="grid">
      <section class="card"><small>ÉTAT DE L'APPLICATION</small><div class="value"><span class="status">OPÉRATIONNEL</span></div><div>La route de santé répond correctement.</div></section>
      <section class="card"><small>VERSION</small><div class="value" id="version">1.0.0</div><div>Version fournie par la configuration.</div></section>
      <section class="card"><small>ENVIRONNEMENT</small><div class="value" id="environment">development</div><div>Paramètre défini au démarrage.</div></section>
    </div>
    <div class="actions"><a class="btn" href="/health">Vérifier la santé</a><a class="btn secondary" href="/api/info">Consulter les informations JSON</a><a class="btn secondary" href="/metrics">Voir les métriques</a></div>
    <footer>CampusOps · Projet pédagogique DevOps · Ne pas utiliser tel quel comme application métier en production.</footer>
  </main>
  <script>
    fetch('/api/info').then(r=>r.json()).then(d=>{document.querySelector('#version').textContent=d.version;document.querySelector('#environment').textContent=d.environment}).catch(()=>{});
  </script>
</body></html>`;

export function createApp() {
  const counters = new Map();
  const server = createServer(async (req, res) => {
    const started = process.hrtime.bigint();
    const url = new URL(req.url ?? '/', 'http://localhost');
    let status = 200;
    const send = (code, body, type = 'application/json; charset=utf-8') => {
      status = code;
      res.writeHead(code, { 'content-type': type, 'cache-control': 'no-store' });
      res.end(body);
    };
    const json = (code, value) => send(code, JSON.stringify(value, null, 2));

    if (req.method === 'GET' && url.pathname === '/') {
      send(200, html, 'text/html; charset=utf-8');
    } else if (req.method === 'GET' && url.pathname === '/health') {
      json(200, { status: 'ok', uptime_seconds: Math.floor(process.uptime()) });
    } else if (req.method === 'GET' && url.pathname === '/api/info') {
      json(200, {
        name: 'CampusOps',
        version: process.env.APP_VERSION || '1.0.0',
        environment: process.env.NODE_ENV || 'development',
        hostname: os.hostname(),
        node: process.version
      });
    } else if (req.method === 'GET' && url.pathname === '/metrics') {
      const lines = ['# HELP campusops_http_requests_total Nombre de requêtes HTTP reçues.', '# TYPE campusops_http_requests_total counter'];
      for (const [key, value] of counters.entries()) {
        const [method, route, code] = key.split('|');
        lines.push(`campusops_http_requests_total{method="${method}",route="${route}",status="${code}"} ${value}`);
      }
      lines.push('# HELP campusops_process_uptime_seconds Durée de fonctionnement du processus.', '# TYPE campusops_process_uptime_seconds gauge');
      lines.push(`campusops_process_uptime_seconds ${process.uptime().toFixed(2)}`);
      send(200, `${lines.join('\n')}\n`, 'text/plain; version=0.0.4; charset=utf-8');
    } else {
      json(404, { error: 'not_found', message: 'La ressource demandée est introuvable.' });
    }

    const key = `${req.method}|${url.pathname}|${status}`;
    counters.set(key, (counters.get(key) || 0) + 1);
    const durationMs = Number(process.hrtime.bigint() - started) / 1e6;
    console.log(JSON.stringify({ level: 'info', timestamp: new Date().toISOString(), method: req.method, path: url.pathname, status, duration_ms: Number(durationMs.toFixed(2)) }));
  });
  return server;
}

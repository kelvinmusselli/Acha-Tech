// Gera 3 dias de histórico simulado em publish-demo/ para ver o painel (senha: demo).
import { rmSync } from 'node:fs';
import { runOnce } from '../src/run.ts';
import { createDemoFetch } from '../src/demo.ts';
import { loadConfig } from '../src/config.ts';
const config = loadConfig();
const dataPath = 'publish-demo/data.enc.json';
rmSync('publish-demo', { recursive: true, force: true });
const fetcher = createDemoFetch();
const env = { shopeeAppId: 'demo', shopeeSecret: 'demo', telegramToken: 'demo', telegramOwnerId: null, dashboardPassword: 'demo', anthropicKey: null, demo: true };
const end = Date.now();
for (let t = end - 3 * 86_400_000; t <= end; t += 15 * 60_000) {
  await runOnce({ config, env, dataPath, fetcher, now: () => new Date(t), sleep: async () => {} });
}
console.log('Histórico de demonstração gerado em publish-demo/ (senha: demo)');

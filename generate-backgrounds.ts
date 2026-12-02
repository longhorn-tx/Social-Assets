// Generates the clean (no-text) carousel backgrounds with Higgsfield Seedream 5.0 Pro.
// Usage: npx tsx generate-backgrounds.ts <carousel-dir> [slide ids...]
import { config as loadEnv } from 'dotenv';
import { higgsfield, config } from '@higgsfield/client/v2';
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';

loadEnv({ path: '.env.local', quiet: true });
config({ credentials: process.env.HF_CREDENTIALS ?? 'proxy:injected' });

const dir = process.argv[2];
if (!dir) throw new Error('Usage: npx tsx generate-backgrounds.ts <carousel-dir> [slide ids...]');
const prompts: Record<string, string> = JSON.parse(await readFile(path.join(dir, 'prompts.json'), 'utf8'));
const only = process.argv.slice(3);
const ids = Object.keys(prompts).filter((id) => only.length === 0 || only.includes(id));

const results = await Promise.allSettled(ids.map(async (id) => {
  const r: any = await higgsfield.subscribe('bytedance/seedream/v5.0/pro/text-to-image', {
    input: { prompt: prompts[id], aspect_ratio: '3:4', resolution: '2k' },
    withPolling: true,
  });
  const url = r.images?.[0]?.url ?? r.jobs?.[0]?.results?.raw?.url;
  if (r.status && r.status !== 'completed' || !url) throw new Error(`Slide ${id}: status ${r.status}`);
  const buf = Buffer.from(await (await fetch(url)).arrayBuffer());
  const out = path.join(dir, 'backgrounds', `${id}.${url.split('?')[0].split('.').pop()}`);
  await writeFile(out, buf);
  console.log(`Slide ${id} -> ${out}`);
}));
const failed = results.flatMap((r, i) => (r.status === 'rejected' ? [`${ids[i]}: ${r.reason?.message ?? r.reason}`] : []));
if (failed.length) { console.error('Failed:\n' + failed.join('\n')); process.exit(1); }

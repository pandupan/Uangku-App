/**
 * Menentukan versi rilis berikutnya lalu menuliskannya ke app.json (tidak di-commit).
 *
 * - Versi: patch dari tag vX.Y.Z tertinggi dinaikkan satu. Untuk loncat versi (misalnya 1.1.0),
 *   cukup ubah `version` di app.json menjadi lebih tinggi dari rilis terakhir.
 * - versionCode: jumlah commit, supaya selalu naik dan HP menerimanya sebagai pembaruan.
 */
import { execFileSync } from 'node:child_process';
import { appendFileSync, readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const parse = (text) => /^v?(\d+)\.(\d+)\.(\d+)$/.exec(text.trim())?.slice(1).map(Number) ?? null;
const compare = (a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2];

export function nextVersion(appVersion, tags) {
  const wanted = parse(appVersion);
  if (!wanted) throw new Error(`Versi di app.json harus berbentuk X.Y.Z, bukan "${appVersion}".`);
  const latest = tags.map(parse).filter(Boolean).sort(compare).at(-1);
  if (!latest || compare(wanted, latest) > 0) return wanted.join('.');
  return [latest[0], latest[1], latest[2] + 1].join('.');
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const git = (...args) => execFileSync('git', args, { encoding: 'utf8' });
  const app = JSON.parse(readFileSync('app.json', 'utf8'));
  const version = nextVersion(app.expo.version, git('tag', '--list', 'v*').split('\n').filter(Boolean));
  const versionCode = Number(git('rev-list', '--count', 'HEAD'));
  app.expo.version = version;
  app.expo.android.versionCode = versionCode;
  writeFileSync('app.json', `${JSON.stringify(app, null, 2)}\n`);
  console.log(`Versi ${version}, versionCode ${versionCode}`);
  if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `version=${version}\n`);
}

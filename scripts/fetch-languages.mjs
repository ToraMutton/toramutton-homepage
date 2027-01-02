/**
 * Works のカードに出す「言語の割合」を GitHub から取ってくるスクリプト。
 *
 *   npm run languages
 *
 * src/data/works.ts に書いてある GitHub のリポジトリを読み、上位 3 言語を
 * src/data/work-languages.json に書き出す。ビルド時にはネットへ出ないので、
 * 更新したいときに実行して、JSON をコミットする。
 * 取得に失敗したリポジトリは、前回の値をそのまま残す。
 */
import fs from "node:fs/promises";
import path from "node:path";

const ROOT = path.resolve(import.meta.dirname, "..");
const WORKS_PATH = path.join(ROOT, "src/data/works.ts");
const OUT_PATH = path.join(ROOT, "src/data/work-languages.json");
const TOP = 3;

const source = await fs.readFile(WORKS_PATH, "utf8");
const repos = [...source.matchAll(/github:\s*"https:\/\/github\.com\/([\w.-]+\/[\w.-]+?)\/?"/g)].map((m) => m[1]);
const prev = await fs.readFile(OUT_PATH, "utf8").then(JSON.parse, () => ({}));

const result = {};
for (const repo of repos) {
  const key = `https://github.com/${repo}`;
  try {
    const res = await fetch(`https://api.github.com/repos/${repo}/languages`, {
      headers: { Accept: "application/vnd.github+json" },
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const entries = Object.entries(await res.json()).sort(([, a], [, b]) => b - a);
    const total = entries.reduce((sum, [, bytes]) => sum + bytes, 0);
    result[key] = entries
      .slice(0, TOP)
      .map(([name, bytes]) => ({ name, percent: Math.round((bytes / total) * 1000) / 10 }));
    console.log(`  ✓ ${repo} — ${result[key].map((l) => `${l.name} ${l.percent}%`).join(" / ")}`);
  } catch (e) {
    console.warn(`  ✗ ${repo} — ${e.message}`);
    if (prev[key]) result[key] = prev[key];
  }
}

await fs.writeFile(OUT_PATH, `${JSON.stringify(result, null, 2)}\n`);

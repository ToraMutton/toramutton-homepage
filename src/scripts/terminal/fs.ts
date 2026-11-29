// ターミナルの中の「ファイル」。本体のデータ(TermData)から組み立てる。
//
//   /home/toramutton(~)
//     profile  skills  interests  certs  timeline  env/  works/  blog/  links/  social/
//     .bash_history(隠しネタの入口)  .secret
//   /usr/games … sl cmatrix
//   /etc       … os-release hostname
//   /dev       … null urandom
//
// ls で並んだ名前を押すと、ディレクトリなら ls、ファイルなら cat、プログラムなら実行になる。
import { BASH_HISTORY, GAMES, OS_NAME } from "../../data/terminal";
import { ageOn, dotDate } from "../../utils/age";
import { todayJST } from "../../utils/countdown";
import type { Ctx, TermData } from "./types";

export type FsNode =
  | { kind: "dir"; name: string; children: FsNode[]; hidden?: boolean; rows?: boolean }
  | { kind: "file"; name: string; hidden?: boolean; cat: (ctx: Ctx) => void }
  | {
      kind: "link";
      name: string;
      href: string;
      label: string;
      /** 名前の前に出す補足(記事の日付) */
      meta?: string;
      /** 名前の後ろに出す補足(記事の掲載先) */
      note?: string;
      external: boolean;
      reload?: boolean;
    }
  | { kind: "bin"; name: string; run: string };

export type Dir = Extract<FsNode, { kind: "dir" }>;

export const HOME = ["home", "toramutton"];

/** 年齢を「年.か月」にしたもの(uname や os-release のバージョンに使う) */
export function ageVersion(birthday: string, today = todayJST()): string {
  const years = ageOn(birthday, today);
  const [, bm, bd] = birthday.split("-").map(Number);
  const [, tm, td] = today.split("-").map(Number);
  const months = (tm - bm + 12 - (td < bd ? 1 : 0)) % 12;
  return `${years}.${months}`;
}

/** 経歴の行に付ける、それっぽいコミットの番号(日付と内容から毎回同じものを作る) */
function shortHash(s: string) {
  let h = 2166136261;
  for (const ch of s) h = Math.imul(h ^ (ch.codePointAt(0) ?? 0), 16777619);
  return (h >>> 0).toString(16).padStart(8, "0").slice(0, 7);
}

const dir = (name: string, children: FsNode[], extra: Partial<Dir> = {}): Dir => ({ kind: "dir", name, children, ...extra });
const file = (name: string, cat: (ctx: Ctx) => void, hidden = false): FsNode => ({ kind: "file", name, cat, hidden });

export function buildFs(data: TermData): Dir {
  const { profile } = data;

  const home = dir("toramutton", [
    file("profile", (ctx) => {
      const age = String(ageOn(profile.birthday, todayJST()));
      // 押すとコピー(クリックの処理は index.ts の [data-copy])
      const uuid = document.createElement("button");
      uuid.type = "button";
      uuid.className = "term-copy";
      uuid.dataset.copy = profile.uuid;
      uuid.textContent = profile.uuid;
      ctx.out.kv([
        ["Name", `${profile.kana} / ${profile.kanji} / ${profile.handle}`],
        ["Univ", profile.univ],
        ["Club", profile.club],
        ["MBTI", profile.mbti],
        ["Birthday", dotDate(profile.birthday)],
        ["Age", age],
        ["UUID", uuid],
      ]);
    }),
    file("skills", (ctx) => {
      ctx.out.list(
        data.skills.map((s) => Object.assign(document.createElement("span"), { className: "term-item", textContent: s })),
        { grid: true },
      );
    }),
    file("interests", (ctx) => {
      ctx.out.kv(data.interests.map((i) => [i.section, i.items.join(" / ")]));
    }),
    file("certs", (ctx) => {
      for (const c of data.certs) ctx.out.row([span(c.date, "term-dim"), `  ${c.name}`]);
    }),
    file("timeline", (ctx) => gitLog(ctx)),
    dir(
      "env",
      data.env.map((block) =>
        file(block.section, (ctx) => {
          if (block.meta) ctx.out.line(block.meta, "term-dim");
          ctx.out.kv(block.rows.map((r) => [r.k, r.v]));
          if (block.link) ctx.out.row(["→ ", ctx.out.link(block.link.tag, block.link.href)]);
        }),
      ),
    ),
    dir(
      "works",
      data.works.map((w) =>
        file(w.slug, (ctx) => {
          ctx.out.row([
            span(w.name, "term-strong"),
            span(`  ${w.year}${w.status === "in-progress" ? " · 制作中" : ""}`, "term-dim"),
          ]);
          ctx.out.line(w.tags.join(" / "), "term-dim");
          ctx.out.line(w.description);
          const links: Node[] = [];
          if (w.url) links.push(ctx.out.link("公開ページ", w.url, { external: !w.url.startsWith("https://toramutton.me") }));
          if (w.github) links.push(ctx.out.link("GitHub", w.github, { external: true }));
          if (links.length) ctx.out.row(links.flatMap((l, i) => (i ? ["  ", l] : ["→ ", l])));
        }),
      ),
    ),
    dir(
      "blog",
      data.posts.map((p) => ({
        kind: "link" as const,
        name: p.title,
        label: p.title,
        href: p.url,
        meta: p.date,
        note: p.source,
        external: !p.url.startsWith("/"),
      })),
      { rows: true },
    ),
    dir(
      "links",
      data.links.map((l) => ({ kind: "link" as const, name: l.name, label: l.name, href: l.url, external: true })),
    ),
    dir(
      "social",
      data.socials.map((s) => ({ kind: "link" as const, name: s.name, label: s.name, href: s.url, external: true })),
    ),
    file(
      ".bash_history",
      (ctx) => {
        ctx.out.list(BASH_HISTORY.map((c) => ctx.out.run(c, c)));
      },
      true,
    ),
    file(
      ".secret",
      (ctx) => {
        ctx.out.line("404 のページには、回線をつなぐミニゲームがあります");
        ctx.out.row(["→ ", ctx.out.link("/reconnect", "/reconnect")]);
      },
      true,
    ),
  ]);

  return dir("", [
    dir("dev", [
      file("null", () => {}),
      file("urandom", (ctx) => void import("./games").then((g) => g.flood(ctx, "urandom"))),
    ]),
    dir("etc", [
      file("hostname", (ctx) => void ctx.out.line(profile.handle)),
      file("os-release", (ctx) => {
        const v = ageVersion(profile.birthday);
        for (const l of [
          `NAME="${OS_NAME}"`,
          `PRETTY_NAME="${OS_NAME} >ω<"`,
          `ID=${profile.handle}`,
          "ID_LIKE=arch",
          `VERSION_ID=${v}`,
          'HOME_URL="https://toramutton.me"',
        ])
          ctx.out.line(l);
      }),
    ]),
    dir("home", [home]),
    dir("usr", [dir("games", GAMES.map((g) => ({ kind: "bin" as const, name: g.name, run: g.run })))]),
  ]);
}

function span(text: string, cls: string) {
  return Object.assign(document.createElement("span"), { className: cls, textContent: text });
}

/** 経歴を git log 風に出す(cat ~/timeline と git log の両方で使う) */
export function gitLog(ctx: Ctx) {
  ctx.data.timeline.forEach((t, i) => {
    const parts: (string | Node)[] = [span(shortHash(t.date + t.desc), "term-hash")];
    if (i === 0) parts.push(span(" (HEAD -> main)", "term-accent"));
    parts.push(span(`  ${t.date}`, "term-dim"), `  ${t.desc}`);
    ctx.out.row(parts);
  });
}

// =====================================================
// パス
// =====================================================

/** "~/works" や "../etc" を、/ からの各段の配列にする */
export function resolve(cwd: string[], path: string): string[] {
  let parts: string[];
  if (path === "~") parts = [...HOME];
  else if (path.startsWith("~/")) parts = [...HOME, ...path.slice(2).split("/")];
  else if (path.startsWith("/")) parts = path.split("/");
  else parts = [...cwd, ...path.split("/")];
  const out: string[] = [];
  for (const p of parts) {
    if (!p || p === ".") continue;
    if (p === "..") out.pop();
    else out.push(p);
  }
  return out;
}

export function lookup(root: Dir, parts: string[]): FsNode | null {
  let node: FsNode = root;
  for (const p of parts) {
    if (node.kind !== "dir") return null;
    const next: FsNode | undefined = node.children.find((c) => c.name === p || c.name.toLowerCase() === p.toLowerCase());
    if (!next) return null;
    node = next;
  }
  return node;
}

/** 表示用のパス。ホームの中は ~ で始める */
export function display(parts: string[]): string {
  if (HOME.every((p, i) => parts[i] === p)) {
    const rest = parts.slice(HOME.length);
    return rest.length ? `~/${rest.join("/")}` : "~";
  }
  return `/${parts.join("/")}`;
}

/** ls で並べる名前(ディレクトリは末尾に /) */
export const entryName = (n: FsNode) => (n.kind === "dir" ? `${n.name}/` : n.name);

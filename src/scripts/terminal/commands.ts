// ミニターミナルのコマンド。名前 → 動き。
// 文言の多くは src/data/terminal.ts にある。動きの重いネタ(sl・cmatrix など)は games.ts、
// sudo rm -rf / の崩壊は collapse.ts にあり、実行したときに初めて読み込む。
import { navigate } from "astro:transitions/client";
import { HELP_GROUPS, HELP_HINT, MAN, NOT_ARCH, SUDO_DENIED, TOP_PROCS } from "../../data/terminal";
import { daysBetween, todayJST } from "../../utils/countdown";
import { ageVersion, display, entryName, gitLog, lookup, resolve, type Dir, type FsNode } from "./fs";
import type { Ctx } from "./types";

export type Handler = (args: string[], ctx: Ctx) => void | Promise<void>;

const pick = <T>(list: T[]) => list[Math.floor(Math.random() * list.length)];

const span = (text: string, cls: string) =>
  Object.assign(document.createElement("span"), { className: cls, textContent: text });

const err = (ctx: Ctx, text: string) => void ctx.out.line(text, "term-err");

/** 日本時間の時刻・曜日など */
function nowJST() {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-US", {
      timeZone: "Asia/Tokyo",
      weekday: "short",
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hourCycle: "h23",
    })
      .formatToParts(new Date())
      .map((p) => [p.type, p.value]),
  );
  return {
    ...parts,
    time: `${parts.hour}:${parts.minute}:${parts.second}`,
  } as Record<string, string> & { time: string };
}

// =====================================================
// ls / tree
// =====================================================
const perm = (n: FsNode) => (n.kind === "dir" ? "drwxr-xr-x" : n.kind === "bin" ? "-rwxr-xr-x" : "-rw-r--r--");

/** ls に並べる 1 項目。押すと、ディレクトリは ls・ファイルは cat・プログラムは実行 */
function entry(ctx: Ctx, node: FsNode, parts: string[], long: boolean): HTMLElement {
  const path = display(parts);
  let el: HTMLElement;
  if (node.kind === "dir") el = ctx.out.run(entryName(node), `ls ${path}`, "term-dir");
  else if (node.kind === "file") el = ctx.out.run(node.name, `cat ${path}`);
  else if (node.kind === "bin") el = ctx.out.run(node.name, node.run, "term-bin");
  else el = ctx.out.link(node.label, node.href, { external: node.external, reload: node.reload });
  const item = span("", "term-item");
  if (long) item.append(span(`${perm(node)}  `, "term-dim"));
  if (node.kind === "link" && node.meta) item.append(span(`${node.meta}  `, "term-dim"));
  item.append(el);
  if (node.kind === "link" && node.note) item.append(span(`  ${node.note}`, "term-dim term-note"));
  return item;
}

const isHidden = (n: FsNode) => n.name.startsWith(".") || ("hidden" in n && n.hidden === true);

function listDir(ctx: Ctx, dir: Dir, parts: string[], all: boolean, long: boolean) {
  const items: HTMLElement[] = [];
  if (all) items.push(span(".", "term-item term-dim"), span("..", "term-item term-dim"));
  for (const c of dir.children) if (all || !isHidden(c)) items.push(entry(ctx, c, [...parts, c.name], long));
  if (items.length) ctx.out.list(items, { grid: !dir.rows && !long });
}

function tree(ctx: Ctx) {
  const home = lookup(ctx.fs, ["home", "toramutton"]) as Dir;
  const items: HTMLElement[] = [span("~", "term-item")];
  const visible = home.children.filter((c) => !isHidden(c));
  visible.forEach((c, i) => {
    const last = i === visible.length - 1;
    const parts = ["home", "toramutton", c.name];
    const item = entry(ctx, c, parts, false);
    item.prepend(span(last ? "└── " : "├── ", "term-dim"));
    // 中身の多いディレクトリは数だけ。env は少ないので中まで見せる
    if (c.kind === "dir" && c.name !== "env") item.append(span(`  (${c.children.length})`, "term-dim"));
    items.push(item);
    if (c.kind === "dir" && c.name === "env") {
      c.children.forEach((g, j) => {
        const sub = entry(ctx, g, [...parts, g.name], false);
        sub.prepend(span(`${last ? "    " : "│   "}${j === c.children.length - 1 ? "└── " : "├── "}`, "term-dim"));
        items.push(sub);
      });
    }
  });
  ctx.out.list(items);
}

// =====================================================
// 今日の一曲(曲名を記号から左へ順に確定させる)
// =====================================================
const SCRAMBLE = "!<>-_\\/[]{}=+*^?#";

async function music(ctx: Ctx) {
  // 290 曲ぶんのデータは、使うときまで読み込まない
  const { songs } = await import("../../data/songs");
  const song = pick(songs);
  const text = `♪ ${song.title}`;
  const title = ctx.out.line("", "term-music-title");
  ctx.out.line(`${song.artist} · ${song.year}`, "term-dim");
  if (ctx.reduceMotion) {
    title.textContent = text;
    return;
  }
  const total = 18;
  for (let frame = 1; frame <= total; frame++) {
    const settled = Math.floor((frame / total) * text.length);
    title.textContent = [...text]
      .map((ch, i) => (i < settled || ch === " " ? ch : SCRAMBLE[Math.floor(Math.random() * SCRAMBLE.length)]))
      .join("");
    if (!(await ctx.sleep(34))) return;
  }
  title.textContent = text;
}

// =====================================================
// ページ移動
// =====================================================
const PAGES: Record<string, string> = {
  home: "/",
  blog: "/blog",
  about: "/about",
  links: "/links",
  advent: "/advent2026",
  retro: "/retro/",
};

// =====================================================
// コマンド一覧
// =====================================================
const games = () => import("./games");

export const commands: Record<string, Handler> = {
  help: (_a, ctx) => {
    ctx.out.kv(
      HELP_GROUPS.map((g) => {
        const cmds = span("", "term-help-cmds");
        g.cmds.forEach((c) => cmds.append(ctx.out.run(c, c)));
        return [g.title, cmds];
      }),
    );
    const [before, after] = HELP_HINT.split("ls -a");
    ctx.out.row(after === undefined ? [HELP_HINT] : [before, ctx.out.run("ls -a", "ls -a"), after], "term-dim");
  },

  ls: (args, ctx) => {
    const flags = args.filter((a) => a.startsWith("-")).join("");
    const path = args.find((a) => !a.startsWith("-")) ?? ".";
    const parts = resolve(ctx.cwd, path);
    const node = lookup(ctx.fs, parts);
    if (!node) return err(ctx, `ls: cannot access '${path}': No such file or directory`);
    if (node.kind !== "dir") return void ctx.out.list([entry(ctx, node, parts, flags.includes("l"))]);
    listDir(ctx, node, parts, flags.includes("a"), flags.includes("l"));
  },

  cat: (args, ctx) => {
    if (!args.length) return err(ctx, "cat: ファイル名を指定してね(例: cat profile)");
    for (const path of args) {
      const node = lookup(ctx.fs, resolve(ctx.cwd, path));
      if (!node) err(ctx, `cat: ${path}: No such file or directory`);
      else if (node.kind === "dir") err(ctx, `cat: ${path}: Is a directory`);
      else if (node.kind === "file") node.cat(ctx);
      // 実行ファイルの中身は読めない(cat -v で見たときの書き方)
      else if (node.kind === "bin") ctx.out.line("^?ELF^B^A^A^@^@^@^@^@^@^@^@^@^C^@>^@^A^@^@^@@^@^@^@^@^@^@^@8^@^M^@@^@^^^@^]^@", "term-dim");
      else ctx.out.row(["→ ", ctx.out.link(node.label, node.href, { external: node.external })]);
    }
  },

  cd: (args, ctx) => {
    const path = args[0] ?? "~";
    const parts = resolve(ctx.cwd, path);
    const node = lookup(ctx.fs, parts);
    if (!node) return err(ctx, `cd: ${path}: No such file or directory`);
    if (node.kind !== "dir") return err(ctx, `cd: ${path}: Not a directory`);
    ctx.setCwd(parts);
  },

  pwd: (_a, ctx) => void ctx.out.line(`/${ctx.cwd.join("/")}`),

  tree: (_a, ctx) => tree(ctx),

  open: (args, ctx) => {
    const key = (args[0] ?? "").replace(/^\/+|\/+$/g, "").toLowerCase();
    if (!key) {
      const cmds = span("", "term-help-cmds");
      Object.keys(PAGES).forEach((k) => cmds.append(ctx.out.run(k, `open ${k}`)));
      ctx.out.row(["usage: open ", cmds]);
      return;
    }
    const href = PAGES[key] ?? PAGES[key.replace(/2026$/, "")];
    if (!href) return err(ctx, `open: ${args[0]}: そのページはありません`);
    if (location.pathname.replace(/\/$/, "") === href.replace(/\/$/, "")) return void ctx.out.line("いまここにいます");
    ctx.out.line(`→ ${href}`, "term-dim");
    // /retro は見た目が全く違うページなので、ClientRouter を使わず普通に読み込む
    if (key === "retro") location.assign(href);
    else void navigate(href);
  },

  fastfetch: (_a, ctx) => ctx.fastfetch(),

  music: (_a, ctx) => music(ctx),

  history: (args, ctx) => {
    if (args[0] === "-c") return ctx.clearHistory();
    ctx.out.list(
      ctx.history.map((c, i) => {
        const item = span(`${String(i + 1).padStart(4)}  `, "term-item term-dim");
        item.append(ctx.out.run(c, c));
        return item;
      }),
    );
  },

  man: (args, ctx) => {
    if (!args[0]) return void ctx.out.line("What manual page do you want?");
    const desc = MAN[args[0]];
    if (!desc) return err(ctx, `No manual entry for ${args[0]}`);
    ctx.out.row([span(args[0], "term-strong"), ` - ${desc}`]);
  },

  echo: (args, ctx) => {
    const vars: Record<string, string> = {
      $USER: ctx.data.profile.handle,
      $HOME: "/home/toramutton",
      $PWD: `/${ctx.cwd.join("/")}`,
      $HOSTNAME: ctx.data.profile.handle,
    };
    ctx.out.line(args.map((a) => a.replace(/\$[A-Z_]+/g, (v) => vars[v] ?? "")).join(" "));
  },

  whoami: (_a, ctx) => void ctx.out.line(ctx.sudo ? "root" : ctx.data.profile.handle),

  id: (_a, ctx) =>
    void ctx.out.line(
      ctx.sudo
        ? "uid=0(root) gid=0(root) groups=0(root)"
        : "uid=1000(toramutton) gid=1000(toramutton) groups=1000(toramutton),998(wheel)",
    ),

  hostname: (_a, ctx) => void ctx.out.line(ctx.data.profile.handle),

  uptime: (_a, ctx) => {
    const today = todayJST();
    const days = daysBetween(ctx.data.uptimes[0]?.since ?? ctx.data.profile.birthday, today);
    ctx.out.line(` ${nowJST().time} up ${days} days,  2 users,  load average: 0.42, 0.33, 0.27`);
    for (const u of ctx.data.uptimes) {
      ctx.out.row([span(u.label, "term-dim"), `  ${daysBetween(u.since, today).toLocaleString()} 日`]);
    }
  },

  date: (_a, ctx) => {
    const n = nowJST();
    ctx.out.line(`${n.weekday} ${n.month} ${n.day.padStart(2)} ${n.time} JST ${n.year}`);
  },

  uname: (args, ctx) => {
    const flags = args.join("");
    const release = `${ageVersion(ctx.data.profile.birthday)}.0-toramutton`;
    const host = ctx.data.profile.handle;
    if (flags.includes("a")) ctx.out.line(`Linux ${host} ${release} #1 SMP PREEMPT_DYNAMIC x86_64 GNU/Linux`);
    else if (flags.includes("r")) ctx.out.line(release);
    else if (flags.includes("n")) ctx.out.line(host);
    else ctx.out.line("Linux");
  },

  who: (_a, ctx) => {
    const n = nowJST();
    ctx.out.line(`${ctx.data.profile.handle}  tty1   ${ctx.data.profile.birthday} 00:00`);
    ctx.out.row([`you         pts/0  ${todayJST()} ${n.hour}:${n.minute}  `, span("(あなた)", "term-dim")]);
  },

  ping: async (args, ctx) => {
    const host = args.find((a) => !a.startsWith("-"));
    if (!host) return err(ctx, "ping: usage error: Destination address required");
    const local = host === "localhost" || host.startsWith("127.");
    if (!local && !/^[\w-]+(\.[\w-]+)+$/.test(host)) return err(ctx, `ping: ${host}: Name or service not known`);
    let h = 0;
    for (const ch of host) h = (h * 31 + (ch.codePointAt(0) ?? 0)) >>> 0;
    const ip = local ? "127.0.0.1" : host === "toramutton.me" ? "76.76.21.21" : `${(h >>> 24) % 223 + 1}.${(h >>> 16) & 255}.${(h >>> 8) & 255}.${h & 255}`;
    const job = ctx.job("ctrl-c");
    ctx.out.line(`PING ${host} (${ip}) 56(84) bytes of data.`);
    let sent = 0;
    for (let i = 1; i <= 4; i++) {
      const t = local ? 0.03 + Math.random() * 0.02 : 8 + Math.random() * 9;
      sent++;
      ctx.out.line(`64 bytes from ${host} (${ip}): icmp_seq=${i} ttl=${local ? 64 : 57} time=${t.toFixed(local ? 3 : 1)} ms`);
      if (i < 4 && !(await ctx.sleep(1000, job.signal))) {
        ctx.out.line("^C");
        break;
      }
    }
    ctx.out.line(`--- ${host} ping statistics ---`);
    ctx.out.line(`${sent} packets transmitted, ${sent} received, 0% packet loss, time ${(sent - 1) * 1001}ms`);
    job.done();
  },

  git: (args, ctx) => {
    const [sub, ...rest] = args;
    if (!sub) return void ctx.out.line("usage: git [-v | --version] [-h | --help] <command> [<args>]");
    if (sub === "log") return gitLog(ctx);
    if (sub === "--version" || sub === "-v") return void ctx.out.line("git version 2.47.1");
    if (sub === "status") {
      ctx.out.line("On branch main");
      ctx.out.line("nothing to commit, working tree clean");
      return;
    }
    if (sub === "push" && rest.some((a) => a === "-f" || a.startsWith("--force"))) {
      ctx.out.row(["本当に? (y/N) ", ctx.out.run("y", "y", "term-key"), " ", ctx.out.run("N", "N", "term-key")]);
      ctx.capture((text) => {
        if (/^y(es)?$/i.test(text.trim())) {
          ctx.out.line("+ 2a7c1e9...0620bad main -> main (forced update)");
          ctx.out.line("過去を書き換えました", "term-dim");
        } else {
          ctx.out.line("Aborted.");
        }
        return true;
      });
      return;
    }
    err(ctx, `git: '${sub}' is not a git command. See 'git --help'.`);
  },

  sudo: async (args, ctx) => {
    if (!args.length) return void ctx.out.line("usage: sudo -h | -K | -k | -V");
    const [first] = args;
    if (["su", "-i", "-s", "passwd", "visudo"].includes(first)) return err(ctx, SUDO_DENIED);
    if (first === "-k" || first === "-K") {
      ctx.sudoAsked = false;
      return;
    }
    // cd はシェルの組み込みなので、本物の sudo では見つからない
    if (first === "cd" || !ctx.knows(args.join(" "))) return err(ctx, `sudo: ${first}: command not found`);
    if (!ctx.sudoAsked) {
      // 本物と同じく、打った文字は表示しない。パスワードは勝手に入る
      const job = ctx.job("ctrl-c");
      ctx.out.line("[sudo] password for toramutton: ");
      const ok = await ctx.sleep(1100, job.signal);
      job.done();
      if (!ok) return void ctx.out.line("sudo: a password is required");
      ctx.sudoAsked = true;
    }
    ctx.sudo = true;
    try {
      await ctx.exec(args.join(" "));
    } finally {
      ctx.sudo = false;
    }
  },

  rm: async (args, ctx) => {
    const flags = new Set<string>();
    const targets: string[] = [];
    let noPreserve = false;
    for (const a of args) {
      if (a === "--no-preserve-root") noPreserve = true;
      else if (a === "--recursive") flags.add("r");
      else if (a === "--force") flags.add("f");
      else if (a.startsWith("-") && a.length > 1 && !a.startsWith("--")) for (const c of a.slice(1)) flags.add(c.toLowerCase());
      else if (!a.startsWith("--")) targets.push(a);
    }
    if (!targets.length) return err(ctx, "rm: missing operand");
    const recursive = flags.has("r");
    const top = ["bin", "boot", "dev", "etc", "home", "usr"];

    // 本物の rm と同じく、/ を消すには --no-preserve-root が要る(/* はシェルが展開するので素通り)
    if (targets.includes("/") && recursive && !noPreserve) {
      err(ctx, "rm: it is dangerous to operate recursively on '/'");
      err(ctx, "rm: use --no-preserve-root to override this failsafe");
      return;
    }
    if ((targets.includes("/") && recursive) || targets.includes("/*")) {
      if (!recursive) return void top.forEach((d) => err(ctx, `rm: cannot remove '/${d}': Is a directory`));
      if (!ctx.sudo) return void top.forEach((d) => err(ctx, `rm: cannot remove '/${d}': Permission denied`));
      const { collapse } = await import("./collapse");
      return collapse(ctx);
    }
    for (const t of targets) {
      if (t === "/") {
        err(ctx, "rm: cannot remove '/': Is a directory");
        continue;
      }
      const node = lookup(ctx.fs, resolve(ctx.cwd, t));
      if (!node) {
        if (!flags.has("f")) err(ctx, `rm: cannot remove '${t}': No such file or directory`);
      } else if (node.kind === "dir" && !recursive) err(ctx, `rm: cannot remove '${t}': Is a directory`);
      else err(ctx, `rm: cannot remove '${t}': Read-only file system`);
    }
  },

  yay: async (args, ctx) => {
    const op = args.find((a) => a.startsWith("-")) ?? "-Syu";
    const pkgs = args.filter((a) => !a.startsWith("-"));
    if (/^-S[yu]*$/.test(op) && pkgs.length) {
      for (const p of pkgs) ctx.out.line(` -> No AUR package found for ${p}`);
      ctx.out.line(" -> Could not find all required packages:");
      for (const p of pkgs) ctx.out.line(`\t${p} (Target)`);
      return;
    }
    if (/^-Sy+u$/.test(op)) return (await games()).sync(ctx, true);
    err(ctx, "error: no operation specified (use -h for help)");
  },

  pacman: async (args, ctx) => {
    const op = args.find((a) => a.startsWith("-"));
    const pkgs = args.filter((a) => !a.startsWith("-"));
    if (!op) return err(ctx, "error: no operation specified (use -h for help)");
    if (/^-[SRU]/.test(op) && !ctx.sudo) return err(ctx, "error: you cannot perform this operation unless you are root.");
    if (/^-S[yu]*$/.test(op) && pkgs.length) return void pkgs.forEach((p) => err(ctx, `error: target not found: ${p}`));
    if (/^-Sy+u$/.test(op)) return (await games()).sync(ctx, false);
    if (op === "-Q") return void ctx.out.line(`${ctx.data.profile.handle} ${ageVersion(ctx.data.profile.birthday)}-1`);
    err(ctx, "error: no operation specified (use -h for help)");
  },

  apt: (_a, ctx) => err(ctx, NOT_ARCH),

  top: (_a, ctx) => {
    const lines = ["  PID USER         %CPU  %MEM  COMMAND"];
    for (const p of TOP_PROCS) {
      lines.push(`${String(p.pid).padStart(5)} toramutton  ${p.cpu.padStart(5)} ${p.mem.padStart(5)}  ${p.cmd}`);
    }
    ctx.out.art(lines);
  },

  shutdown: (_a, ctx) => {
    if (ctx.sudo) return void ctx.out.line("please come back");
    err(ctx, "Call to PowerOff failed: Interactive authentication required.");
  },

  reboot: (_a, ctx) => {
    if (ctx.sudo) return void ctx.out.line("please come back");
    err(ctx, "Call to Reboot failed: Interactive authentication required.");
  },

  // ---- /usr/games ----
  sl: async (args, ctx) => (await games()).sl(ctx, args.some((a) => a.includes("F"))),
  cmatrix: async (_a, ctx) => (await games()).cmatrix(ctx),
  yes: async (args, ctx) => (await games()).flood(ctx, "yes", args.join(" ") || "y"),
};

// 別名
Object.assign(commands, {
  neofetch: commands.fastfetch,
  play: commands.music,
  "xdg-open": commands.open,
  "apt-get": commands.apt,
  brew: commands.apt,
  dnf: commands.apt,
  htop: commands.top,
  btop: commands.top,
  poweroff: commands.shutdown,
});

/** 補完に出すコマンド(help に載っているもの) */
export const VISIBLE = [...new Set(HELP_GROUPS.flatMap((g) => g.cmds.map((c) => c.split(" ")[0])))];

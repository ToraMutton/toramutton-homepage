// 動きのあるネタ。実行されたときに初めて読み込む(普段のページを重くしないため)。
//   sl      … 蒸気機関車が横切る。本物と同じく Ctrl+C では止まらない
//   cmatrix … 文字の雨。どのキーでも、どこを押しても止まる
//   sync    … yay / pacman -Syu の、偽アップデートの進捗バー
//   flood   … yes / cat /dev/urandom の、流れ続ける出力
//   forkBomb… :(){ :|:& };:
import type { Ctx } from "./types";

/** 等幅フォントの 1 文字の幅と、1 行の高さ */
function charBox(ctx: Ctx) {
  const pre = document.createElement("pre");
  pre.className = "term-art";
  pre.style.cssText = "position:absolute;visibility:hidden;margin:0";
  pre.textContent = "0".repeat(40);
  // 出力と同じ見た目で測るため、ターミナル本体の中に置く(外だとサイト全体の pre の余白が乗って大きく測れる)
  ctx.screen.append(pre);
  const r = pre.getBoundingClientRect();
  pre.remove();
  return { w: r.width / 40, h: r.height };
}

/** 画面の残りの高さ(スマホで、画面いっぱいに描くとき用) */
function roomBelow(ctx: Ctx, el: HTMLElement) {
  const bottom = ctx.screen.getBoundingClientRect().bottom - parseFloat(getComputedStyle(ctx.screen).paddingBottom);
  return Math.floor(bottom - el.getBoundingClientRect().top);
}

// =====================================================
// sl(元ネタ: https://github.com/mtoyoda/sl の D51)
// =====================================================
const D51 = [
  "      ====        ________                ___________ ",
  "  _D _|  |_______/        \\__I_I_____===__|_________| ",
  "   |(_)---  |   H\\________/ |   |        =|___ ___|   ",
  "   /     |  |   H  |  |     |   |         ||_| |_||   ",
  "  |      |  |   H  |__--------------------| [___] |   ",
  "  | ________|___H__/__|_____/[][]~\\_______|       |   ",
  "  |/ |   |-----------I_____I [][] []  D   |=======|__ ",
];
const WHEELS = [
  [
    "__/ =| o |=-~~\\  /~~\\  /~~\\  /~~\\ ____Y___________|__ ",
    " |/-=|___|=    ||    ||    ||    |_____/~\\___/        ",
    "  \\_/      \\O=====O=====O=====O_/      \\_/            ",
  ],
  [
    "__/ =| o |=-~~\\  /~~\\  /~~\\  /~~\\ ____Y___________|__ ",
    " |/-=|___|=O=====O=====O=====O   |_____/~\\___/        ",
    "  \\_/      \\__/  \\__/  \\__/  \\__/      \\_/            ",
  ],
  [
    "__/ =| o |=-O=====O=====O=====O \\ ____Y___________|__ ",
    " |/-=|___|=    ||    ||    ||    |_____/~\\___/        ",
    "  \\_/      \\__/  \\__/  \\__/  \\__/      \\_/            ",
  ],
  [
    "__/ =| o |=-~O=====O=====O=====O\\ ____Y___________|__ ",
    " |/-=|___|=    ||    ||    ||    |_____/~\\___/        ",
    "  \\_/      \\__/  \\__/  \\__/  \\__/      \\_/            ",
  ],
  [
    "__/ =| o |=-~~\\  /~~\\  /~~\\  /~~\\ ____Y___________|__ ",
    " |/-=|___|=   O=====O=====O=====O|_____/~\\___/        ",
    "  \\_/      \\__/  \\__/  \\__/  \\__/      \\_/            ",
  ],
  [
    "__/ =| o |=-~~\\  /~~\\  /~~\\  /~~\\ ____Y___________|__ ",
    " |/-=|___|=    ||    ||    ||    |_____/~\\___/        ",
    "  \\_/      \\_O=====O=====O=====O/      \\_/            ",
  ],
];
const COAL = [
  "                              ",
  "                              ",
  "    _________________         ",
  "   _|                \\_____A  ",
  " =|                        |  ",
  " -|                        |  ",
  "__|________________________|_ ",
  "|__________________________|_ ",
  "   |_D__D__D_|  |_D__D__D_|   ",
  "    \\_/   \\_/    \\_/   \\_/    ",
];
/** 煙突(1 行目の ==== )の上の煙。2 コマを交互に */
const SMOKE = [
  ["          (@@@)    (  )     (@)", "      (  )"],
  ["          (   )    (@@)     ( )", "      (@@)"],
];

function slFrame(step: number) {
  const wheels = WHEELS[step % WHEELS.length];
  const body = [...D51, ...wheels].map((l, i) => l + COAL[i]);
  return [...SMOKE[Math.floor(step / 4) % 2], ...body];
}

export async function sl(ctx: Ctx, fly: boolean) {
  const job = ctx.job("never");
  const box = document.createElement("div");
  box.className = "term-anim term-sl";
  const pre = document.createElement("pre");
  pre.className = "term-art";
  box.append(pre);
  ctx.out.block(box);

  const { w, h } = charBox(ctx);
  pre.textContent = slFrame(0).join("\n");
  box.style.height = `${h * 12}px`;
  // 出力を足した時点では高さが 0 なので、高さを付けてから下端まで送り直す(PC。スマホは中をスクロールしない)
  if (!ctx.touch) ctx.screen.scrollTop = ctx.screen.scrollHeight;
  if (ctx.reduceMotion) {
    // 動きを減らす設定では、止まった機関車を見せるだけ
    job.done();
    return;
  }
  const cols = Math.ceil(box.clientWidth / w);
  const width = slFrame(0)[2].length;
  let step = 0;
  for (let x = cols; x > -width; x--, step++) {
    pre.textContent = slFrame(step).join("\n");
    const rise = fly ? Math.floor(step / 3) * h : 0;
    pre.style.transform = `translate(${x * w}px, ${-rise}px)`;
    if (!(await ctx.sleep(28))) break;
  }
  // 本物と同じく、走り去ったら画面は元どおり
  box.remove();
  job.done();
}

// =====================================================
// cmatrix
// =====================================================
const GLYPHS = "ｱｲｳｴｵｶｷｸｹｺｻｼｽｾｿﾀﾁﾂﾃﾄﾅﾆﾇﾈﾉﾊﾋﾌﾍﾎﾏﾐﾑﾒﾓﾔﾕﾖﾗﾘﾙﾚﾛﾜﾝ0123456789:.=*+-<>|";
const glyph = () => GLYPHS[Math.floor(Math.random() * GLYPHS.length)];

export async function cmatrix(ctx: Ctx) {
  const job = ctx.job("any");
  const box = document.createElement("div");
  box.className = "term-anim term-matrix";
  const canvas = document.createElement("canvas");
  box.append(canvas);
  ctx.out.block(box);
  if (ctx.touch) box.style.height = `${Math.max(140, roomBelow(ctx, box))}px`;

  const style = getComputedStyle(ctx.root);
  const accent = style.getPropertyValue("--accent").trim() || "#6fb8c4";
  const head = style.getPropertyValue("--text").trim() || "#e8eaed";
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const W = box.clientWidth;
  const H = box.clientHeight;
  canvas.width = Math.round(W * dpr);
  canvas.height = Math.round(H * dpr);
  const g = canvas.getContext("2d");
  if (!g) {
    box.remove();
    job.done();
    return;
  }
  g.scale(dpr, dpr);
  const size = 14;
  g.font = `${size}px ${style.getPropertyValue("--font-mono") || "monospace"}`;
  g.textBaseline = "top";
  const cols = Math.floor(W / (size * 0.7));
  const rows = Math.ceil(H / size) + 1;
  const drops = Array.from({ length: cols }, () => ({
    y: -Math.random() * rows,
    speed: 0.25 + Math.random() * 0.6,
    len: 6 + Math.floor(Math.random() * 14),
    chars: Array.from({ length: rows }, glyph),
  }));

  const draw = () => {
    g.clearRect(0, 0, W, H);
    drops.forEach((d, c) => {
      d.y += d.speed;
      if (d.y - d.len > rows) {
        d.y = -Math.random() * 6;
        d.len = 6 + Math.floor(Math.random() * 14);
      }
      if (Math.random() < 0.05) d.chars[Math.floor(Math.random() * rows)] = glyph();
      const top = Math.floor(d.y);
      for (let k = 0; k <= d.len; k++) {
        const r = top - k;
        if (r < 0 || r >= rows) continue;
        g.globalAlpha = k === 0 ? 1 : Math.max(0.08, 1 - k / d.len);
        g.fillStyle = k === 0 ? head : accent;
        g.fillText(d.chars[r], c * size * 0.7, r * size);
      }
    });
    g.globalAlpha = 1;
  };

  draw();
  // 何か押されるまで続ける(放っておかれても 1 分で止める)
  const until = performance.now() + 60_000;
  while (!ctx.reduceMotion && performance.now() < until) {
    if (!document.hidden) draw();
    if (!(await ctx.sleep(55, job.signal))) break;
  }
  if (ctx.reduceMotion) await ctx.sleep(60_000, job.signal);
  box.remove();
  job.done();
}

// =====================================================
// yay / pacman -Syu
// =====================================================
export async function sync(ctx: Ctx, aur: boolean) {
  const job = ctx.job("ctrl-c");
  const { w } = charBox(ctx);
  const narrow = ctx.screen.clientWidth / w < 72;
  const dbs: [string, string, string][] = [
    ["core", "117.4 KiB", "1.2 MiB/s"],
    ["extra", "8.5 MiB", "12.3 MiB/s"],
    ["multilib", "142.1 KiB", "2.0 MiB/s"],
  ];
  const fmt = ([name, size, speed]: [string, string, string], p: number) => {
    const n = narrow ? 14 : 22;
    const done = Math.round((p / 100) * n);
    const bar = `[${"#".repeat(done)}${"-".repeat(n - done)}]`;
    return narrow
      ? ` ${name.padEnd(9)}${bar} ${String(p).padStart(3)}%`
      : ` ${name.padEnd(20)}${size.padStart(10)}${speed.padStart(12)} 00:00 ${bar} ${String(p).padStart(3)}%`;
  };

  const steps = async () => {
    ctx.out.line(":: Synchronizing package databases...");
    for (const db of dbs) {
      const line = ctx.out.line(fmt(db, 0), "term-pre");
      for (let p = 0; p <= 100; p += 5 + Math.floor(Math.random() * 10)) {
        line.textContent = fmt(db, p);
        if (!(await ctx.sleep(45, job.signal))) return false;
      }
      line.textContent = fmt(db, 100);
    }
    if (aur) {
      ctx.out.line(":: Searching AUR for updates...");
      if (!(await ctx.sleep(500, job.signal))) return false;
    }
    ctx.out.line(":: Starting full system upgrade...");
    if (!(await ctx.sleep(400, job.signal))) return false;
    ctx.out.line(" there is nothing to do");
    return true;
  };
  if (!(await steps())) {
    ctx.out.line("^C");
    ctx.out.line("Interrupt signal received");
  }
  job.done();
}

// =====================================================
// yes / cat /dev/urandom
// =====================================================
const NOISE = "¥§¶ÆØæø÷×µ¿¡ª«»░▒▓│┤╡╢╖╕╣║╗╝╜╛┐└┴┬├─┼╞╟╚╔╩╦╠═╬!#$%&*+;<=>?@^_`~";
const noise = (n: number) => Array.from({ length: n }, () => NOISE[Math.floor(Math.random() * NOISE.length)]).join("");

export async function flood(ctx: Ctx, kind: "yes" | "urandom", text = "y") {
  const job = ctx.job("ctrl-c");
  // 本物は Ctrl+C まで止まらないが、ここでは少しで止める
  const until = performance.now() + 1600;
  while (performance.now() < until) {
    for (let i = 0; i < 3; i++) ctx.out.line(kind === "yes" ? text : noise(36), kind === "urandom" ? "term-dim" : "");
    if (!(await ctx.sleep(30, job.signal))) break;
  }
  ctx.out.line("^C");
  job.done();
}

// =====================================================
// fork 爆弾 :(){ :|:& };:
// =====================================================
export async function forkBomb(ctx: Ctx) {
  const job = ctx.job("never");
  if (!ctx.reduceMotion) ctx.root.classList.add("is-shaking");
  let delay = 220;
  const until = performance.now() + 2600;
  while (performance.now() < until) {
    ctx.out.line("bash: fork: retry: Resource temporarily unavailable", "term-err");
    if (!(await ctx.sleep(delay))) break;
    delay = Math.max(20, delay * 0.82);
  }
  ctx.out.line("bash: fork: Resource temporarily unavailable", "term-err");
  // 固まったふり
  await ctx.sleep(1000);
  ctx.root.classList.remove("is-shaking");
  ctx.out.line("^C");
  ctx.out.line("(プロセス数の上限で止まりました)", "term-dim");
  job.done();
}

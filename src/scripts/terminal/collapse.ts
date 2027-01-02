// sudo rm -rf / --no-preserve-root(と sudo rm -rf /*)で、ページごと崩れる演出。
//
//   1. 消したファイルの行が猛スピードで流れ、その部品(ヘッダー・About の文字・SNS…)が重力で落ちていく
//   2. 最後にターミナルも落ちて、画面が真っ黒に → カーネルパニック
//   3. 少しして再起動。起動ログが流れて、元どおり
//
// 本当に消えるものは何もない(CSS で落としているだけ。いいねや 404 ゲームの記録にも触らない)。
// どのキー・どこを押しても、その時点で再起動まで飛ばせる。動きを減らす設定の人には落下を見せない。
// 落とす部品は /about のヒーローにあるもの。見つからないものは飛ばす。
import { OS_NAME } from "../../data/terminal";
import { ageVersion } from "./fs";
import type { Ctx } from "./types";

const STYLE_ID = "tm-collapse-style";
const STYLE = `
.tm-fall {
  translate: var(--tm-dx) 125vh !important;
  rotate: var(--tm-rot) !important;
  transition: translate 1.15s cubic-bezier(.5,0,.95,.5), rotate 1.15s cubic-bezier(.5,0,.95,.5) !important;
  pointer-events: none !important;
}
.tm-snap { transition: none !important; }
.tm-back { animation: tm-back .7s ease both !important; }
@keyframes tm-back { from { opacity: 0; } to { opacity: 1; } }
.tm-panic {
  position: fixed; inset: 0; z-index: 10000;
  padding: 1rem 1.25rem; overflow: hidden;
  background: #000; color: #d4d4d4;
  font: 12px/1.55 var(--font-mono, monospace);
  opacity: 0; transition: opacity .3s ease; cursor: default;
}
.tm-panic.is-on { opacity: 1; }
.tm-panic p { margin: 0; white-space: pre-wrap; overflow-wrap: anywhere; }
.tm-panic .ok { color: #6fcf73; }
`;

/** [  3.141592] のような、起動からの秒数 */
const stamp = (t: number) => `[${t.toFixed(6).padStart(12)}]`;

export async function collapse(ctx: Ctx) {
  const job = ctx.job("any");
  const { signal } = job;
  const motion = !ctx.reduceMotion;

  if (!document.getElementById(STYLE_ID)) {
    const style = document.createElement("style");
    style.id = STYLE_ID;
    style.textContent = STYLE;
    document.head.append(style);
  }

  const q = (sel: string) => document.querySelector<HTMLElement>(sel);
  // [消したことにするパス, 落とす部品]
  const parts: [string[], (HTMLElement | null)[]][] = [
    [["/boot/vmlinuz-linux", "/boot/initramfs-linux.img", "/usr/bin/bash"], []],
    [["/usr/share/header/logo.svg", "/usr/share/header/nav.astro"], [q("#site-header")]],
    [["/about/hero/hud/lorenz-eq.txt"], [q(".hud")]],
    [["/about/hero/scroll-cue.svg"], [q(".scroll-cue")]],
    [["/about/hero/social-dock/github", "/about/hero/social-dock/twitter"], [q(".social-dock")]],
    [["/about/hero/title.txt"], [q(".hero-title")]],
    [["/about/hero/triangles/left", "/about/hero/triangles/right"], [q(".hero-tri-l"), q(".hero-tri-r")]],
    [["/about/hero/lorenz/attractor.glsl", "/about/hero/lorenz/three.js"], [q(".hero-canvas")]],
    [["/home/toramutton/works", "/home/toramutton/blog", "/home/toramutton/.bash_history"], [ctx.root]],
  ];
  const fallen: HTMLElement[] = [];
  let panel: HTMLElement | null = null;

  const drop = (el: HTMLElement) => {
    if (!motion) return;
    el.style.setProperty("--tm-dx", `${Math.round((Math.random() - 0.5) * 40)}vw`);
    el.style.setProperty("--tm-rot", `${Math.round((Math.random() - 0.5) * 70)}deg`);
    el.classList.add("tm-fall");
    fallen.push(el);
  };

  // 元に戻す(再起動・途中で押されたとき・ページを離れたとき)
  let restored = false;
  const restore = () => {
    if (restored) return;
    restored = true;
    for (const el of fallen) {
      el.classList.add("tm-snap");
      el.classList.remove("tm-fall");
      el.style.removeProperty("--tm-dx");
      el.style.removeProperty("--tm-rot");
    }
    void document.body.offsetHeight;
    for (const el of fallen) {
      el.classList.remove("tm-snap");
      el.classList.add("tm-back");
      el.addEventListener("animationend", () => el.classList.remove("tm-back"), { once: true });
    }
    if (panel) {
      const p = panel;
      p.classList.remove("is-on");
      setTimeout(() => p.remove(), 350);
    }
  };
  ctx.onDestroy(restore);

  const say = (text: string, cls = "") => {
    if (!panel) return;
    const p = document.createElement("p");
    if (cls) p.className = cls;
    p.textContent = text;
    panel.append(p);
  };

  const run = async () => {
    // ---- 1. 消していく ----
    for (const [paths, els] of parts) {
      for (const path of paths) {
        ctx.out.line(`removed '${path}'`);
        if (!(await ctx.sleep(55, signal))) return;
      }
      els.forEach((el) => el && drop(el));
    }
    ctx.out.line("removed directory '/'");
    if (!(await ctx.sleep(motion ? 1200 : 300, signal))) return;

    // ---- 2. カーネルパニック ----
    panel = document.createElement("div");
    panel.className = "tm-panic";
    panel.setAttribute("role", "alert");
    // スマホの全画面(dialog)は body より手前に出るので、開いていればその中に足す
    (ctx.root.closest("dialog[open]") ?? document.body).append(panel);
    requestAnimationFrame(() => panel?.classList.add("is-on"));
    const release = `${ageVersion(ctx.data.profile.birthday)}.0-toramutton`;
    const host = ctx.data.env[0]?.meta?.split(" : ")[0] ?? ctx.data.profile.handle;
    const trace = [
      "Kernel panic - not syncing: Attempted to kill init! exitcode=0x00000009",
      `CPU: 0 UID: 0 PID: 1 Comm: systemd Not tainted ${release} #1`,
      `Hardware name: ${host}`,
      "Call Trace:",
      " <TASK>",
      " dump_stack_lvl+0x5d/0x80",
      " panic+0x118/0x2f0",
      " do_exit.cold+0x15/0x15",
      " do_group_exit+0x33/0xa0",
      " </TASK>",
      "---[ end Kernel panic - not syncing: Attempted to kill init! exitcode=0x00000009 ]---",
    ];
    for (const [i, l] of trace.entries()) {
      say(`${stamp(3.141592 + i * 0.000007)} ${l}`);
      if (!(await ctx.sleep(40, signal))) return;
    }
    if (!(await ctx.sleep(3500, signal))) return;

    // ---- 3. 再起動 ----
    panel.replaceChildren();
    const boot: [string, string?][] = [
      ["Rebooting..."],
      [":: running early hook [udev]"],
      ["Starting systemd-udevd version 256.7-1-arch"],
      [":: running hook [udev]"],
      [":: Triggering uevents..."],
      ["[  OK  ] Reached target Local File Systems.", "ok"],
      ["[  OK  ] Started Network Manager.", "ok"],
      ["[  OK  ] Reached target Graphical Interface.", "ok"],
      [""],
      [`${OS_NAME} >ω< (tty1)`],
    ];
    for (const [l, cls] of boot) {
      say(l, cls);
      if (!(await ctx.sleep(170, signal))) return;
    }
    await ctx.sleep(500, signal);
  };

  await run();
  restore();
  // 起動し直したターミナル
  ctx.out.clear();
  ctx.setCwd(["home", "toramutton"]);
  ctx.fastfetch();
  job.done();
}

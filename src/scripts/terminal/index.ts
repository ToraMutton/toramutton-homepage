// /about のミニターミナルの土台。見た目は components/about/AboutTerminal.astro。
//
//   types.ts    … 部品どうしで共有する型
//   out.ts      … 出力を DOM に書く(スマホのページ送りもここ)
//   fs.ts       … ターミナルの中のファイル。本体のデータから組み立てる
//   commands.ts … コマンド
//   games.ts    … 動くネタ(sl・cmatrix など)。実行したときに読み込む
//   collapse.ts … sudo rm -rf / --no-preserve-root。実行したときに読み込む
//   文言        … src/data/terminal.ts
//
// PC: 入力欄に打って Enter。↑ ↓ で履歴、Tab で補完、Ctrl+L で clear、Ctrl+C で中断。
// スマホ(指の端末): 文字は打たない。出力の中の名前と、下のボタンを押して実行する。
//   スクロールとぶつけないため、
//   - 実行は click(指を動かさずに離したとき)だけ。スクロールしようとした指では実行されない
//   - ターミナルの中にスクロールは作らない。画面の高さは固定で、出すのは最新の結果だけ
//
// すりガラスの安全弁
//   backdrop-filter は、背後の WebGL(ローレンツアトラクタ)が毎フレーム動くたびにぼかしをやり直すので、
//   非力な端末では重くなる。起動 1.5 秒後から 60 フレームの間隔を測り、中央値が 30ms を超えたら
//   (= 約 33fps を下回る)自動で半透明だけの見た目に切り替える。結果は sessionStorage に覚える。
//   確かめたいときは URL に ?glass=on / ?glass=off を付けると、測らずに強制できる。

import { notFound, terminalCommands } from "../../data/terminal";
import { ageOn } from "../../utils/age";
import { todayJST } from "../../utils/countdown";
import { commands, VISIBLE } from "./commands";
import { buildFs, display, HOME, lookup, resolve } from "./fs";
import { createOut } from "./out";
import type { Ctx, StopOn, TermData } from "./types";

const GLASS_KEY = "term-glass";

const norm = (s: string) => s.trim().replace(/\s+/g, " ");
/** 空白で区切る。"..." や '...' はひとまとまり */
const tokenize = (s: string) => [...s.matchAll(/"([^"]*)"|'([^']*)'|(\S+)/g)].map((m) => m[1] ?? m[2] ?? m[3]);
const isForkBomb = (s: string) => s.replace(/\s+/g, "") === ":(){:|:&};:";
/** コマンド表から引く。constructor など、オブジェクトが元から持っている名前は拾わない */
const handlerOf = (name = "") =>
  Object.hasOwn(commands, name) ? commands[name] : Object.hasOwn(commands, name.toLowerCase()) ? commands[name.toLowerCase()] : undefined;

/** 文字列の先頭からの共通部分 */
function commonPrefix(list: string[]): string {
  let p = list[0] ?? "";
  for (const s of list) while (!s.toLowerCase().startsWith(p.toLowerCase())) p = p.slice(0, -1);
  return p;
}

export function mountTerminal(root: HTMLElement): () => void {
  const q = <T extends HTMLElement>(sel: string) => root.querySelector<T>(sel)!;
  const screen = q("[data-term-body]");
  const log = q("[data-term-log]");
  const form = q<HTMLFormElement>("[data-term-form]");
  const input = q<HTMLInputElement>("input");
  const pathEl = q("[data-term-path]");
  const data = JSON.parse(q("[data-term-data]").textContent ?? "{}") as TermData;

  const touch = window.matchMedia("(hover: none) and (pointer: coarse)").matches;
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // 最初の fastfetch の HTML を、再表示用に控えておく
  const ffTemplate = log.querySelector<HTMLElement>("[data-ff]")!.cloneNode(true) as HTMLElement;
  const fs = buildFs(data);
  const extras = new Map(terminalCommands.map((t) => [t.cmd.toLowerCase(), t]));

  const life = new AbortController();
  const cleanups: (() => void)[] = [];
  let destroyed = false;
  let rafId = 0;

  const scrollToEnd = () => {
    if (!touch) screen.scrollTop = screen.scrollHeight;
  };
  const out = createOut({ log, screen, touch, onAppend: scrollToEnd });

  // ---- 年齢(ビルド時の値を、JST の今日で数え直す) ----
  const refreshAge = (scope: ParentNode = root) => {
    const today = todayJST();
    scope.querySelectorAll<HTMLElement>("[data-age]").forEach((el) => {
      const birthday = el.dataset.birthday;
      if (birthday) el.textContent = String(ageOn(birthday, today));
    });
  };
  refreshAge();

  // ---- 入力の状態 ----
  /** 時間のかかるコマンドが動いている間 */
  let busy: { ac: AbortController; stop: StopOn } | null = null;
  /** y/N のように、次の入力を横取りしているもの */
  let capturing: ((text: string) => boolean) | null = null;
  const history: string[] = [];
  let hPos = 0;
  let draft = "";
  /** 入力欄にフォーカスがあったか(処理が終わったら戻すため) */
  let hadFocus = false;

  const setState = () => {
    root.classList.toggle("is-busy", busy !== null);
    root.classList.toggle("is-capturing", capturing !== null);
    root.querySelectorAll<HTMLButtonElement>("[data-term-keys] button").forEach((b) => {
      b.disabled = busy !== null || capturing !== null;
    });
  };
  const refocus = () => {
    if (!touch && hadFocus && !destroyed) input.focus({ preventScroll: true });
  };

  const span = (text: string, cls: string) => Object.assign(document.createElement("span"), { className: cls, textContent: text });

  /** 「> コマンド」の行。ホーム以外にいるときは場所も出す */
  const echo = (cmd: string) => {
    const path = display(ctx.cwd);
    const parts: (string | Node)[] = [];
    if (path !== "~") parts.push(span(`${path} `, "term-path"));
    parts.push(span(">", "term-prompt"), ` ${cmd}`);
    out.row(parts, "term-cmd");
  };

  // ---- 止める操作(Ctrl+C / 何かのキー / どこかを押す) ----
  const onWindowKey = (e: KeyboardEvent) => {
    if (!busy) return;
    const ctrlC = e.ctrlKey && e.key.toLowerCase() === "c";
    if (busy.stop === "any" || (busy.stop === "ctrl-c" && ctrlC)) {
      e.preventDefault();
      busy.ac.abort();
    }
  };
  const onWindowPointer = () => {
    if (busy?.stop === "any") busy.ac.abort();
  };

  const ctx: Ctx = {
    root,
    screen,
    out,
    data,
    fs,
    touch,
    reduceMotion,
    sudo: false,
    sudoAsked: false,
    cwd: [...HOME],
    setCwd(path) {
      ctx.cwd = path;
      const shown = display(path);
      pathEl.textContent = shown === "~" ? "" : `${shown} `;
    },
    history,
    clearHistory() {
      history.length = 0;
      hPos = 0;
    },
    knows(cmd) {
      const c = norm(cmd).toLowerCase();
      return extras.has(c) || isForkBomb(c) || handlerOf(tokenize(c)[0]) !== undefined;
    },
    exec,
    job(stop) {
      const ac = new AbortController();
      const onLife = () => ac.abort();
      life.signal.addEventListener("abort", onLife);
      busy = { ac, stop };
      setState();
      // 実行を始めた操作そのもので止まらないよう、次の操作から受け付ける
      const arm = window.setTimeout(() => {
        window.addEventListener("keydown", onWindowKey);
        window.addEventListener("pointerdown", onWindowPointer);
      }, 0);
      return {
        signal: ac.signal,
        done() {
          clearTimeout(arm);
          life.signal.removeEventListener("abort", onLife);
          window.removeEventListener("keydown", onWindowKey);
          window.removeEventListener("pointerdown", onWindowPointer);
          if (busy?.ac !== ac) return;
          busy = null;
          setState();
          scrollToEnd();
          refocus();
        },
      };
    },
    capture(fn) {
      capturing = fn;
      setState();
    },
    sleep(ms, signal) {
      return new Promise((resolve) => {
        if (destroyed || signal?.aborted) return resolve(false);
        const stop = () => {
          clearTimeout(id);
          signal?.removeEventListener("abort", stop);
          life.signal.removeEventListener("abort", stop);
          resolve(false);
        };
        const id = window.setTimeout(() => {
          signal?.removeEventListener("abort", stop);
          life.signal.removeEventListener("abort", stop);
          resolve(!destroyed);
        }, ms);
        signal?.addEventListener("abort", stop);
        life.signal.addEventListener("abort", stop);
      });
    },
    fastfetch() {
      const ff = ffTemplate.cloneNode(true) as HTMLElement;
      refreshAge(ff);
      out.block(ff);
    },
    onDestroy(fn) {
      cleanups.push(fn);
    },
  };

  // ---- コマンドの実行 ----
  /** 打ったことにせずに実行する(打ったコマンドの記録や、画面の掃除はしない) */
  async function exec(raw: string): Promise<void> {
    const cmd = norm(raw);
    const extra = extras.get(cmd.toLowerCase());
    if (extra) {
      if (extra.run) return exec(extra.run);
      if (extra.href) out.row([out.link(extra.out ?? extra.href, extra.href, { reload: true })]);
      else out.line(extra.out ?? "");
      return;
    }
    if (isForkBomb(cmd)) return (await import("./games")).forkBomb(ctx);

    const [name, ...args] = tokenize(cmd);
    const handler = handlerOf(name);
    if (handler) return void (await handler(args, ctx));
    out.line(notFound(name), "term-err");
  }

  /** 打った(押した)コマンドを実行する */
  async function run(raw: string) {
    if (busy || destroyed) return;
    if (capturing) {
      const fn = capturing;
      if (fn(raw)) {
        capturing = null;
        setState();
      }
      return;
    }
    let cmd = norm(raw);
    const isClear = /^(clear|cls)$/i.test(cmd);
    // スマホは最新の結果だけを出す。clear は記録も残さず、画面ごときれいにする(本物と同じ)
    if (touch || isClear) out.clear();
    if (isClear) return;

    if (cmd.includes("!!")) {
      // 直前のコマンドに置き換える(本物の bash と同じく、置き換えた結果を表示してから実行)
      echo(cmd);
      const last = history[history.length - 1];
      if (!last) return void out.line("bash: !!: event not found", "term-err");
      cmd = cmd.replaceAll("!!", last);
      out.line(cmd);
    } else {
      echo(cmd);
    }
    if (!cmd) return;
    if (history[history.length - 1] !== cmd) history.push(cmd);
    hPos = history.length;
    try {
      await exec(cmd);
    } catch (e) {
      console.error(e);
      out.line("segmentation fault (core dumped)", "term-err");
    }
  }

  // ---- 補完 ----
  function complete() {
    const value = input.value.trimStart();
    const lower = value.toLowerCase();
    const names = [...VISIBLE, ...terminalCommands.filter((t) => !t.hidden).map((t) => t.cmd)];
    // ls / cat / cd のあとは、ファイル名も候補にする
    const m = /^(ls|cat|cd)\s+(?:-\S+\s+)*(\S*)$/i.exec(value);
    if (m) {
      const partial = m[2];
      const cut = partial.lastIndexOf("/");
      const base = partial.slice(0, cut + 1);
      const dir = lookup(fs, resolve(ctx.cwd, base || "."));
      if (dir?.kind === "dir") {
        const head = value.slice(0, value.length - partial.length);
        for (const c of dir.children) {
          if (c.kind === "link") continue;
          if (c.name.startsWith(".") && !partial.slice(cut + 1).startsWith(".")) continue;
          names.push(`${head}${base}${c.name}${c.kind === "dir" ? "/" : ""}`);
        }
      }
    }
    const hits = [...new Set(names.filter((n) => n.toLowerCase().startsWith(lower)))];
    if (hits.length === 0) return;
    const common = commonPrefix(hits);
    if (hits.length === 1) {
      input.value = hits[0] + (hits[0].endsWith("/") ? "" : " ");
    } else if (common.length > value.length) {
      input.value = common;
    } else {
      // これ以上は絞れないので、候補を見せる
      echo(value);
      out.line(hits.slice(0, 12).join("   ") + (hits.length > 12 ? "   …" : ""), "term-dim");
    }
  }

  // ---- 入力(PC) ----
  const toEnd = () => requestAnimationFrame(() => input.setSelectionRange(input.value.length, input.value.length));

  const onKeydown = (e: KeyboardEvent) => {
    if (e.isComposing) return; // 日本語入力の変換中は触らない
    if (e.key === "ArrowUp") {
      e.preventDefault();
      if (hPos === history.length) draft = input.value;
      if (hPos > 0) input.value = history[--hPos];
      toEnd();
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      if (hPos < history.length) hPos++;
      input.value = hPos === history.length ? draft : history[hPos];
      toEnd();
    } else if (e.key === "Tab" && input.value.trim() !== "") {
      // 何も打っていないときの Tab は、本来のフォーカス移動に譲る(キーボードで抜け出せなくなるため)
      e.preventDefault();
      complete();
    } else if (e.ctrlKey && e.key.toLowerCase() === "l") {
      e.preventDefault();
      out.clear();
    } else if (e.ctrlKey && e.key.toLowerCase() === "c") {
      if (input.selectionStart !== input.selectionEnd) return; // 選択中は本来のコピー
      e.preventDefault();
      echo(`${input.value}^C`);
      input.value = "";
    }
  };
  const onSubmit = (e: SubmitEvent) => {
    e.preventDefault();
    const value = input.value;
    input.value = "";
    draft = "";
    hadFocus = true;
    void run(value);
  };
  const onFocus = () => {
    hadFocus = true;
  };
  input.addEventListener("keydown", onKeydown);
  input.addEventListener("focus", onFocus);
  form.addEventListener("submit", onSubmit);

  // ---- クリック: コマンドの名前は実行 / UUID はコピー / 余白は入力欄へ ----
  const onClick = (e: MouseEvent) => {
    const target = e.target as HTMLElement;
    if (busy) return;

    const copy = target.closest<HTMLElement>("[data-copy]");
    if (copy) {
      const value = copy.dataset.copy ?? "";
      navigator.clipboard
        ?.writeText(value)
        .then(() => {
          copy.classList.add("is-copied");
          const id = window.setTimeout(() => copy.classList.remove("is-copied"), 1400);
          cleanups.push(() => clearTimeout(id));
        })
        .catch(() => {
          /* clipboard が使えない環境では何もしない */
        });
      return;
    }

    const runner = target.closest<HTMLElement>("[data-run]");
    if (runner?.dataset.run !== undefined) {
      if (runner.matches(":disabled")) return;
      void run(runner.dataset.run);
      return;
    }

    if (touch || target.closest("a, input, button")) return;
    if (window.getSelection()?.toString()) return; // 文字を選択しているときは邪魔しない
    input.focus({ preventScroll: true });
  };
  root.addEventListener("click", onClick);

  // ---- すりガラスの安全弁 ----
  function probeGlass() {
    const force = new URLSearchParams(location.search).get("glass");
    if (force === "on" || force === "off") {
      root.dataset.glass = force;
      return;
    }
    if (sessionStorage.getItem(GLASS_KEY) === "off") {
      root.dataset.glass = "off";
      return;
    }
    const deltas: number[] = [];
    let prev = 0;
    const sample = (now: number) => {
      if (destroyed) return;
      // タブが裏にあるときの間隔は当てにならないので、測り直す
      if (document.hidden) {
        deltas.length = 0;
        prev = 0;
      } else if (prev) {
        deltas.push(now - prev);
      }
      prev = document.hidden ? 0 : now;
      if (deltas.length < 60) {
        rafId = requestAnimationFrame(sample);
        return;
      }
      const median = [...deltas].sort((a, b) => a - b)[deltas.length >> 1];
      if (median > 30) {
        root.dataset.glass = "off";
        sessionStorage.setItem(GLASS_KEY, "off");
      }
    };
    const id = window.setTimeout(() => {
      rafId = requestAnimationFrame(sample);
    }, 1500);
    cleanups.push(() => clearTimeout(id));
  }
  probeGlass();

  return () => {
    destroyed = true;
    life.abort();
    cancelAnimationFrame(rafId);
    cleanups.forEach((fn) => fn());
    window.removeEventListener("keydown", onWindowKey);
    window.removeEventListener("pointerdown", onWindowPointer);
    input.removeEventListener("keydown", onKeydown);
    input.removeEventListener("focus", onFocus);
    form.removeEventListener("submit", onSubmit);
    root.removeEventListener("click", onClick);
  };
}

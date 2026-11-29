// ターミナルの出力を DOM に書き出す部品。
//
// PC: 出力は下に積み重なり、ターミナルの中だけスクロールする(ヒーローが 1 画面なので、ここは例外)。
// スマホ: 画面の高さは固定。出すのは最新の結果だけで、
//   - 一覧がはみ出すときは、収まる数ずつページ送りにする(ボタンで送る。スクロールは作らない)
//   - 流れ続ける出力(ping など)は、はみ出した分を上から消して、最新の行が見えるようにする
import type { Out } from "./types";

/** 残しておく出力の数(PC)。超えたら古いものから消す */
const MAX_ENTRIES = 120;

/** 全角の文字(等幅フォントで 2 文字ぶんの幅にしたいもの) */
const isWide = (ch: string) => {
  const c = ch.codePointAt(0) ?? 0;
  return (
    (c >= 0x1100 && c <= 0x115f) ||
    (c >= 0x2e80 && c <= 0xa4cf) ||
    (c >= 0xac00 && c <= 0xd7a3) ||
    (c >= 0xf900 && c <= 0xfaff) ||
    (c >= 0xfe30 && c <= 0xfe4f) ||
    (c >= 0xff00 && c <= 0xff60) ||
    (c >= 0xffe0 && c <= 0xffe6)
  );
};

export function createOut(o: {
  log: HTMLElement;
  screen: HTMLElement;
  touch: boolean;
  onAppend: () => void;
}): Out {
  const { log, screen, touch, onAppend } = o;

  const make = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = "", text?: string) => {
    const el = document.createElement(tag);
    if (cls) el.className = cls;
    if (text !== undefined) el.textContent = text;
    return el;
  };

  /** スマホで、画面の下端からはみ出した高さ */
  const overflow = () => {
    const bottom = screen.getBoundingClientRect().bottom - parseFloat(getComputedStyle(screen).paddingBottom);
    return log.getBoundingClientRect().bottom - bottom;
  };

  const append = <T extends HTMLElement>(el: T): T => {
    log.append(el);
    if (touch) {
      // 流れ続ける出力は、最初の行(打ったコマンド)を残して上から消す
      while (log.childElementCount > 2 && overflow() > 0.5 && !el.matches(".term-paged, .term-anim")) {
        log.children[1].remove();
      }
    } else {
      while (log.childElementCount > MAX_ENTRIES) log.firstElementChild?.remove();
    }
    onAppend();
    return el;
  };

  const line = (text: string, cls = "") => append(make("p", `term-line ${cls}`.trim(), text));

  const row = (parts: (string | Node)[], cls = "") => {
    const p = make("p", `term-line ${cls}`.trim());
    p.append(...parts);
    return append(p);
  };

  const run = (label: string, cmd: string, cls = "") => {
    const b = make("button", `term-run ${cls}`.trim(), label);
    b.type = "button";
    b.dataset.run = cmd;
    return b;
  };

  const link: Out["link"] = (label, href, opts = {}) => {
    const a = make("a", `term-link ${opts.cls ?? ""}`.trim(), label);
    a.href = href;
    if (opts.external) {
      a.target = "_blank";
      a.rel = "noopener noreferrer";
    }
    // /retro のように見た目が全く違うページは、ClientRouter を使わず普通に読み込む
    if (opts.reload) a.setAttribute("data-astro-reload", "");
    return a;
  };

  /** スマホ: 画面に収まる数ずつ、ページ送りで見せる */
  function paginate(wrap: HTMLElement, list: HTMLElement, items: HTMLElement[]) {
    list.replaceChildren(...items);
    if (overflow() <= 0.5) return;

    const pager = make("p", "term-pager");
    const prev = make("button", "term-page", "‹ 前");
    const next = make("button", "term-page", "次 ›");
    const label = make("span", "term-page-n");
    prev.type = next.type = "button";
    pager.append(prev, label, next);
    wrap.append(pager);

    // はみ出さなくなるまで、1 ページの数を減らす
    let per = items.length;
    list.replaceChildren(...items.slice(0, per));
    while (per > 1 && overflow() > 0.5) {
      per--;
      list.replaceChildren(...items.slice(0, per));
    }

    const pages = Math.ceil(items.length / per);
    let page = 0;
    const show = () => {
      list.replaceChildren(...items.slice(page * per, page * per + per));
      label.textContent = `${page + 1} / ${pages}`;
      prev.disabled = page === 0;
      next.disabled = page === pages - 1;
    };
    prev.addEventListener("click", () => {
      page = Math.max(0, page - 1);
      show();
    });
    next.addEventListener("click", () => {
      page = Math.min(pages - 1, page + 1);
      show();
    });
    show();
  }

  const list: Out["list"] = (items, opts = {}) => {
    const wrap = make("div", "term-paged");
    const box = make("div", `term-list${opts.grid ? " is-grid" : ""}`);
    wrap.append(box);
    append(wrap);
    if (touch) paginate(wrap, box, items);
    else box.append(...items);
    onAppend();
    return wrap;
  };

  const kv: Out["kv"] = (rows) => {
    const dl = make("dl", "term-kv");
    for (const [k, v] of rows) {
      const div = make("div");
      const dt = make("dt", "", k);
      const dd = make("dd");
      dd.append(v);
      div.append(dt, dd);
      dl.append(div);
    }
    return append(dl);
  };

  const art: Out["art"] = (lines, cls = "") => {
    const pre = make("pre", `term-art ${cls}`.trim());
    lines.forEach((text, i) => {
      if (i > 0) pre.append("\n");
      let plain = "";
      for (const ch of text) {
        if (!isWide(ch)) {
          plain += ch;
          continue;
        }
        if (plain) pre.append(plain);
        plain = "";
        pre.append(make("span", "w2", ch));
      }
      if (plain) pre.append(plain);
    });
    return append(pre);
  };

  return {
    line,
    row,
    block: append,
    run,
    link,
    list,
    kv,
    art,
    clear: () => log.replaceChildren(),
  };
}

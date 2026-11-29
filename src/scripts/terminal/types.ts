// ミニターミナルの部品どうしで共有する型。

/** AboutTerminal.astro が本体のデータから作って、ページに JSON で埋め込むもの */
export interface TermData {
  profile: {
    kana: string;
    kanji: string;
    handle: string;
    univ: string;
    club: string;
    mbti: string;
    /** YYYY-MM-DD */
    birthday: string;
    uuid: string;
  };
  skills: string[];
  interests: { section: string; items: string[] }[];
  certs: { name: string; date: string }[];
  timeline: { date: string; desc: string }[];
  env: {
    section: string;
    meta?: string;
    rows: { k: string; v: string }[];
    link?: { href: string; tag: string };
  }[];
  works: {
    slug: string;
    name: string;
    year: string;
    status: "completed" | "in-progress";
    tags: string[];
    description: string;
    url?: string;
    github?: string;
  }[];
  /** 新しい順。date は YYYY/MM/DD */
  posts: { title: string; url: string; date: string; source: string }[];
  links: { name: string; url: string }[];
  socials: { name: string; url: string }[];
  uptimes: { label: string; since: string }[];
}

/** 出力の書き出し口(out.ts) */
export interface Out {
  /** 1 行の文字 */
  line(text: string, cls?: string): HTMLElement;
  /** 文字と部品(ボタン・リンク)を混ぜた 1 行 */
  row(parts: (string | Node)[], cls?: string): HTMLElement;
  /** 好きな要素をそのまま出す */
  block<T extends HTMLElement>(el: T): T;
  /** 押すとコマンドを実行するボタン(まだ出力には足さない) */
  run(label: string, cmd: string, cls?: string): HTMLButtonElement;
  /** リンク(まだ出力には足さない) */
  link(label: string, href: string, opts?: { external?: boolean; reload?: boolean; cls?: string }): HTMLAnchorElement;
  /** 一覧。スマホでは画面に収まる数ずつページ送りにする */
  list(items: HTMLElement[], opts?: { grid?: boolean }): HTMLElement;
  /** 項目名と値の表 */
  kv(rows: [string, string | Node][]): HTMLElement;
  /** アスキーアート。全角の文字も 2 文字ぶんの幅にそろえる */
  art(lines: string[], cls?: string): HTMLElement;
  clear(): void;
}

/** 止め方。ctrl-c … Ctrl+C だけ / any … どのキー・どこを押しても / never … 止められない(sl) */
export type StopOn = "ctrl-c" | "any" | "never";

export interface Job {
  /** 止められたら abort される */
  signal: AbortSignal;
  done(): void;
}

export interface Ctx {
  root: HTMLElement;
  /** 出力が描かれる画面(スマホでは高さが固定) */
  screen: HTMLElement;
  out: Out;
  data: TermData;
  /** ターミナルの中のファイル(fs.ts) */
  fs: import("./fs").Dir;
  touch: boolean;
  reduceMotion: boolean;
  /** sudo で実行中か */
  sudo: boolean;
  /** 今いる場所(/ からの各段) */
  cwd: string[];
  setCwd(path: string[]): void;
  history: string[];
  clearHistory(): void;
  /** そのコマンドがあるか(sudo の「command not found」用) */
  knows(cmd: string): boolean;
  /** 別のコマンドを、打ったことにせずに実行する(別名・sudo 用) */
  exec(cmd: string): Promise<void>;
  /** 時間のかかる処理の間は入力を止める */
  job(stop: StopOn): Job;
  /** 次に打った(押した)文字を受け取る。true を返すと受け取りを終える */
  capture(fn: (text: string) => boolean): void;
  /** 止められると(signal が abort されると) false で終わる待ち時間 */
  sleep(ms: number, signal?: AbortSignal): Promise<boolean>;
  /** 最初の fastfetch の表示を、もう一度出す */
  fastfetch(): void;
  /** このページを離れる・作り直すときに呼ばれる片付け */
  onDestroy(fn: () => void): void;
  /** sudo のパスワードを聞いたか(本物と同じく、2 回目からは聞かない) */
  sudoAsked: boolean;
}

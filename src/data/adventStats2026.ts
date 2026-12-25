// 一人アドカレ2026の集計データ。エピローグ(content/blog/advent2026-finish/index.mdx)から
// components/epilogue/ のグラフを通して表示する。
// 手で書く数字は posts だけ。合計・平均・割合はすべてここから計算する。
import type { AdventSource } from "./advent2026";

export interface AdventPostStat {
  /** 0 はプロローグ */
  day: number;
  title: string;
  platform: AdventSource;
  /** 公開ページから数えた概算(2026-12-25 時点)。コード・表・見出しは含み、空白・改行・目次・リンクカード・サイト共通部分は除く */
  chars: number;
}

export const posts: AdventPostStat[] = [
  { day: 0, title: "一人アドカレ開始", platform: "blog", chars: 1293 },
  { day: 1, title: "Arch Linuxって何？", platform: "blog", chars: 4214 },
  { day: 2, title: "Rust製Discord Bot", platform: "zenn", chars: 4538 },
  { day: 3, title: "ArToram制作記", platform: "blog", chars: 6628 },
  { day: 4, title: "デュアルブート生活", platform: "qiita", chars: 4718 },
  { day: 5, title: "Rubyでブルアカの背景", platform: "blog", chars: 4393 },
  { day: 6, title: "Archデスクトップ構築", platform: "blog", chars: 4612 },
  { day: 7, title: "Vextra制作記", platform: "blog", chars: 3454 },
  { day: 8, title: "技術記事の書き方", platform: "note", chars: 1892 },
  { day: 9, title: "昔の記事を添削", platform: "note", chars: 1902 },
  { day: 10, title: "Classroom拡張機能", platform: "zenn", chars: 7991 },
  { day: 11, title: "CaelestiaにAI使用量表示", platform: "zenn", chars: 6116 },
  { day: 12, title: "Gitコミットで一年を振り返る", platform: "qiita", chars: 7423 },
  { day: 13, title: "技術書を出版した話", platform: "note", chars: 2082 },
  { day: 14, title: "記事媒体の使い分け", platform: "note", chars: 1805 },
  { day: 15, title: "個人サイト全紹介", platform: "qiita", chars: 5794 },
  { day: 16, title: "やらかし大賞", platform: "blog", chars: 5011 },
  { day: 17, title: "Radeon＋ROCmでローカルLLM", platform: "zenn", chars: 8440 },
  { day: 18, title: "開発環境の変化", platform: "note", chars: 2559 },
  { day: 19, title: "未経験から電通大で1年半", platform: "note", chars: 5053 },
  { day: 20, title: "プログラム配属", platform: "blog", chars: 3783 },
  { day: 21, title: "情報Ⅰから応用情報まで", platform: "blog", chars: 3048 },
  { day: 22, title: "生成AI時代の成功と失敗", platform: "blog", chars: 4412 },
  { day: 23, title: "買ってよかったもの", platform: "note", chars: 3932 },
  { day: 24, title: "作ったもの全部振り返り", platform: "blog", chars: 4807 },
  { day: 25, title: "作ることが好きな理由", platform: "blog", chars: 6181 },
];

export const platformLabels: Record<AdventSource, string> = {
  blog: "Local",
  zenn: "Zenn",
  qiita: "Qiita",
  note: "note",
};

const sum = (list: AdventPostStat[]) => list.reduce((acc, post) => acc + post.chars, 0);

export const total = sum(posts);
/** プロローグを除いた Day 1〜25 の合計 */
export const mainTotal = sum(posts.filter((post) => post.day > 0));
export const average = total / posts.length;
/** 400字詰め原稿用紙に換算した枚数 */
export const manuscriptPages = total / 400;
export const longest = posts.reduce((a, b) => (b.chars > a.chars ? b : a));

/** 媒体ごとの集計。円グラフはこの順に時計回りで並ぶ(隣り合う色が見分けやすい順) */
export const platforms = (["blog", "zenn", "qiita", "note"] as const).map((id) => {
  const list = posts.filter((post) => post.platform === id);
  const chars = sum(list);
  return { id, label: platformLabels[id], posts: list, chars, share: chars / total };
});

/** 1234.5 → "1,235" */
export const formatCount = (n: number) => Math.round(n).toLocaleString("ja-JP");

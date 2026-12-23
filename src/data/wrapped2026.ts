// 24日目の記事「2026年に作ったもの全部振り返る」のデータ。
// 記事(content/blog/product-2026/index.mdx)から components/wrapped/ の部品を通して表示する。
// 順位や一言を変えたいときは、このファイルだけ直せばいい。

/** 集計は 2026-12-23 時点。マージと bot を除いた、全ブランチのコミット数(12日目の記事と同じ数え方・同じ11リポジトリ) */
export const stats = [
  { label: "作ったもの", value: "11", unit: "個", note: "完成 10 / 未完成 1" },
  { label: "コミット", value: "1,092", unit: "本", note: "11リポジトリの合計" },
  { label: "今も毎週使ってる", value: "5", unit: "/ 11", note: "残りの半分は？🤔" },
  { label: "大改造した", value: "7", unit: "/ 11", note: "もはや伝統芸だろ" },
];

export const topCommits = [
  { name: "ToraMutton's Homepage", count: 494 },
  { name: "dotfiles(Arch / Windows)", count: 207 },
  { name: "Vextra", count: 172 },
  { name: "ArToram", count: 53 },
  { name: "fxtwitter-bot", count: 21 },
];

export const devType = {
  name: "バランス型",
  alias: "別名: ドパガキ",
};

/** 開発時のテンションと、現在の使用頻度(どちらも体感の %) */
export const gaps = [
  { name: "TORANOI", hype: 95, usage: 0, verdict: "未完の美" },
  { name: "Vextra", hype: 90, usage: 15, verdict: "作るだけ作って使ってない" },
  { name: "Windows11 Dotfiles", hype: 85, usage: 5, verdict: "OS移行の犠牲者" },
  { name: "Classroom-PDF-Saver", hype: 45, usage: 95, verdict: "逆落差" },
];

export const tiers = [
  { rank: "S", items: ["ToraMutton's Homepage", "Classroom-PDF-Saver", "caelestia-ai-usage"] },
  { rank: "A", items: ["Arch Linux Dotfiles", "はじめてのホームページ制作ガイド", "fxtwitter-bot"] },
  { rank: "B", items: ["Vextra", "ArToram"] },
  { rank: "C", items: ["ba-bg-ruby", "Windows11 Dotfiles"] },
  { rank: "冬眠", items: ["TORANOI"] },
];

/** つながり図。main: true は Works に載っている作品 */
export const chains: { title: string; nodes: { when: string; name: string; main?: boolean }[] }[] = [
  {
    title: "Arch Linux から",
    nodes: [
      { when: "2月", name: "Arch Linux Dotfiles", main: true },
      { when: "3月", name: "スクショに使える壁紙が欲しい" },
      { when: "3月", name: "ArToram", main: true },
    ],
  },
  {
    title: "ノートPCの引っ越し",
    nodes: [
      { when: "4月", name: "Windows11 Dotfiles", main: true },
      { when: "9月", name: "ノートPCも Arch に移行" },
      { when: "9月", name: "caelestia-ai-usage", main: true },
    ],
  },
  {
    title: "ホームページから",
    nodes: [
      { when: "1月", name: "ToraMutton's Homepage", main: true },
      { when: "8月", name: "ホームページ制作ガイド", main: true },
      { when: "9月", name: "相互リンクが増えて /links が独立" },
    ],
  },
  {
    title: "Three.js",
    nodes: [
      { when: "3月", name: "Vextra", main: true },
      { when: "11月", name: "3D部屋(ボツ)" },
      { when: "11月", name: "Homepage v3", main: true },
    ],
  },
  {
    title: "サーバーの監視",
    nodes: [
      { when: "4月", name: "学内イベントのNOC" },
      { when: "7月", name: "TORANOI", main: true },
    ],
  },
];

// /about のミニターミナルで使う「文章」の置き場。ここだけ触れば、ネタの文言や一覧を増やせる。
// 動き本体は src/scripts/terminal/ 以下。
//
// サイトの情報(プロフィール・作品・記事など)はここに書かない。
// components/about/AboutTerminal.astro が本体のデータ(about.ts / works.ts など)から作って渡すので、
// 本体を直せばターミナルも勝手に直る。

// =====================================================
// help(名前を押すとそのまま実行される)
// =====================================================
export const HELP_GROUPS: { title: string; cmds: string[] }[] = [
  { title: "見る", cmds: ["ls", "cat", "cd", "tree", "pwd"] },
  { title: "わたし", cmds: ["fastfetch", "whoami", "uptime", "date", "music"] },
  { title: "移動", cmds: ["open"] },
  { title: "その他", cmds: ["history", "man", "echo", "clear"] },
  { title: "遊ぶ", cmds: ["ls /usr/games"] },
];

/** help の最後に添える、隠しコマンドがあることのヒント */
export const HELP_HINT = "ほかにも、いろいろ隠れています。 ls -a で探してみて";

// =====================================================
// man(man <コマンド> で出す説明)
// =====================================================
export const MAN: Record<string, string> = {
  help: "使えるコマンドの一覧",
  ls: "ファイルの一覧。 -a で隠しファイル、-l で詳しく",
  cat: "ファイルの中身を表示",
  cd: "場所を移動。 cd .. で 1 つ上、cd だけでホームへ",
  pwd: "今いる場所",
  tree: "ホームの中身を木の形で",
  open: "このサイトのページへ移動。 open blog / about / links / home / advent / retro",
  fastfetch: "プロフィールをもう一度表示(neofetch でも可)",
  whoami: "わたしはだれ",
  uptime: "起動してからの時間",
  date: "今の日時(日本時間)",
  music: "今日の一曲を抽選",
  history: "このターミナルで打ったコマンド。 history -c で消える",
  man: "コマンドの説明",
  echo: "文字をそのまま返す",
  clear: "画面をきれいにする(Ctrl+L)",
  uname: "OS の名前。 -a で全部",
  who: "ログイン中のユーザー",
  id: "ユーザーとグループ",
  ping: "相手に届くか確かめる",
  git: "log / status / blame / push など",
  sudo: "管理者として実行",
  rm: "ファイルを消す。気をつけて",
  yay: "AUR も扱えるパッケージマネージャー",
  pacman: "Arch Linux のパッケージマネージャー",
  sl: "蒸気機関車(steam locomotive)。ls の打ち間違いをたしなめる",
  cmatrix: "文字の雨。何か押すと止まる",
  top: "動いているプロセス",
  yes: "y を言い続ける",
};

// =====================================================
// /usr/games(ls /usr/games に並ぶネタ。押すと run が実行される)
// =====================================================
export const GAMES: { name: string; run: string }[] = [
  { name: "sl", run: "sl" },
  { name: "cmatrix", run: "cmatrix" },
];

// =====================================================
// ~/.bash_history
// 隠しネタの入口。一覧(help や補完)には出さないコマンドを、誰かが過去に打った体で並べる。
// スマホは文字を打てないので、ここから押して実行できるようにしている
// =====================================================
export const BASH_HISTORY: string[] = [
  "yay -Syu",
  "sl",
  "cmatrix",
  "top",
  "git push --force",
  ":(){ :|:& };:",
  "cat /dev/urandom",
  "sudo rm -rf /",
  "sudo rm -rf / --no-preserve-root",
];

// =====================================================
// top / htop
// =====================================================
export const TOP_PROCS: { pid: number; cpu: string; mem: string; cmd: string }[] = [
  { pid: 1, cpu: "99.9", mem: "12.3", cmd: "procrastination" },
  { pid: 404, cpu: "42.0", mem: "8.1", cmd: "twitter" },
  { pid: 620, cpu: "31.4", mem: "6.0", cmd: "music --random" },
  { pid: 1225, cpu: "12.5", mem: "3.2", cmd: "advent-calendar --write" },
];

// =====================================================
// /etc/os-release(VERSION_ID は年齢から自動で入る)
// =====================================================
export const OS_NAME = "ToraMutton";

// =====================================================
// 見つからなかったとき・特別な反応
// =====================================================
/** 知らないコマンドを打ったとき。cmd は打った文字の最初の単語 */
export const notFound = (cmd: string) => `command not found: ${cmd}  (help でコマンド一覧)`;

/** sudo su など、権限ごと渡すように頼まれたとき */
export const SUDO_DENIED = "toramutton is not in the sudoers file. This incident will be reported.";

/** apt や brew を打ったとき */
export const NOT_ARCH = "I use Arch btw. (pacman か yay を使ってね)";

// =====================================================
// おまけ(打った文字と完全に一致したら、out を返すだけの小ネタ)
// =====================================================
// href を付けると出力がそのページへのリンクになる。
// run を付けると、out の代わりに別のコマンドを実行する(古いコマンド名を、本体のデータに向けるのに使う)。
// 一覧(補完)に出したくないものは hidden: true。
export interface TerminalCommand {
  cmd: string;
  out?: string;
  href?: string;
  run?: string;
  hidden?: boolean;
}

export const terminalCommands: TerminalCommand[] = [
  { cmd: "exit", out: "どこへ行くんですか", hidden: true },
  { cmd: "logout", out: "どこへ行くんですか", hidden: true },
  { cmd: "git commit", out: "nothing to commit, working tree clean", hidden: true },
  { cmd: "git pull", out: "Already up to date.", hidden: true },
  { cmd: "git push", out: "Everything up-to-date", hidden: true },
  { cmd: "git blame", out: "toramutton  100.0%  (ぜんぶ自分のせい)", hidden: true },
  { cmd: "cat gpa", out: "it's fine" },
  { cmd: "cat girlfriend", out: "404 Not Found" },
];

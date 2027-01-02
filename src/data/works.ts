// 作品のデータ。トップの Works(src/components/home/WorksSection.astro)と /retro が並べる。
//
// 作品を足すときは、下の works 配列に1つオブジェクトを足すだけでいい。
// status は「完成(completed)」か「制作中(in-progress)」。トップのカードには制作中だけバッジが付く。
// category は以前の分野カード用の区分で、いまは画面には出ない。
//
// スクリーンショットを付けるなら src/assets/works/ に画像を置き、
// このファイルの先頭で import してから image に渡す（Astro が自動で圧縮してくれる）。
// アイコンは https://lucide.dev で名前を探して import に足す。

import type { ImageMetadata } from "astro";

import archdotImage from "../assets/works/arch.webp";
import artoramImage from "../assets/works/artoram.webp";
import baBgRubyImage from "../assets/works/ba-bg-ruby.webp";
import caelestiaAiUsageImage from "../assets/works/caelestia-ai-usage.webp";
import fxtwitterImage from "../assets/works/fxtwitter-bot.webp";
import guideBookImage from "../assets/works/homepage-guide.webp";
import homepageImage from "../assets/works/toramutton.webp";
import vextraImage from "../assets/works/vextra.webp";
import windotImage from "../assets/works/windotfiles.webp";

import {
  BookOpen,
  Chrome,
  Code2,
  Cpu,
  FileVideo,
  Gamepad2,
  Gauge,
  LayoutGrid,
  Shapes,
  Sparkles,
  Terminal,
} from "lucide-astro";

/** 作品の分野。以前の分野カード用の区分で、いまは画面には出ない */
export type WorkCategory = "web" | "desktop" | "art" | "tools";

export interface Work {
  name: string;
  description: string;
  /** 公開URL。無ければ省略 */
  url?: string;
  /** ソースコード。無ければ省略 */
  github?: string;
  tags: string[];
  icon: typeof Code2;
  year: string;
  status: "completed" | "in-progress";
  category: WorkCategory;
  image?: ImageMetadata;
  /** トップのカルーセルでの画像の収め方。省略すると cover(枠いっぱいに切り抜く)。
   *  極端な横長で切ると中身が欠けるものは "contain"(全体を収めて余白を出す) */
  imageFit?: "cover" | "contain";
  /** cover で切り抜くときの基準位置(CSS の object-position。例: "top")。省略は中央 */
  imagePosition?: string;
}

export const works: Work[] = [
  {
    name: "ToraMutton's Homepage",
    description:
      "このサイトです。外部の記事も集めて、毎日自動でリビルドしています。",
    url: "https://toramutton.me",
    github: "https://github.com/ToraMutton/toramutton-homepage",
    tags: ["Astro", "TypeScript", "Vercel"],
    icon: Code2,
    year: "2026",
    status: "completed",
    category: "web",
    image: homepageImage,
  },
  {
    name: "Arch Linux Dotfiles",
    description:
      "HyprlandとCaelestia Shellで組んだ、Arch Linuxの設定一式。",
    tags: ["Linux", "Hyprland", "Caelestia"],
    icon: Terminal,
    year: "2026",
    url: "",
    github: "https://github.com/ToraMutton/dotfiles",
    status: "completed",
    category: "desktop",
    image: archdotImage,
  },
  {
    name: "caelestia-ai-usage",
    description:
      "AIの利用枠を、枠を消費せずにバーへ表示するウィジェット。",
    tags: ["Python", "QML", "Caelestia"],
    icon: Gauge,
    year: "2026",
    url: "",
    github: "https://github.com/ToraMutton/caelestia-ai-usage",
    status: "completed",
    category: "desktop",
    image: caelestiaAiUsageImage,
    imageFit: "contain",
  },
  {
    name: "はじめてのホームページ制作ガイド",
    description:
      "環境構築から公開まで、一冊で辿れるZennの無料の本。",
    url: "https://zenn.dev/toramutton/books/homepage-guide",
    tags: ["Astro", "Vercel", "Zenn"],
    icon: BookOpen,
    year: "2026",
    status: "completed",
    category: "web",
    image: guideBookImage,
    imagePosition: "top",
  },
  {
    name: "ArToram",
    description:
      "20種類の描画アルゴリズムを持つ、幾何学アートジェネレーター。",
    tags: ["TypeScript", "Canvas API", "React"],
    icon: Shapes,
    year: "2026",
    url: "https://artoram.toramutton.me",
    github: "https://github.com/ToraMutton/artoram",
    status: "completed",
    category: "art",
    image: artoramImage,
  },
  {
    name: "Vextra",
    description:
      "3Dプレビュー付きの、ブラウザで動くMinecraftスキンエディター。",
    tags: ["TypeScript", "Three.js", "React"],
    icon: Gamepad2,
    year: "2026",
    url: "https://vextra.toramutton.me/",
    github: "https://github.com/ToraMutton/minecraft-skin-editor",
    status: "completed",
    category: "web",
    image: vextraImage,
  },
  {
    name: "ba-bg-ruby",
    description:
      "ブルアカ風の背景を、gemなしのRubyだけで描くジェネレーター。",
    tags: ["Ruby", "Generative Art", "Blue Archive"],
    icon: Sparkles,
    year: "2026",
    url: "",
    github: "https://github.com/ToraMutton/ba-bg-ruby",
    status: "completed",
    category: "art",
    image: baBgRubyImage,
  },
  {
    name: "Windows11 Dotfiles",
    description:
      "GlazeWMとZebarで組んだ、タイル型環境の設定ファイル。",
    tags: ["GlazeWM", "Zebar", "React"],
    icon: LayoutGrid,
    year: "2026",
    url: "",
    github: "https://github.com/ToraMutton/windows-dotfiles",
    status: "completed",
    category: "desktop",
    image: windotImage,
    imageFit: "contain",
  },
  {
    name: "fxtwitter-bot",
    description:
      "ツイートのリンクを保存しやすい形に直す、Rust製のDiscord bot。",
    tags: ["fly.io", "Rust", "Docker"],
    icon: FileVideo,
    year: "2026",
    url: "",
    github: "https://github.com/ToraMutton/fxtwitter-bot",
    status: "completed",
    category: "tools",
    image: fxtwitterImage,
    imageFit: "contain",
  },
  {
    name: "Classroom-PDF-Saver",
    description:
      "ClassroomのPDF保存を、ワンクリックで済ませるChrome拡張。",
    tags: ["JavaScript", "拡張機能"],
    icon: Chrome,
    year: "2026",
    url: "",
    github: "https://github.com/ToraMutton/classroom-pdf-saver",
    status: "completed",
    category: "tools",
  },
  {
    name: "TORANOI",
    description:
      "RadeonとROCmで、ローカルLLM環境と自作チャットUIを作る計画。",
    tags: ["Python", "ROCm", "LLM"],
    icon: Cpu,
    year: "2026",
    github: "https://github.com/ToraMutton/local-ai-rocm",
    status: "in-progress",
    category: "tools",
  },
];

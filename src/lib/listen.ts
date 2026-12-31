// 朗读用的文字处理（纯函数，方便测试）：判断中英文、把符号换成读法、长句切短、按章组播放列表
import type { GuideChapter } from "../data/guides";
import { lessonNotes } from "../data/notes";
import type { Unit } from "../data/types";
import { autoPoints } from "./brief";
import { unitFullTitle } from "./practice";

export type SpeechLang = "zh" | "en";

/** 播放列表的一段：显示用的标题 + 要读的句子；“下一段”按段跳 */
export interface Segment {
  label: string;
  lang: SpeechLang;
  texts: string[];
}

const CJK = /[\u3400-\u9fff]/;

/** 没有汉字、有英文字母的按英文读，其余按中文读（中文语音也能读夹在中间的英文词） */
export function detectLang(text: string): SpeechLang {
  return !CJK.test(text) && /[A-Za-z]/.test(text) ? "en" : "zh";
}

const ZH_READ: [RegExp, string][] = [
  [/\p{Extended_Pictographic}\uFE0F?/gu, ""],
  [/_{2,}/g, "空"],
  [/→|⇒|->/g, "到"],
  [/⊆|⊂/g, "包含于"],
  [/⊇|⊃/g, "包含"],
  [/≥|>=/g, "大于等于"],
  [/≤|<=/g, "小于等于"],
  [/≠|!=|<>/g, "不等于"],
  [/×/g, "乘"],
  [/÷/g, "除以"],
  [/(\d)\s*[~～]\s*(\d)/g, "$1到$2"],
  [/……|…/g, "，"],
  [/\s*·\s*/g, "，"],
];

const EN_READ: [RegExp, string][] = [
  [/\p{Extended_Pictographic}\uFE0F?/gu, ""],
  [/^[ \t]*\[\d+\][ \t]*/gm, ""],
  [/_{2,}/g, " blank "],
  [/&/g, " and "],
  [/…/g, ", "],
  [/\s*·\s*/g, ", "],
];

/** 把读出来会很怪的符号换成说法 */
export function speakable(text: string, lang: SpeechLang): string {
  let t = text;
  for (const [re, to] of lang === "zh" ? ZH_READ : EN_READ) t = t.replace(re, to);
  // 换行留着：切句时按换行分开（标题、段落）
  return t.replace(/[ \t\u3000]+/g, " ").replace(/ *\n[\s]*/g, "\n").trim();
}

/** 按句切开；超过 max 字的句子再按逗号切（有的朗读引擎读长句会中途断掉） */
export function splitSentences(text: string, lang: SpeechLang, max = 140): string[] {
  const parts = lang === "en" ? text.split(/(?<=[.!?;:])\s+|\n+/) : text.split(/(?<=[。！？；\n])/);
  const out: string[] = [];
  for (const raw of parts) {
    const p = raw.trim();
    if (!p) continue;
    if (p.length <= max) {
      out.push(p);
      continue;
    }
    let cur = "";
    for (const piece of p.split(lang === "en" ? /(?<=,)\s*/ : /(?<=[，、,])/)) {
      if (cur && cur.length + piece.length > max) {
        out.push(cur.trim());
        cur = "";
      }
      cur += piece;
    }
    if (cur.trim()) out.push(cur.trim());
  }
  return out;
}

/** 一段文字 → 一段播放内容（语言自动判断，可以指定） */
export function segment(label: string, texts: string[], lang?: SpeechLang): Segment {
  const l = lang ?? detectLang(texts.join(" "));
  return { label, lang: l, texts: texts.flatMap((t) => splitSentences(speakable(t, l), l)) };
}

/** 一章的播放列表：有考前必背的先读必背，再按课读知识卡 */
export function chapterSegments(unit: Unit, chapter?: GuideChapter): Segment[] {
  const title = unitFullTitle(unit);
  const segs: Segment[] = [];
  if (chapter) segs.push(segment(`${title} · 必背`, [`${title}。必背。`, ...chapter.points], "zh"));
  for (const l of unit.lessons) {
    const points = lessonNotes(l.id) ?? autoPoints(l);
    segs.push(segment(`${title} · ${l.title}`, [`${l.title}。`, ...points], "zh"));
  }
  return segs;
}

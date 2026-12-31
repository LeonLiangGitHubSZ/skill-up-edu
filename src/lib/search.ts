// 知识页搜索：在知识卡、考前必背和题目（题干、选项、答案、解析）里找关键词；多个词用空格隔开，要全部出现
import { getBank } from "../data/banks";
import { courseGuide } from "../data/guides";
import { lessonNotes } from "../data/notes";
import type { Question, Unit } from "../data/types";

export interface NoteHit {
  course: string;
  unit: Unit;
  /** 课名，或“必背”（复习指南里的按章必背） */
  where: string;
  text: string;
}

export interface QuestionHit {
  course: string;
  unit: Unit;
  q: Question;
}

export interface SearchResult {
  notes: NoteHit[];
  questions: QuestionHit[];
  /** 没截断前的命中数 */
  noteTotal: number;
  questionTotal: number;
}

/** 全角转半角、英文转小写 */
export const normalize = (s: string) => s.normalize("NFKC").toLowerCase();

export const searchTerms = (query: string) => normalize(query).split(/\s+/).filter(Boolean);

function questionText(q: Question): string {
  const parts = [q.stem, q.passage, q.code, q.kp, q.explain];
  if (q.type === "single" || q.type === "multi") parts.push(...q.options);
  if (q.type === "fill") parts.push(...q.answers);
  if (q.type === "judge") parts.push(q.fix);
  if (q.type === "short") parts.push(...q.points, q.answer);
  return normalize(parts.filter(Boolean).join("\n"));
}

const textCache = new Map<string, string>();
const cachedText = (q: Question) => {
  let t = textCache.get(q.id);
  if (t === undefined) textCache.set(q.id, (t = questionText(q)));
  return t;
};

export function search(codes: string[], query: string, limit = 40): SearchResult {
  const terms = searchTerms(query);
  const out: SearchResult = { notes: [], questions: [], noteTotal: 0, questionTotal: 0 };
  if (!terms.length) return out;
  const match = (text: string) => terms.every((t) => text.includes(t));
  for (const course of codes) {
    const bank = getBank(course);
    if (!bank) continue;
    const guide = courseGuide(course);
    for (const unit of bank.units) {
      const noteHit = (where: string, text: string) => {
        if (!match(normalize(text))) return;
        out.noteTotal++;
        if (out.notes.length < limit) out.notes.push({ course, unit, where, text });
      };
      for (const p of guide?.chapters.find((c) => c.unit === unit.unit)?.points ?? []) noteHit("必背", p);
      for (const lesson of unit.lessons) {
        for (const p of lessonNotes(lesson.id) ?? []) noteHit(lesson.title, p);
        for (const q of lesson.questions) {
          if (!match(cachedText(q))) continue;
          out.questionTotal++;
          if (out.questions.length < limit) out.questions.push({ course, unit, q });
        }
      }
    }
  }
  return out;
}

/** 把文字按关键词切开，命中的部分 hit=true（界面上高亮） */
export function highlight(text: string, terms: string[]): { s: string; hit: boolean }[] {
  if (!terms.length) return [{ s: text, hit: false }];
  const norm = normalize(text);
  // NFKC 可能改变长度（极少见），长度不一致时不高亮
  if (norm.length !== text.length) return [{ s: text, hit: false }];
  const marks = new Array<boolean>(text.length).fill(false);
  for (const t of terms) {
    let i = norm.indexOf(t);
    while (i !== -1) {
      marks.fill(true, i, i + t.length);
      i = norm.indexOf(t, i + t.length);
    }
  }
  const out: { s: string; hit: boolean }[] = [];
  for (let i = 0; i < text.length; i++) {
    const last = out[out.length - 1];
    if (last && last.hit === marks[i]) last.s += text[i];
    else out.push({ s: text[i], hit: marks[i] });
  }
  return out;
}

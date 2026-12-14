// 速览模式：按章快速过一遍，不扣体力、不计入学习记录；每课的题前面先放一张知识讲解卡
import { lessonNotes } from "../data/notes";
import type { Lesson, Question, Unit } from "../data/types";

export interface BriefCard {
  title: string;
  points: string[];
  /** notes = 专门写的知识卡；auto = 用题目的知识点和解析拼的 */
  source: "notes" | "auto";
}

export interface Brief {
  questions: Question[];
  /** 键是这一课第一题在 questions 里的下标：答到这一题之前先看这张卡 */
  cards: Record<number, BriefCard>;
}

const AUTO_MAX = 6;

/** 没写知识卡的课：每个知识点取第一道题的解析（主观题取前两条得分要点），最多 6 条 */
export function autoPoints(lesson: Lesson): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const q of lesson.questions) {
    if (seen.has(q.kp)) continue;
    seen.add(q.kp);
    out.push(`${q.kp}：${q.type === "short" ? q.points.slice(0, 2).join("；") : q.explain}`);
    if (out.length >= AUTO_MAX) break;
  }
  return out;
}

type NotesFor = (lessonId: string) => string[] | undefined;

export function lessonCard(lesson: Lesson, notesFor: NotesFor = lessonNotes): BriefCard {
  const notes = notesFor(lesson.id);
  return notes?.length ? { title: lesson.title, points: notes, source: "notes" } : { title: lesson.title, points: autoPoints(lesson), source: "auto" };
}

/** 一章的速览：按课的顺序，每课一张讲解卡加这一课的题；标记“题有问题”的题跳过，题全被跳过的课不出卡 */
export function buildBrief(unit: Unit, flags: Record<string, unknown> = {}, notesFor: NotesFor = lessonNotes): Brief {
  const questions: Question[] = [];
  const cards: Record<number, BriefCard> = {};
  for (const lesson of unit.lessons) {
    const qs = lesson.questions.filter((q) => !flags[q.id]);
    if (!qs.length) continue;
    cards[questions.length] = lessonCard(lesson, notesFor);
    questions.push(...qs);
  }
  return { questions, cards };
}

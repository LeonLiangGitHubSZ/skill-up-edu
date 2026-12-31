// 专项练习：按章、按题型抽题（错的、没做过的优先），以及每章的正确率（找薄弱章）
import type { Bank } from "../data/banks";
import type { Question, Unit } from "../data/types";
import type { AppState } from "./state";

export const PRACTICE_SIZE = 15;
/** 至少答过这么多题、正确率低于 WEAK_ACCURACY 的章标成“薄弱” */
export const WEAK_MIN_ANSWERED = 5;
export const WEAK_ACCURACY = 0.6;

/** 单元在界面上的名字：导论和专项单元用标题，其余用“第 N 章” */
export const unitLabel = (u: Unit): string => (u.unit === 0 || u.unit >= 90 ? u.title : `第 ${u.chapter ?? u.unit} 章`);
export const unitFullTitle = (u: Unit): string => (u.unit === 0 || u.unit >= 90 ? u.title : `第 ${u.chapter ?? u.unit} 章 · ${u.title}`);

export const unitQuestions = (u: Unit): Question[] => u.lessons.flatMap((l) => l.questions);

export interface ChapterStat {
  unit: Unit;
  /** 题数（不含标记“题有问题”的题） */
  total: number;
  /** 做过的题数 */
  answered: number;
  /** 最近一次答对的题数 */
  right: number;
  /** right / answered；一题没做过时为 null */
  accuracy: number | null;
  weak: boolean;
}

export function chapterStats(bank: Bank, s: AppState): ChapterStat[] {
  return bank.units.map((unit) => {
    let total = 0;
    let answered = 0;
    let right = 0;
    for (const q of unitQuestions(unit)) {
      if (s.flags[q.id]) continue;
      total++;
      const c = s.cards[q.id];
      if (!c) continue;
      answered++;
      if (c.last === "right") right++;
    }
    const accuracy = answered ? right / answered : null;
    return { unit, total, answered, right, accuracy, weak: answered >= WEAK_MIN_ANSWERED && accuracy !== null && accuracy < WEAK_ACCURACY };
  });
}

/** 抽题的优先级：上次答错 0、部分对 1、没做过 2、答对但还没掌握 3、已掌握 4 */
export function practiceRank(q: Question, s: AppState): number {
  const c = s.cards[q.id];
  if (!c) return 2;
  if (c.last === "wrong") return 0;
  if (c.last === "partial") return 1;
  return c.state === 2 ? 4 : 3;
}

/** 按优先级抽 n 题，同一优先级里随机；跳过标记“题有问题”的题 */
export function pickPractice(questions: Question[], s: AppState, n = PRACTICE_SIZE, rand: () => number = Math.random): Question[] {
  return questions
    .filter((q) => !s.flags[q.id])
    .map((q) => ({ q, rank: practiceRank(q, s), r: rand() }))
    .sort((a, b) => a.rank - b.rank || a.r - b.r)
    .slice(0, n)
    .map((x) => x.q);
}

export interface TypeGroup {
  key: string;
  label: string;
  questions: Question[];
}

const OBJECTIVE: [key: string, label: string][] = [
  ["single", "单选题"],
  ["multi", "多选题"],
  ["judge", "判断改错题"],
  ["fill", "填空题"],
  ["code", "代码题"],
];

/** 一门课按题型分组：客观题带代码 / SQL 的归“代码题”，主观题按 form 分（简答题、论述题……） */
export function typeGroups(bank: Bank, flags: Record<string, unknown> = {}): TypeGroup[] {
  const groups = new Map<string, TypeGroup>(OBJECTIVE.map(([key, label]) => [key, { key, label, questions: [] }]));
  for (const q of bank.questions.values()) {
    if (flags[q.id]) continue;
    const key = q.type === "short" ? `short:${q.form}` : q.code ? "code" : q.type;
    let g = groups.get(key);
    if (!g) {
      g = { key, label: `${q.type === "short" ? q.form : key}题`, questions: [] };
      groups.set(key, g);
    }
    g.questions.push(q);
  }
  return [...groups.values()].filter((g) => g.questions.length > 0);
}

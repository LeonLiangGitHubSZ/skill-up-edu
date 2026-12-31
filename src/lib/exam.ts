// 考试卡：最近一个考期里正在备考的课程、开考时间和倒计时
import { examStart, SESSIONS, type ExamSession } from "../data/program";
import { dayKey, daysBetween } from "./date";
import { studyingCourses } from "./plan";
import type { AppState } from "./state";

/** 每场考试 150 分钟（上午 9:00–11:30，下午 14:30–17:00） */
export const EXAM_MINUTES = 150;
/** 离第一场考试还有几天时开始在首页显示考试卡 */
export const EXAM_CARD_DAYS = 14;

export interface ExamItem {
  code: string;
  start: Date;
  end: Date;
}

export interface UpcomingExams {
  session: ExamSession;
  items: ExamItem[];
  /** 离第一场考试还有几天（按日历日） */
  daysLeft: number;
}

/** 最近一个还没考完、并且 EXAM_CARD_DAYS 天内开考的考期；没有就返回 null */
export function upcomingExams(s: AppState, now = new Date()): UpcomingExams | null {
  const studying = studyingCourses(s);
  const today = dayKey(now);
  for (const session of SESSIONS) {
    const items: ExamItem[] = [];
    for (const code of studying) {
      const start = examStart(code, session.id);
      if (start) items.push({ code, start, end: new Date(start.getTime() + EXAM_MINUTES * 60_000) });
    }
    items.sort((a, b) => a.start.getTime() - b.start.getTime());
    if (!items.length || items[items.length - 1].end <= now) continue;
    const daysLeft = daysBetween(today, dayKey(items[0].start));
    return daysLeft <= EXAM_CARD_DAYS ? { session, items, daysLeft } : null;
  }
  return null;
}

const hm = (d: Date) => `${d.getHours()}:${String(d.getMinutes()).padStart(2, "0")}`;

/** 一场考试的状态文字：还有 N 天 / 明天 / 今天 9:00 开考 / 正在考试 / 已考完 */
export function examStatus(item: ExamItem, now = new Date()): { text: string; done: boolean } {
  if (now >= item.end) return { text: "已考完", done: true };
  if (now >= item.start) return { text: "正在考试", done: false };
  const days = daysBetween(dayKey(now), dayKey(item.start));
  if (days === 0) return { text: `今天 ${hm(item.start)} 开考`, done: false };
  if (days === 1) return { text: `明天 ${hm(item.start)} 开考`, done: false };
  return { text: `还有 ${days} 天`, done: false };
}

export const examTimeRange = (item: ExamItem) => `${hm(item.start)}–${hm(item.end)}`;

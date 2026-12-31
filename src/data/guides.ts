// 考前复习资料：由仓库外的复习指南数据导出（../tools/exam-guide/export_app.py），不要手改 JSON。
// - guides/courses/<课程代码>.json：考试范围、复习重点、按章必背、答题技巧（目前只有 1 月考期的三门）
// - guides/sessions/<考期 id>.json：这一考期每天的冲刺建议、考前清单

export interface GuideChapter {
  no: number;
  title: string;
  /** 对应题库的单元号（uNN） */
  unit: number;
  /** 分量重的章 */
  heavy: boolean;
  about: string;
  points: string[];
  /** 主观题会怎么考 */
  subj: string;
  /** 大纲重点 / 常考 */
  key: string;
}

export interface CourseGuide {
  code: string;
  book: string;
  bookMeta: string;
  syllabus: string;
  scope: string;
  notExamined: string[];
  ratios: [string, string][];
  focus: string[];
  keyLabel: string;
  chapters: GuideChapter[];
  tips: [string, string][];
  /** 和同考期其他课程的交叉点：[连接, 说明] */
  cross: [string, string][];
}

export interface SessionGuide {
  id: string;
  generated: string;
  /** 日期 -> [短标签, 具体做什么] */
  days: Record<string, [string, string]>;
  /** 考前清单；id 用来记勾选，建好后不改 */
  checklist: { id: string; text: string }[];
  tip: string;
}

const courseModules = import.meta.glob<CourseGuide>("./guides/courses/*.json", { eager: true, import: "default" });
const sessionModules = import.meta.glob<SessionGuide>("./guides/sessions/*.json", { eager: true, import: "default" });

const COURSE_GUIDES = new Map(Object.values(courseModules).map((g) => [g.code, g]));
const SESSION_GUIDES = new Map(Object.values(sessionModules).map((g) => [g.id, g]));

export const courseGuide = (code: string): CourseGuide | undefined => COURSE_GUIDES.get(code);
export const sessionGuide = (id: string): SessionGuide | undefined => SESSION_GUIDES.get(id);

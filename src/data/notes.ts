// 速览模式的知识讲解卡：每门课一个文件 notes/<课程代码>.json，内容是 { 课 id: [要点, …] }。
// 没有写知识卡的课，速览时用这一课题目的知识点和解析自动拼一张（见 lib/brief.ts）。
const modules = import.meta.glob<Record<string, string[]>>("./notes/*.json", { eager: true, import: "default" });

const NOTES = new Map<string, string[]>();
for (const m of Object.values(modules)) for (const [lessonId, points] of Object.entries(m)) NOTES.set(lessonId, points);

export const lessonNotes = (lessonId: string): string[] | undefined => NOTES.get(lessonId);

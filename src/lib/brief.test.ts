import { describe, expect, it } from "vitest";
import type { Lesson, Question, Unit } from "../data/types";
import { autoPoints, buildBrief } from "./brief";

const base = { level: "识记" as const, explain: "解析" };
const single = (id: string, kp: string, explain = `${kp}的解析`): Question => ({ ...base, id, kp, explain, type: "single", stem: "题", options: ["a", "b", "c", "d"], answer: 0 });
const short = (id: string, kp: string): Question => ({ ...base, id, kp, type: "short", form: "简答", stem: "简答题", points: ["要点一", "要点二", "要点三"] });
const lesson = (id: string, questions: Question[]): Lesson => ({ id, title: `课 ${id}`, questions });
const unit = (lessons: Lesson[]): Unit => ({ course: "t", unit: 1, title: "第一章", lessons });

describe("速览组卷", () => {
  const l1 = lesson("t-u01-l1", [single("t-u01-l1-q1", "甲"), single("t-u01-l1-q2", "甲"), short("t-u01-l1-q3", "乙")]);
  const l2 = lesson("t-u01-l2", [single("t-u01-l2-q1", "丙"), single("t-u01-l2-q2", "丁")]);
  const l3 = lesson("t-u01-l3", [single("t-u01-l3-q1", "戊")]);

  it("按课的顺序排题，每课第一题前放一张讲解卡", () => {
    const b = buildBrief(unit([l1, l2]), {}, () => undefined);
    expect(b.questions.map((q) => q.id)).toEqual(["t-u01-l1-q1", "t-u01-l1-q2", "t-u01-l1-q3", "t-u01-l2-q1", "t-u01-l2-q2"]);
    expect(Object.keys(b.cards).map(Number)).toEqual([0, 3]);
    expect(b.cards[3].title).toBe("课 t-u01-l2");
  });

  it("标记有问题的题跳过；整课都被跳过时不出这张卡，后面的卡位置跟着变", () => {
    const b = buildBrief(unit([l1, l3, l2]), { "t-u01-l1-q1": "x", "t-u01-l3-q1": "x" }, () => undefined);
    expect(b.questions.map((q) => q.id)).toEqual(["t-u01-l1-q2", "t-u01-l1-q3", "t-u01-l2-q1", "t-u01-l2-q2"]);
    expect(Object.keys(b.cards).map(Number)).toEqual([0, 2]);
    expect(b.cards[2].title).toBe("课 t-u01-l2");
  });

  it("写了知识卡就用知识卡，没写的课用解析自动拼", () => {
    const b = buildBrief(unit([l1, l2]), {}, (id) => (id === "t-u01-l2" ? ["丙是……", "丁是……"] : undefined));
    expect(b.cards[0].source).toBe("auto");
    expect(b.cards[3]).toEqual({ title: "课 t-u01-l2", points: ["丙是……", "丁是……"], source: "notes" });
  });

  it("自动要点：同一知识点只取第一题，主观题取前两条得分要点，最多 6 条", () => {
    expect(autoPoints(l1)).toEqual(["甲：甲的解析", "乙：要点一；要点二"]);
    const many = lesson("t-u01-l9", Array.from({ length: 8 }, (_, i) => single(`t-u01-l9-q${i + 1}`, `点${i + 1}`)));
    expect(autoPoints(many)).toHaveLength(6);
  });
});

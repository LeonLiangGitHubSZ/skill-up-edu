import { describe, expect, it } from "vitest";
import { getBank } from "../data/banks";
import { examStatus, upcomingExams } from "./exam";
import { chapterStats, pickPractice, practiceRank, typeGroups, unitLabel } from "./practice";
import { createState, gradeQuestion } from "./state";

const at = (s: string) => new Date(s);
const bank = getBank("04751")!;

describe("专项练习", () => {
  it("错的、部分对的、没做过的、答对的依次优先，标记有问题的题跳过", () => {
    const s = createState(at("2026-12-20T08:00:00"));
    const qs = bank.units.find((u) => u.unit === 5)!.lessons.flatMap((l) => l.questions);
    const [a, b, c, d] = qs;
    gradeQuestion(s, a.id, "right", at("2026-12-20T09:00:00"));
    gradeQuestion(s, b.id, "wrong", at("2026-12-20T09:00:00"));
    gradeQuestion(s, c.id, "partial", at("2026-12-20T09:00:00"));
    s.flags[d.id] = "2026-12-20T09:00:00.000Z";
    expect(practiceRank(b, s)).toBe(0);
    expect(practiceRank(c, s)).toBe(1);
    expect(practiceRank(qs[5], s)).toBe(2);
    expect(practiceRank(a, s)).toBe(3);
    const picked = pickPractice(qs, s, qs.length, () => 0.5);
    expect(picked[0].id).toBe(b.id);
    expect(picked[1].id).toBe(c.id);
    expect(picked.at(-1)!.id).toBe(a.id);
    expect(picked.some((q) => q.id === d.id)).toBe(false);
    expect(pickPractice(qs, s).length).toBe(Math.min(15, qs.length - 1));
  });

  it("每章正确率：答过 5 题以上、正确率低于 60% 标成薄弱", () => {
    const s = createState(at("2026-12-20T08:00:00"));
    const u2 = bank.units.find((u) => u.unit === 2)!;
    const qs = u2.lessons.flatMap((l) => l.questions);
    qs.slice(0, 6).forEach((q, i) => gradeQuestion(s, q.id, i < 2 ? "right" : "wrong", at("2026-12-20T09:00:00")));
    const st = chapterStats(bank, s).find((x) => x.unit.unit === 2)!;
    expect(st.answered).toBe(6);
    expect(st.right).toBe(2);
    expect(st.weak).toBe(true);
    expect(st.total).toBe(qs.length);
    const other = chapterStats(bank, s).find((x) => x.unit.unit === 3)!;
    expect(other.accuracy).toBeNull();
    expect(other.weak).toBe(false);
    expect(unitLabel(u2)).toBe("第 2 章");
  });

  it("按题型分组：题数加起来等于题库，主观题按 form 分", () => {
    const groups = typeGroups(bank);
    expect(groups.reduce((n, g) => n + g.questions.length, 0)).toBe(bank.questions.size);
    expect(groups.map((g) => g.label)).toEqual(expect.arrayContaining(["单选题", "判断改错题", "简答题", "论述题"]));
    expect(typeGroups(getBank("04735")!).some((g) => g.key === "code" && g.questions.every((q) => q.code))).toBe(true);
  });
});

describe("考试卡", () => {
  it("14 天内显示最近考期的备考课程，按开考时间排序", () => {
    const s = createState(at("2026-12-20T08:00:00"));
    expect(upcomingExams(s, at("2026-12-20T08:00:00"))).toBeNull();
    const u = upcomingExams(s, at("2026-12-31T20:00:00"))!;
    expect(u.session.id).toBe("2027-01");
    expect(u.daysLeft).toBe(9);
    expect(u.items.map((i) => i.code)).toEqual(["04751", "04735", "00898"]);
    expect(u.items[2].end.getHours()).toBe(17);
  });

  it("倒计时文字；全部考完后不再显示", () => {
    const s = createState(at("2026-12-20T08:00:00"));
    const [first, , last] = upcomingExams(s, at("2027-01-08T20:00:00"))!.items;
    expect(examStatus(first, at("2027-01-08T20:00:00")).text).toBe("明天 9:00 开考");
    expect(examStatus(first, at("2027-01-09T07:00:00")).text).toBe("今天 9:00 开考");
    expect(examStatus(first, at("2027-01-09T10:00:00")).text).toBe("正在考试");
    expect(examStatus(first, at("2027-01-09T12:00:00")).done).toBe(true);
    expect(examStatus(last, at("2027-01-01T12:00:00")).text).toBe("还有 9 天");
    expect(upcomingExams(s, at("2027-01-10T16:00:00"))).not.toBeNull();
    expect(upcomingExams(s, at("2027-01-10T17:30:00"))).toBeNull();
  });

  it("没标备考的课不显示", () => {
    const s = createState(at("2026-12-20T08:00:00"));
    s.courses["00898"] = { status: "passed" };
    expect(upcomingExams(s, at("2027-01-05T08:00:00"))!.items.map((i) => i.code)).toEqual(["04751", "04735"]);
  });
});

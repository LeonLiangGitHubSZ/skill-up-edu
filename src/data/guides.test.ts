import { describe, expect, it } from "vitest";
import { getBank } from "./banks";
import { courseGuide, figureUrl, lessonFigures, sessionGuide, unitFigures } from "./guides";

const CODES = ["04751", "04735", "00898"];

describe("考前复习资料", () => {
  it.each(CODES)("%s：章节、图解、小故事、时间轴都对得上题库", (code) => {
    const g = courseGuide(code)!;
    const bank = getBank(code)!;
    const units = new Set(bank.units.map((u) => u.unit));
    const lessons = new Set(bank.lessons.map((l) => l.id));
    expect(g).toBeTruthy();
    for (const ch of g.chapters) expect(units.has(ch.unit)).toBe(true);
    for (const f of g.figures ?? []) {
      expect(figureUrl(f.id), `${f.id} 没有 SVG 文件`).toBeTruthy();
      expect(units.has(f.unit)).toBe(true);
      for (const l of f.lessons) expect(lessons.has(l), `${f.id} 挂的课 ${l} 不存在`).toBe(true);
    }
    for (const s of g.stories ?? []) expect(units.has(s.unit)).toBe(true);
    for (const t of g.timeline ?? []) if (t.unit !== null) expect(units.has(t.unit)).toBe(true);
  });

  it("按章、按课取图解", () => {
    for (const code of CODES) {
      for (const f of courseGuide(code)?.figures ?? []) {
        expect(unitFigures(code, f.unit).some((x) => x.id === f.id)).toBe(true);
        for (const l of f.lessons) expect(lessonFigures(l).some((x) => x.id === f.id)).toBe(true);
      }
    }
    expect(lessonFigures("13013-u01-l1")).toEqual([]);
  });

  it("考前清单的 id 不重复", () => {
    const ids = sessionGuide("2027-01")!.checklist.map((c) => c.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});

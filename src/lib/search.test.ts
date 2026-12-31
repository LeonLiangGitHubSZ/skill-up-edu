import { describe, expect, it } from "vitest";
import { highlight, search, searchTerms } from "./search";

describe("知识页搜索", () => {
  it("在知识卡、必背和题目里找，多个词都要出现", () => {
    const r = search(["04751"], "防火墙");
    expect(r.noteTotal).toBeGreaterThan(0);
    expect(r.questionTotal).toBeGreaterThan(0);
    expect(search(["04751"], "ipsec").notes.some((n) => n.where === "必背")).toBe(true);
    const both = search(["04751"], "防火墙 包过滤");
    expect(both.questionTotal).toBeLessThan(r.questionTotal);
    expect(both.questionTotal).toBeGreaterThan(0);
  });

  it("英文不分大小写、全角也能搜到", () => {
    expect(search(["00898"], "jdbc").questionTotal).toBe(search(["00898"], "ＪＤＢＣ").questionTotal);
    expect(search(["00898"], "jdbc").questionTotal).toBeGreaterThan(0);
  });

  it("多门课一起搜，结果数截断但总数照算", () => {
    const r = search(["04751", "04735"], "并发", 3);
    expect(r.questions.length).toBeLessThanOrEqual(3);
    expect(new Set(r.questions.map((h) => h.course)).size).toBeGreaterThanOrEqual(1);
    expect(r.questionTotal).toBeGreaterThan(3);
    expect(search(["04751"], "   ").questionTotal).toBe(0);
  });

  it("高亮", () => {
    expect(highlight("SQL 注入和 sql", searchTerms("sql"))).toEqual([
      { s: "SQL", hit: true },
      { s: " 注入和 ", hit: false },
      { s: "sql", hit: true },
    ]);
  });
});

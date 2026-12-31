import { describe, expect, it } from "vitest";
import { getBank } from "../data/banks";
import { courseGuide } from "../data/guides";
import { chapterSegments, detectLang, segment, speakable, splitSentences } from "./listen";

describe("朗读的文字处理", () => {
  it("没有汉字、有英文字母才按英文读", () => {
    expect(detectLang("Practice makes perfect.")).toBe("en");
    expect(detectLang("外模式 external schema")).toBe("zh");
    expect(detectLang("1 + 1 = 2")).toBe("zh");
  });

  it("符号换成读法", () => {
    expect(speakable("学号→姓名 是部分依赖", "zh")).toBe("学号到姓名 是部分依赖");
    expect(speakable("BCNF ⊂ 3NF", "zh")).toBe("BCNF 包含于 3NF");
    expect(speakable("WHERE Sage >= 19", "zh")).toBe("WHERE Sage 大于等于 19");
    expect(speakable("🔊 第 1 章 · 概述", "zh")).toBe("第 1 章，概述");
    expect(speakable("一般 1~3 个", "zh")).toBe("一般 1到3 个");
    expect(speakable("She ____ to school & work.", "en")).toBe("She blank to school and work.");
  });

  it("按句切开，长句再按逗号切", () => {
    expect(splitSentences("第一句。第二句！第三句？", "zh")).toEqual(["第一句。", "第二句！", "第三句？"]);
    expect(splitSentences("It rains. Does it? Yes", "en")).toEqual(["It rains.", "Does it?", "Yes"]);
    const long = Array.from({ length: 30 }, (_, i) => `第${i}个分句写得比较长`).join("，") + "。";
    const parts = splitSentences(long, "zh", 60);
    expect(parts.length).toBeGreaterThan(1);
    expect(parts.every((p) => p.length <= 60)).toBe(true);
    expect(parts.join("")).toBe(long);
  });

  it("一段内容：语言自动判断，空句去掉", () => {
    const s = segment("材料", ["Tom likes tea. He drinks it every day.", ""]);
    expect(s.lang).toBe("en");
    expect(s.texts).toEqual(["Tom likes tea.", "He drinks it every day."]);
    // 标题单独一句，段首的 [1] 段落号不读
    expect(segment("材料", ["Rooftop Gardens\n[1] In many cities, roofs were bare.\n\n[2] Now they grow food."]).texts).toEqual([
      "Rooftop Gardens",
      "In many cities, roofs were bare.",
      "Now they grow food.",
    ]);
  });

  it("一章的播放列表：先必背，再按课读知识卡", () => {
    const unit = getBank("04735")!.units.find((u) => u.unit === 1)!;
    const chapter = courseGuide("04735")!.chapters.find((c) => c.unit === 1);
    const segs = chapterSegments(unit, chapter);
    expect(segs).toHaveLength(unit.lessons.length + 1);
    expect(segs[0].label).toContain("必背");
    expect(segs[0].texts[0]).toContain("数据库系统概述");
    expect(segs[1].texts[0]).toBe(`${unit.lessons[0].title}。`);
    expect(segs.every((s) => s.lang === "zh" && s.texts.length > 1 && s.texts.every((t) => t.length > 0 && t.length <= 140))).toBe(true);
    // 没有考前必背的课只读知识卡
    const other = getBank("02333")!.units[1];
    expect(chapterSegments(other)).toHaveLength(other.lessons.length);
  });
});

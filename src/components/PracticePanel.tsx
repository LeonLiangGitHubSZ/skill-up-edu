// 复习页的专项练习：按题型、按章（显示每章正确率，薄弱章排前面）抽题，错的和没做过的优先
import { useState } from "react";
import { getBank } from "../data/banks";
import { courseByCode } from "../data/program";
import type { Question } from "../data/types";
import { studyingCourses } from "../lib/plan";
import { chapterStats, pickPractice, PRACTICE_SIZE, typeGroups, unitLabel, unitQuestions, WEAK_ACCURACY, WEAK_MIN_ANSWERED } from "../lib/practice";
import { useStore } from "../store";

export function PracticePanel({ onStart }: { onStart: (title: string, questions: Question[]) => void }) {
  const { state } = useStore();
  const studying = studyingCourses(state);
  const [picked, setPicked] = useState<string | null>(null);
  const [showAll, setShowAll] = useState(false);
  const code = picked && studying.includes(picked) ? picked : studying.includes(state.settings.active) ? state.settings.active : studying[0];
  const bank = code ? getBank(code) : undefined;
  if (!code || !bank) return null;
  const stats = chapterStats(bank, state);
  const weak = stats.filter((s) => s.weak).sort((a, b) => (a.accuracy ?? 0) - (b.accuracy ?? 0));
  const rows = showAll ? stats : weak;

  return (
    <div className="card">
      {studying.length > 1 && (
        <div className="by-course">
          {studying.map((c) => (
            <button key={c} className={`pill ${c === code ? "on" : ""}`} onClick={() => setPicked(c)}>{courseByCode(c)?.short}</button>
          ))}
        </div>
      )}
      <div className="muted small">按题型 · 每次 {PRACTICE_SIZE} 题，错的和没做过的优先</div>
      <div className="by-course">
        {typeGroups(bank, state.flags).map((g) => (
          <button key={g.key} className="pill strong" onClick={() => onStart(`${g.label}专项`, pickPractice(g.questions, state))}>
            {g.label} {g.questions.length}
          </button>
        ))}
      </div>
      <div className="card-row">
        <span className="muted small">
          按章{weak.length ? ` · 薄弱章 ${weak.length} 个` : ""}
        </span>
        <button className="link" onClick={() => setShowAll(!showAll)}>{showAll ? "只看薄弱章" : `全部 ${stats.length} 个单元`}</button>
      </div>
      {rows.length === 0 && (
        <div className="muted small">还没有薄弱章：答过 {WEAK_MIN_ANSWERED} 题以上、正确率低于 {Math.round(WEAK_ACCURACY * 100)}% 的章会列在这里。</div>
      )}
      {rows.map((st) => (
        <button
          key={st.unit.unit}
          className="chap-stat"
          onClick={() => onStart(`${unitLabel(st.unit)} 专项`, pickPractice(unitQuestions(st.unit), state))}
        >
          <span className="chap-stat-name">
            <b>{unitLabel(st.unit)}</b> {st.unit.unit === 0 || st.unit.unit >= 90 ? "" : st.unit.title}
          </span>
          {st.weak && <em className="weak">薄弱</em>}
          <span className="chap-stat-bar"><i style={{ width: `${Math.round((st.accuracy ?? 0) * 100)}%` }} className={st.weak ? "bad" : ""} /></span>
          <span className="muted small nowrap">
            {st.accuracy === null ? `未做 · ${st.total} 题` : `${Math.round(st.accuracy * 100)}% · 做过 ${st.answered}/${st.total}`}
          </span>
        </button>
      ))}
    </div>
  );
}

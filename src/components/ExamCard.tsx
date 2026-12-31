// 首页考试卡：考期临近时显示各科开考时间和倒计时、今天的冲刺建议、可以打勾的考前清单
import { useEffect, useState } from "react";
import { sessionGuide } from "../data/guides";
import { courseByCode } from "../data/program";
import { dayKey } from "../lib/date";
import { examStatus, examTimeRange, upcomingExams } from "../lib/exam";
import { useStore } from "../store";

const WEEKDAY = "日一二三四五六";

export function ExamCard() {
  const { state, update } = useStore();
  const [open, setOpen] = useState(false);
  // 每分钟刷新一次：倒计时、“正在考试”“已考完”跟着时间变
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const t = window.setInterval(() => setNow(new Date()), 60_000);
    return () => window.clearInterval(t);
  }, []);
  const up = upcomingExams(state, now);
  if (!up) return null;
  const guide = sessionGuide(up.session.id);
  const today = guide?.days[dayKey(now)];
  const list = guide?.checklist ?? [];
  const checks = state.checks ?? {};
  const key = (id: string) => `${up.session.id}:${id}`;
  const done = list.filter((i) => checks[key(i.id)]).length;
  const finished = up.items.filter((it) => examStatus(it, now).done).length;

  const toggle = (id: string, on: boolean) =>
    update((d) => {
      d.checks ??= {};
      if (on) d.checks[key(id)] = new Date().toISOString();
      else delete d.checks[key(id)];
    });

  return (
    <div className="exam-card">
      <div className="exam-head">
        <b>📅 {up.session.label}考试</b>
        <span className="small">{up.daysLeft > 1 ? `${up.daysLeft} 天后开考` : up.daysLeft === 1 ? "明天开考" : `已考 ${finished}/${up.items.length} 门`}</span>
      </div>
      {up.items.map((it) => {
        const st = examStatus(it, now);
        const d = it.start;
        return (
          <div key={it.code} className={`exam-row ${st.done ? "done" : ""}`}>
            <span className="exam-when">{d.getMonth() + 1}/{d.getDate()} 周{WEEKDAY[d.getDay()]} {examTimeRange(it)}</span>
            <b className="exam-name">{courseByCode(it.code)?.short}</b>
            <span className="exam-st">{st.done ? "✓ 已考完" : st.text}</span>
          </div>
        );
      })}
      {today && (
        <div className="exam-today">
          <b>今天的安排：{today[0]}</b>
          <div>{today[1]}</div>
        </div>
      )}
      {list.length > 0 && (
        <>
          <button className="exam-check-toggle" onClick={() => setOpen(!open)} aria-expanded={open}>
            <span>✅ 考前清单</span>
            <span>{done}/{list.length} {open ? "▴" : "▾"}</span>
          </button>
          {open &&
            list.map((i) => (
              <label key={i.id} className={`check-row ${checks[key(i.id)] ? "on" : ""}`}>
                <input type="checkbox" checked={!!checks[key(i.id)]} onChange={(e) => toggle(i.id, e.target.checked)} />
                <span>{i.text}</span>
              </label>
            ))}
        </>
      )}
      {finished > 0 ? (
        <div className="exam-tip">考完的课，成绩出来后到「路线」标成「已过」并登记分数。</div>
      ) : (
        guide && up.daysLeft <= 1 && <div className="exam-tip">{guide.tip}</div>
      )}
    </div>
  );
}

// 朗读的界面：底部播放栏（ListenBar）和各处的“🔊 听”按钮（ListenButton）
import type { Segment } from "../lib/listen";
import { next, pause, play, prev, RATES, resume, speechSupported, stop, useSpeech } from "../lib/speech";
import { useStore } from "../store";

/** 点一下开始听，正在听的是自己就显示“停止” */
export function ListenButton({ owner, title, segments, label, className = "link" }: { owner: string; title: string; segments: () => Segment[]; label: string; className?: string }) {
  const sp = useSpeech();
  if (!speechSupported()) return null;
  const mine = sp.status !== "idle" && sp.owner === owner;
  return (
    <button className={className} onClick={() => (mine ? stop() : play(title, segments(), owner))}>
      {mine ? "⏹ 停止" : label}
    </button>
  );
}

/** 底部播放栏：在底部导航栏上面，正在听或暂停时出现 */
export function ListenBar() {
  const sp = useSpeech();
  const { state, update } = useStore();
  if (sp.status === "idle") return null;
  const seg = sp.segments[sp.seg];
  const rate = state.settings.speech?.rate ?? 1;
  const cycleRate = () =>
    update((d) => {
      const i = RATES.indexOf(rate);
      d.settings.speech = { ...d.settings.speech, rate: RATES[(i + 1) % RATES.length] };
    });
  return (
    <div className="listen-bar" role="region" aria-label="朗读">
      <div className="lb-text">
        <div className="lb-head">
          <b>{seg?.label ?? sp.title}</b>
          <span className="muted small nowrap">{sp.seg + 1}/{sp.segments.length}</span>
        </div>
        <div className="lb-sent">{sp.status === "paused" ? "已暂停，点 ▶ 继续" : seg?.texts[sp.sent]}</div>
      </div>
      <div className="lb-ctrl">
        <button onClick={prev} aria-label="上一段">⏮</button>
        <button className="lb-main" onClick={sp.status === "playing" ? pause : resume} aria-label={sp.status === "playing" ? "暂停" : "继续"}>
          {sp.status === "playing" ? "⏸" : "▶"}
        </button>
        <button onClick={next} aria-label="下一段">⏭</button>
        <button className="lb-rate" onClick={cycleRate} aria-label="语速">{rate}×</button>
        <button onClick={stop} aria-label="停止">✕</button>
      </div>
    </div>
  );
}

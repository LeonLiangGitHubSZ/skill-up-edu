import type { Question } from "../data/types";

const LETTERS = "ABCDE";

/** 一道题的题干、答案和解析（错题本、知识页搜索结果点开时用） */
export function QuestionDetail({ q }: { q: Question }) {
  return (
    <div className="detail">
      {q.passage && <div className="passage">{q.passage}</div>}
      <div className="qtext small-q">{q.stem}</div>
      {q.code && <pre className="code">{q.code}</pre>}
      {q.type === "single" && (
        <ol className="opts-list">
          {q.options.map((o, i) => (
            <li key={i} className={i === q.answer ? "right-text" : ""}>{LETTERS[i]}. {o}</li>
          ))}
        </ol>
      )}
      {q.type === "multi" && (
        <ol className="opts-list">
          {q.options.map((o, i) => (
            <li key={i} className={q.answer.includes(i) ? "right-text" : ""}>{LETTERS[i]}. {o}</li>
          ))}
        </ol>
      )}
      {q.type === "judge" && <p><b>{q.answer ? "正确" : `错误。改错：${q.fix}`}</b></p>}
      {q.type === "fill" && <p><b>答案：{q.answers.join(" / ")}</b></p>}
      {q.type === "short" && (
        <>
          <ol>{q.points.map((p, i) => <li key={i}>{p}</li>)}</ol>
          {q.answer && <pre className="code">{q.answer}</pre>}
        </>
      )}
      <p className="muted small">{q.explain}</p>
      {q.verify && <p className="small fb-verify">待核对：{q.verify}</p>}
    </div>
  );
}

/** 底部弹出的题目详情 */
export function QuestionSheet({ q, onClose }: { q: Question; onClose: () => void }) {
  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <div className="sheet" onClick={(e) => e.stopPropagation()}>
        <QuestionDetail q={q} />
        <button className="btn" onClick={onClose}>关 闭</button>
      </div>
    </div>
  );
}

// 「知识」页：按章看知识卡（1 月考期的三门另有考前必背、主观题方向、答题技巧），可以搜知识点和题目
import { useMemo, useState, type ReactNode } from "react";
import { Figure } from "../components/Figure";
import { ListenButton } from "../components/Listen";
import { QuestionSheet } from "../components/QuestionDetail";
import { TopBar } from "../components/TopBar";
import { getBank } from "../data/banks";
import { courseGuide, unitFigures, unitStories, type CourseGuide, type GuideChapter } from "../data/guides";
import { lessonNotes } from "../data/notes";
import { courseByCode } from "../data/program";
import type { Question, Unit } from "../data/types";
import { autoPoints } from "../lib/brief";
import { chapterSegments } from "../lib/listen";
import { bankCourses } from "../lib/plan";
import { pickPractice, PRACTICE_SIZE, unitFullTitle, unitLabel, unitQuestions } from "../lib/practice";
import { highlight, search, searchTerms } from "../lib/search";
import { useStore } from "../store";

interface Props {
  onBrief: (unit: Unit, title: string) => void;
  onPractice: (title: string, questions: Question[]) => void;
}

export function Knowledge({ onBrief, onPractice }: Props) {
  const { state } = useStore();
  const code = state.settings.active;
  const bank = getBank(code);
  const guide = courseGuide(code);
  const [query, setQuery] = useState("");
  const [allCourses, setAllCourses] = useState(false);
  const [detail, setDetail] = useState<Question | null>(null);
  const searching = searchTerms(query).length > 0;

  return (
    <div className="screen">
      <TopBar />
      <div className="scroll pad">
        <h1 className="page-title">知识</h1>
        <div className="search-box">
          <input
            type="search"
            enterKeyHint="search"
            placeholder="搜知识点和题目，如：防火墙、JDBC"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          {query && <button className="link" onClick={() => setQuery("")}>清除</button>}
        </div>

        {searching && <SearchResults query={query} code={code} allCourses={allCourses} onToggleAll={() => setAllCourses(!allCourses)} onOpen={setDetail} />}
        {/* 搜索时只隐藏不卸载：清除搜索后，章节的展开状态还在 */}
        <div hidden={searching}>
          {!bank ? (
            <div className="muted small">这门课还没有题库。</div>
          ) : (
            <>
              {guide && <GuideOverview key={code} guide={guide} />}
              <h2 className="section-title">
                按章复习 <span className="muted small">点开看{guide ? "必背和" : ""}知识卡</span>
              </h2>
              <div className="listen-course">
                <ListenButton
                  owner={`course-${code}`}
                  title={courseByCode(code)?.short ?? code}
                  segments={() => bank.units.flatMap((u) => chapterSegments(u, guide?.chapters.find((c) => c.unit === u.unit)))}
                  label="🔊 整门课从头听"
                />
                <span className="muted small">{guide ? "必背和知识卡" : "知识卡"}按章连着读，屏幕要亮着</span>
              </div>
              {bank.units.map((u) => (
                <ChapterBlock
                  key={`${code}-${u.unit}`}
                  unit={u}
                  chapter={guide?.chapters.find((c) => c.unit === u.unit)}
                  keyLabel={guide?.keyLabel ?? "重点"}
                  onBrief={onBrief}
                  onPractice={onPractice}
                />
              ))}
              {guide && guide.notExamined.length > 0 && (
                <div className="card soft small">
                  <b>不考的内容（{guide.scope}）</b>
                  <ul className="pts">{guide.notExamined.map((t) => <li key={t}>{t}</li>)}</ul>
                </div>
              )}
              {guide && <p className="muted small">考前必背按考试大纲和题库、知识卡整理，没有逐页对照教材；和教材不一致时以教材为准。</p>}
            </>
          )}
        </div>
      </div>
      {detail && <QuestionSheet q={detail} onClose={() => setDetail(null)} />}
    </div>
  );
}

function GuideOverview({ guide }: { guide: CourseGuide }) {
  const [open, setOpen] = useState<string | null>("focus");
  const sections: { id: string; title: string; body: ReactNode }[] = [
    { id: "focus", title: "复习重点", body: <ul className="pts">{guide.focus.map((t) => <li key={t}>{t}</li>)}</ul> },
    {
      id: "tips",
      title: "答题技巧",
      body: (
        <ul className="pts">
          {guide.tips.map(([k, v]) => <li key={k}><b>{k}：</b>{v}</li>)}
        </ul>
      ),
    },
    {
      id: "exam",
      title: "考试范围和教材",
      body: (
        <ul className="pts">
          <li><b>范围：</b>{guide.scope}</li>
          {guide.ratios.map(([k, v]) => <li key={k}><b>{k}：</b>{v}</li>)}
          <li><b>教材：</b>{guide.book}（{guide.bookMeta}）</li>
          <li><b>大纲：</b>{guide.syllabus}</li>
        </ul>
      ),
    },
  ];
  if (guide.timeline?.length)
    sections.push({
      id: "timeline",
      title: "📜 发展简史（课外拓展，不考）",
      body: (
        <ol className="timeline">
          {guide.timeline.map((t, i) => (
            <li key={i}>
              <b className="tl-year">{t.year}</b>
              <span>{t.text}</span>
              {t.unit !== null && <em className="tl-unit">第 {t.unit} 章</em>}
            </li>
          ))}
        </ol>
      ),
    });
  if (guide.cross.length)
    sections.push({
      id: "cross",
      title: "和同考期其他课的交叉点",
      body: (
        <ul className="pts">
          {guide.cross.map(([k, v]) => <li key={k}><b>{k}：</b>{v}</li>)}
        </ul>
      ),
    });

  return (
    <div className="card guide-card">
      <div className="guide-title">📌 考前必背</div>
      {sections.map((s) => (
        <div key={s.id} className="fold">
          <button className="fold-head" onClick={() => setOpen(open === s.id ? null : s.id)} aria-expanded={open === s.id}>
            <span>{s.title}</span>
            <span className="muted">{open === s.id ? "▴" : "▾"}</span>
          </button>
          {open === s.id && <div className="fold-body small">{s.body}</div>}
        </div>
      ))}
    </div>
  );
}

function ChapterBlock({ unit, chapter, keyLabel, onBrief, onPractice }: { unit: Unit; chapter?: GuideChapter; keyLabel: string } & Props) {
  const { state } = useStore();
  const [open, setOpen] = useState(false);
  const [cardsOpen, setCardsOpen] = useState(!chapter);
  const title = unitFullTitle(unit);
  const lessons = unit.lessons.map((l) => ({ l, points: lessonNotes(l.id) ?? autoPoints(l) }));
  const nPoints = lessons.reduce((n, x) => n + x.points.length, 0);
  const figures = unitFigures(unit.course, unit.unit);
  const stories = unitStories(unit.course, unit.unit);

  return (
    <div className={`chap ${open ? "open" : ""}`}>
      <button className="chap-head" onClick={() => setOpen(!open)} aria-expanded={open}>
        <span className="chap-title">
          {title}
          {chapter?.heavy && <em className="heavy">重点章</em>}
        </span>
        <span className="muted small nowrap">{figures.length ? `图 ${figures.length} · ` : ""}{chapter ? `必背 ${chapter.points.length} · ` : ""}{nPoints} 条 {open ? "▴" : "▾"}</span>
      </button>
      {open && (
        <div className="chap-body">
          {chapter && (
            <>
              <p className="muted small">{chapter.about}</p>
              <div className="chap-label">必背</div>
              <ul className="pts">{chapter.points.map((p) => <li key={p}>{p}</li>)}</ul>
              <div className="chap-label">主观题会怎么考</div>
              <p className="small">{chapter.subj}</p>
              <div className="chap-label">{keyLabel}</div>
              <p className="small">{chapter.key}</p>
              {figures.length > 0 && <div className="chap-label">图解 <span className="muted">点图可以放大</span></div>}
              {figures.map((f) => <Figure key={f.id} fig={f} />)}
              <button className="link" onClick={() => setCardsOpen(!cardsOpen)}>
                {cardsOpen ? "收起知识卡" : `看这一章全部知识卡（${lessons.length} 课 ${nPoints} 条）`}
              </button>
            </>
          )}
          {cardsOpen &&
            lessons.map(({ l, points }) => (
              <div key={l.id} className="lesson-notes">
                <div className="chap-label">{l.title}</div>
                <ul className="pts">{points.map((p) => <li key={p}>{p}</li>)}</ul>
              </div>
            ))}
          {!chapter && figures.map((f) => <Figure key={f.id} fig={f} />)}
          {stories.map((st) => (
            <div key={st.title} className="story">
              <div className="story-head">📜 {st.title}<em>课外拓展 · 不考</em></div>
              <p>{st.text}</p>
            </div>
          ))}
          <div className="chap-actions">
            <ListenButton owner={`chap-${unit.course}-${unit.unit}`} title={title} segments={() => chapterSegments(unit, chapter)} label="🔊 听本章" className="btn inline ghost" />
            <button className="btn inline ghost" onClick={() => onBrief(unit, title)}>⏩ 速览本章</button>
            <button className="btn inline ghost" onClick={() => onPractice(`${unitLabel(unit)} 专项`, pickPractice(unitQuestions(unit), state))}>
              🎯 练 {PRACTICE_SIZE} 题
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function Marked({ text, terms }: { text: string; terms: string[] }) {
  return <>{highlight(text, terms).map((p, i) => (p.hit ? <mark key={i}>{p.s}</mark> : <span key={i}>{p.s}</span>))}</>;
}

function SearchResults({ query, code, allCourses, onToggleAll, onOpen }: { query: string; code: string; allCourses: boolean; onToggleAll: () => void; onOpen: (q: Question) => void }) {
  const terms = searchTerms(query);
  const r = useMemo(() => search(allCourses ? bankCourses() : [code], query), [allCourses, code, query]);
  const where = (course: string, unit: Unit) => `${allCourses ? `${courseByCode(course)?.short} · ` : ""}${unitLabel(unit)}`;

  return (
    <>
      <div className="card-row search-scope">
        <span className="muted small">
          {allCourses ? "全部课程" : courseByCode(code)?.name}：知识点 {r.noteTotal} 条、题目 {r.questionTotal} 道
        </span>
        <button className="link" onClick={onToggleAll}>{allCourses ? "只搜当前课" : "搜全部课程"}</button>
      </div>
      {r.noteTotal + r.questionTotal === 0 && <div className="muted small">没找到。换个说法试试，或者少写几个字。</div>}

      {r.notes.length > 0 && (
        <>
          <h2 className="section-title">知识点</h2>
          {r.notes.map((n, i) => (
            <div key={i} className="hit">
              <div className="muted small">{where(n.course, n.unit)} · {n.where}</div>
              <div className="hit-text"><Marked text={n.text} terms={terms} /></div>
            </div>
          ))}
          {r.noteTotal > r.notes.length && <div className="muted small">只显示前 {r.notes.length} 条，多写几个关键词可以缩小范围。</div>}
        </>
      )}

      {r.questions.length > 0 && (
        <>
          <h2 className="section-title">题目 <span className="muted small">点开看答案和解析</span></h2>
          {r.questions.map((h) => (
            <button key={h.q.id} className="hit as-btn" onClick={() => onOpen(h.q)}>
              <div className="muted small">{where(h.course, h.unit)} · {h.q.type === "short" ? h.q.form : { single: "单选", multi: "多选", judge: "判断改错", fill: "填空" }[h.q.type]}</div>
              <div className="hit-text"><Marked text={h.q.stem} terms={terms} /></div>
            </button>
          ))}
          {r.questionTotal > r.questions.length && <div className="muted small">只显示前 {r.questions.length} 道。</div>}
        </>
      )}
    </>
  );
}

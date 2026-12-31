import { useEffect, useState } from "react";
import { ListenBar } from "./components/Listen";
import { UpdateBanner } from "./components/UpdateBanner";
import { Home } from "./screens/Home";
import { Knowledge } from "./screens/Knowledge";
import { Me } from "./screens/Me";
import { MockExam } from "./screens/MockExam";
import { Quiz, type QuizSpec } from "./screens/Quiz";
import { Review } from "./screens/Review";
import { RoutePlan } from "./screens/RoutePlan";
import { buildBrief } from "./lib/brief";
import { assemblePaper, type Paper } from "./lib/mock";
import { setSpeechPrefs, stop as stopSpeech, useSpeech } from "./lib/speech";
import { dueQuestions } from "./lib/state";
import type { Question, Unit } from "./data/types";
import { useStore } from "./store";

type Tab = "learn" | "know" | "route" | "review" | "me";
const TABS: { id: Tab; icon: string; label: string }[] = [
  { id: "learn", icon: "🏠", label: "学习" },
  { id: "know", icon: "📚", label: "知识" },
  { id: "route", icon: "🗺️", label: "路线" },
  { id: "review", icon: "🔁", label: "复习" },
  { id: "me", icon: "👤", label: "我的" },
];

export default function App() {
  const { state } = useStore();
  const [tab, setTab] = useState<Tab>("learn");
  const [quiz, setQuiz] = useState<QuizSpec | null>(null);
  const [mock, setMock] = useState<Paper | null>(null);
  const due = dueQuestions(state).length;
  const listening = useSpeech().status !== "idle";

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [tab, quiz, mock]);

  useEffect(() => {
    setSpeechPrefs(state.settings.speech ?? { rate: 1 });
  }, [state.settings.speech]);

  // 播放栏只在底部导航的页面上有：进出答题、模拟考时停掉朗读
  useEffect(() => {
    stopSpeech();
  }, [quiz, mock]);

  const openBrief = (unit: Unit, title: string) => {
    const b = buildBrief(unit, state.flags);
    if (b.questions.length) setQuiz({ mode: "brief", title, questions: b.questions, cards: b.cards });
  };
  const openPractice = (title: string, questions: Question[]) => {
    if (questions.length) setQuiz({ mode: "review", title, questions });
  };

  if (mock)
    return (
      <div className="app">
        <MockExam paper={mock} onExit={() => setMock(null)} />
      </div>
    );

  if (quiz)
    return (
      <div className="app">
        <Quiz
          key={quiz.mode === "lesson" ? quiz.lesson.id : quiz.title}
          spec={quiz}
          onExit={(goReview) => {
            setQuiz(null);
            if (goReview) setTab("review");
          }}
        />
      </div>
    );

  return (
    <div className={listening ? "app listening" : "app"}>
      {tab === "learn" && (
        <Home
          onLesson={(course, lesson) => setQuiz({ mode: "lesson", course, lesson })}
          onBrief={openBrief}
          onReview={() => setTab("review")}
        />
      )}
      {tab === "know" && <Knowledge onBrief={openBrief} onPractice={openPractice} />}
      {tab === "route" && <RoutePlan />}
      {tab === "review" && (
        <Review
          onStart={openPractice}
          onMock={(course) => {
            const paper = assemblePaper(course, state.flags);
            if (paper?.items.length) setMock(paper);
          }}
        />
      )}
      {tab === "me" && <Me />}
      <ListenBar />
      <nav className="tabs">
        {TABS.map((t) => (
          <button key={t.id} className={tab === t.id ? "on" : ""} onClick={() => setTab(t.id)}>
            {t.icon}
            {t.id === "review" && due > 0 && <em className="dot">{due > 99 ? "99+" : due}</em>}
            <span>{t.label}</span>
          </button>
        ))}
      </nav>
      <UpdateBanner />
    </div>
  );
}

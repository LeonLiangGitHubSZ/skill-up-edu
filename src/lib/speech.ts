// 朗读播放器：用系统自带的语音合成（Web Speech API），不用服务器、不用下载音频，离线也能读。
// 全局只有一个播放器，界面用 useSpeech() 订阅状态。
// iPhone 的限制：第一次朗读必须由点击触发；锁屏或切到别的 App 会停（这里改成“已暂停”，回来点继续）。
import { useEffect, useState, useSyncExternalStore } from "react";
import type { Segment, SpeechLang } from "./listen";

export interface SpeechPrefs {
  rate: number;
  /** 选定的语音（voiceURI），不填就自动挑 */
  zh?: string;
  en?: string;
}

export interface SpeechState {
  status: "idle" | "playing" | "paused";
  title: string;
  segments: Segment[];
  /** 当前段、当前句 */
  seg: number;
  sent: number;
  /** 是谁开始的（按钮据此显示“停止”） */
  owner?: string;
}

export const RATES = [0.8, 1, 1.25, 1.5];

const synth: SpeechSynthesis | null = typeof window !== "undefined" && "speechSynthesis" in window ? window.speechSynthesis : null;
export const speechSupported = (): boolean => !!synth && typeof SpeechSynthesisUtterance !== "undefined";

const IDLE: SpeechState = { status: "idle", title: "", segments: [], seg: 0, sent: 0 };
let state: SpeechState = IDLE;
let prefs: SpeechPrefs = { rate: 1 };
const listeners = new Set<() => void>();
/** 每次开始、暂停、跳段都换一个；旧朗读的回调发现对不上就不再理会 */
let token = 0;
/** 保留当前朗读对象的引用：有的浏览器会把没人引用的朗读对象回收掉，结束回调就不来了 */
let current: SpeechSynthesisUtterance | null = null;
let errors = 0;
let wake: WakeLockSentinel | null = null;

function set(patch: Partial<SpeechState>) {
  state = { ...state, ...patch };
  listeners.forEach((l) => l());
}

export function setSpeechPrefs(p: SpeechPrefs) {
  prefs = p;
}

/** 某种语言能用的语音：普通话 / 美式英语排前面，本机语音排前面 */
export function voicesFor(lang: SpeechLang): SpeechSynthesisVoice[] {
  if (!synth) return [];
  const main = lang === "zh" ? /^zh[-_](CN|Hans)/i : /^en[-_]US/i;
  const any = lang === "zh" ? /^(zh|cmn)/i : /^en/i;
  const score = (v: SpeechSynthesisVoice) => (main.test(v.lang) ? 2 : 0) + (v.localService ? 1 : 0);
  return synth.getVoices().filter((v) => any.test(v.lang)).sort((a, b) => score(b) - score(a));
}

function pickVoice(lang: SpeechLang): SpeechSynthesisVoice | undefined {
  const list = voicesFor(lang);
  const want = lang === "zh" ? prefs.zh : prefs.en;
  return list.find((v) => v.voiceURI === want) ?? list[0];
}

async function keepScreenOn() {
  try {
    wake = (await navigator.wakeLock?.request("screen")) ?? null;
  } catch {
    wake = null;
  }
}

function releaseScreen() {
  void wake?.release().catch(() => {});
  wake = null;
}

/** 停掉正在读的；返回是否真的停了一句 */
function cancelSpeech(): boolean {
  token++;
  if (!synth || !(synth.speaking || synth.pending)) return false;
  synth.cancel();
  return true;
}

/** iPhone Safari 刚取消就马上读下一句，有时会没声音：取消过的话隔一会儿再读（这时页面已经允许朗读，不需要再点） */
function speakAfter(cancelled: boolean) {
  if (!cancelled) return speakCurrent();
  const my = token;
  window.setTimeout(() => {
    if (my === token && state.status === "playing") speakCurrent();
  }, 150);
}

function speakCurrent() {
  if (!synth) return;
  const seg = state.segments[state.seg];
  const text = seg?.texts[state.sent];
  if (!seg || text === undefined) return finish();
  const my = ++token;
  const u = new SpeechSynthesisUtterance(text);
  const v = pickVoice(seg.lang);
  if (v) u.voice = v;
  u.lang = v?.lang ?? (seg.lang === "zh" ? "zh-CN" : "en-US");
  u.rate = prefs.rate;
  u.onend = () => {
    if (my !== token) return;
    errors = 0;
    advance();
  };
  u.onerror = (e) => {
    if (my !== token || e.error === "interrupted" || e.error === "canceled") return;
    // 没有点击触发（not-allowed）或连续出错：停在这里，等用户点继续
    if (e.error === "not-allowed" || ++errors >= 3) {
      errors = 0;
      token++;
      releaseScreen();
      set({ status: "paused" });
      return;
    }
    advance();
  };
  current = u;
  synth.speak(u);
}

/** 从 (seg, sent) 往后找第一句能读的；没有了返回 null */
function nextPos(seg: number, sent: number): { seg: number; sent: number } | null {
  while (seg < state.segments.length) {
    if (sent < state.segments[seg].texts.length) return { seg, sent };
    seg++;
    sent = 0;
  }
  return null;
}

function advance() {
  const pos = nextPos(state.seg, state.sent + 1);
  if (!pos) return finish();
  set(pos);
  speakCurrent();
}

function finish() {
  cancelSpeech();
  current = null;
  releaseScreen();
  state = IDLE;
  listeners.forEach((l) => l());
}

/** 开始播放一个列表。必须在点击事件里直接调用（iPhone 的要求） */
export function play(title: string, segments: Segment[], owner?: string) {
  if (!speechSupported()) return;
  const cancelled = cancelSpeech();
  state = { status: "playing", title, segments, seg: 0, sent: 0, owner };
  const pos = nextPos(0, 0);
  if (!pos) return finish();
  set(pos);
  void keepScreenOn();
  speakAfter(cancelled);
}

export function pause() {
  if (state.status !== "playing") return;
  cancelSpeech();
  releaseScreen();
  set({ status: "paused" });
}

export function resume() {
  if (state.status !== "paused") return;
  set({ status: "playing" });
  void keepScreenOn();
  speakCurrent();
}

export function stop() {
  if (state.status === "idle") return;
  finish();
}

function jump(seg: number) {
  const pos = nextPos(Math.max(0, seg), 0);
  if (!pos) return finish();
  const playing = state.status === "playing";
  const cancelled = cancelSpeech();
  set(pos);
  if (playing) speakAfter(cancelled);
}

/** 下一段 */
export const next = () => jump(state.seg + 1);
/** 这一段已经读了几句就从头读，刚开始读就回到上一段 */
export const prev = () => jump(state.sent > 0 ? state.seg : state.seg - 1);

if (typeof document !== "undefined") {
  // 切到后台、锁屏时系统会停掉朗读：改成“已暂停”，回来点继续
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) pause();
  });
}

function subscribe(l: () => void) {
  listeners.add(l);
  return () => listeners.delete(l);
}

export function useSpeech(): SpeechState {
  return useSyncExternalStore(subscribe, () => state, () => state);
}

/** 语音列表是异步加载的，加载好后刷新 */
export function useVoices(lang: SpeechLang): SpeechSynthesisVoice[] {
  const [list, setList] = useState(() => voicesFor(lang));
  useEffect(() => {
    if (!synth) return;
    const on = () => setList(voicesFor(lang));
    on();
    synth.addEventListener("voiceschanged", on);
    return () => synth.removeEventListener("voiceschanged", on);
  }, [lang]);
  return list;
}

/** 调试用：当前朗读对象 */
export const currentUtterance = () => current;

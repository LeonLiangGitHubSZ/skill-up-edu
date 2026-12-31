// 「我的」页的朗读设置：语速、中文 / 英文用哪个语音，改了马上生效，可以试听
import type { SpeechLang } from "../lib/listen";
import { segment } from "../lib/listen";
import { RATES, speechSupported, useVoices, type SpeechPrefs } from "../lib/speech";
import { useStore } from "../store";
import { ListenButton } from "./Listen";

const SAMPLE: Record<SpeechLang, string> = {
  zh: "这是中文朗读的试听。外模式可以有多个，模式和内模式各只有一个。",
  en: "This is a sample of English reading. Practice makes perfect.",
};

function VoiceRow({ lang, label }: { lang: SpeechLang; label: string }) {
  const { state, update } = useStore();
  const voices = useVoices(lang);
  const value = state.settings.speech?.[lang] ?? "";
  const set = (uri: string) =>
    update((d) => {
      const sp: SpeechPrefs = { rate: 1, ...d.settings.speech };
      if (uri) sp[lang] = uri;
      else delete sp[lang];
      d.settings.speech = sp;
    });
  return (
    <div className="speech-row">
      <span>{label}</span>
      <select value={value} onChange={(e) => set(e.target.value)} aria-label={label}>
        <option value="">自动{voices[0] ? `（${voices[0].name}）` : ""}</option>
        {voices.map((v) => (
          <option key={v.voiceURI} value={v.voiceURI}>
            {v.name}（{v.lang}{v.localService ? "" : "，要联网"}）
          </option>
        ))}
      </select>
      <ListenButton owner={`sample-${lang}`} title="试听" segments={() => [segment("试听", [SAMPLE[lang]], lang)]} label="试听" />
    </div>
  );
}

export function SpeechSettings() {
  const { state, update } = useStore();
  if (!speechSupported()) return <div className="card small muted">这个浏览器不支持朗读。</div>;
  const rate = state.settings.speech?.rate ?? 1;
  return (
    <div className="card list">
      <div className="speech-row">
        <span>
          朗读语速
          <small>「知识」页的听本章、速览卡和英语材料都用它</small>
        </span>
        <div className="seg">
          {RATES.map((r) => (
            <button key={r} className={r === rate ? "on" : ""} onClick={() => update((d) => { d.settings.speech = { ...d.settings.speech, rate: r }; })}>
              {r}×
            </button>
          ))}
        </div>
      </div>
      <VoiceRow lang="zh" label="中文语音" />
      <VoiceRow lang="en" label="英文语音" />
      <div className="muted small">
        用手机自带的语音，离线也能读。听的时候屏幕要亮着：锁屏或切到别的 App 会暂停，回来点 ▶ 继续。
        iPhone 可以在「设置 → 辅助功能 → 朗读内容 → 声音」里下载更自然的语音，下载后如果出现在上面的列表里，就可以选。
      </div>
    </div>
  );
}

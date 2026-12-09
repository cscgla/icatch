// Talk (AAC, prompt 10): speak with the eyes.
// - Phrase boards with symbols, in English, 中文, Bahasa Melayu and தமிழ். The non-English
//   text is machine-drafted, for review (docs/I18N.md).
// - The phrases used most come first: learned from use, kept on this device.
// - Spoken by the device's own speech voices (speechSynthesis), nothing leaves it.
// - Yes / No mode: two half-screen tiles, for days when the tracking is poor.
// - History: the last 50 things said, to repeat one with a single look.
// - Partner-assisted scanning (fallback, see openTalk's "Ask me" page): the partner asks
//   the questions out loud and the user answers on the Yes / No tiles.
const USE = "gazectl.talk.use", HIST = "gazectl.talk.history";

// [symbol, en, zh, ms, ta]
export const BOARDS = {
  Needs: [
    ["💧", "I am thirsty", "我口渴", "Saya dahaga", "எனக்குத் தாகமாக இருக்கிறது"],
    ["🍚", "I am hungry", "我饿了", "Saya lapar", "எனக்குப் பசிக்கிறது"],
    ["🚻", "I need the toilet", "我要上厕所", "Saya perlu ke tandas", "நான் கழிவறைக்குப் போக வேண்டும்"],
    ["🛏️", "Please move me", "请帮我挪动一下", "Tolong alihkan saya", "என்னை நகர்த்துங்கள்"],
    ["💊", "I am in pain", "我很痛", "Saya sakit", "எனக்கு வலிக்கிறது"],
    ["🥶", "I am cold", "我冷", "Saya sejuk", "எனக்குக் குளிராக இருக்கிறது"],
    ["🥵", "I am hot", "我热", "Saya panas", "எனக்குச் சூடாக இருக்கிறது"],
    ["😴", "I want to rest", "我想休息", "Saya mahu berehat", "நான் ஓய்வெடுக்க வேண்டும்"],
  ],
  Feelings: [
    ["🙂", "I am fine", "我很好", "Saya baik", "நான் நலமாக இருக்கிறேன்"],
    ["🙏", "Thank you", "谢谢", "Terima kasih", "நன்றி"],
    ["❤️", "I love you", "我爱你", "Saya sayang awak", "நான் உன்னை நேசிக்கிறேன்"],
    ["😟", "I am worried", "我很担心", "Saya risau", "நான் கவலையாக இருக்கிறேன்"],
    ["😢", "I am sad", "我很难过", "Saya sedih", "நான் வருத்தமாக இருக்கிறேன்"],
    ["😠", "I am frustrated", "我很烦", "Saya kecewa", "எனக்கு எரிச்சலாக இருக்கிறது"],
  ],
  Talk: [
    ["👋", "Hello", "你好", "Helo", "வணக்கம்"],
    ["⏳", "Please wait", "请等一下", "Tolong tunggu", "தயவுசெய்து காத்திருங்கள்"],
    ["🔁", "Please say that again", "请再说一遍", "Tolong ulang", "மீண்டும் சொல்லுங்கள்"],
    ["❓", "What time is it?", "现在几点？", "Pukul berapa sekarang?", "இப்போது மணி என்ன?"],
    ["📺", "Turn on the TV", "请开电视", "Tolong buka TV", "டிவியை இயக்குங்கள்"],
    ["📞", "Call my family", "给我家人打电话", "Telefon keluarga saya", "என் குடும்பத்தை அழையுங்கள்"],
  ],
};
const LANG_COL = { en: 1, zh: 2, ms: 3, ta: 4 };
const VOICE_LANG = { en: "en-SG", zh: "zh-CN", ms: "ms-MY", ta: "ta-IN" };

const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k) || "null") ?? d; } catch { return d; } };
const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* full or blocked */ } };

/** Phrase text in a language (English if that column is empty). */
export const phrase = (row, lang) => row[LANG_COL[lang] ?? 1] || row[1];

/** The 6 phrases used most, for the Quick page (learned from use). */
export function quick(n = 6) {
  const use = read(USE, {}), all = Object.values(BOARDS).flat();
  return all.filter((r) => use[r[1]]).sort((a, b) => use[b[1]] - use[a[1]]).slice(0, n);
}
export const history = () => read(HIST, []);

/** Says it out loud in the interface language and remembers it. Returns the text said. */
export function say(row, lang) {
  const text = typeof row === "string" ? row : phrase(row, lang);
  if (typeof row !== "string") { const use = read(USE, {}); use[row[1]] = (use[row[1]] || 0) + 1; write(USE, use); }
  write(HIST, [{ t: Date.now(), text }, ...read(HIST, [])].slice(0, 50));
  if (typeof speechSynthesis !== "undefined") {
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text); u.lang = VOICE_LANG[lang] || "en-SG";
    const v = speechSynthesis.getVoices().find((x) => x.lang?.toLowerCase().startsWith(u.lang.slice(0, 2)));
    if (v) u.voice = v;
    speechSynthesis.speak(u);
  }
  return text;
}

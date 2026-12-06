// Narration and music for the demo, from the ElevenLabs API.
//   ELEVEN_ENV=E:/1Hackathon2026/keys/elevenlabs.env node scripts/voice.mjs [voice|music|all]
// The key file lives outside the repository and is never printed.
// Voice: "Eric - Smooth, Trustworthy" (premade), model eleven_v3, one clip per scene,
// so every line starts with its scene. Music: Eleven Music, instrumental.
// Writes public/audio/*.mp3 and src/data/voice.json (each clip's start and measured length).
import { readFileSync, writeFileSync, mkdirSync, existsSync, copyFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { SCENES, starts, TOTAL } from "../src/timeline.ts";
import { execFileSync, spawnSync } from "node:child_process";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const OUT = join(ROOT, "public", "audio"); // levelled files the video plays
const RAW = join(ROOT, "out", "audio-raw"); // what the API returned (not committed)
const BIN = join(ROOT, "node_modules", "@remotion", "compositor-win32-x64-msvc");
const FFPROBE = join(BIN, "ffprobe.exe"), FFMPEG = join(BIN, "ffmpeg.exe");
mkdirSync(OUT, { recursive: true });
mkdirSync(RAW, { recursive: true });

// Integrated loudness (LUFS) and true peak (dBTP), EBU R128.
function loudness(file) {
  const err = spawnSync(FFMPEG, ["-hide_banner", "-i", file, "-af", "loudnorm=print_format=json", "-f", "null", "-"], { encoding: "utf8" }).stderr;
  const j = JSON.parse(/{[^{}]*"input_i"[^{}]*}/.exec(err)[0]);
  return { i: Number(j.input_i), tp: Number(j.input_tp) };
}
// Where speech starts and ends (ignores the model's leading and trailing silence).
function speech(file, dur) {
  const err = spawnSync(FFMPEG, ["-hide_banner", "-i", file, "-af", "silencedetect=noise=-45dB:d=0.15", "-f", "null", "-"], { encoding: "utf8" }).stderr;
  const starts = [...err.matchAll(/silence_start: ([\d.]+)/g)].map((m) => Number(m[1]));
  const ends = [...err.matchAll(/silence_end: ([\d.]+)/g)].map((m) => Number(m[1]));
  const lead = starts[0] !== undefined && starts[0] < 0.02 ? ends[0] : 0;
  const lastStart = starts.at(-1), trailing = lastStart !== undefined && (ends.length < starts.length || dur - ends.at(-1) < 0.05);
  return { start: Number(lead.toFixed(3)), end: Number((trailing ? lastStart : dur).toFixed(3)) };
}
// One gain for the whole clip (no compression, no limiter): up to the target loudness,
// but never closer than 1 dB to full scale.
function level(src, dst, targetLufs) {
  const { i, tp } = loudness(src);
  const gain = Math.min(targetLufs - i, -1 - tp);
  execFileSync(FFMPEG, ["-v", "error", "-y", "-i", src, "-af", `volume=${gain.toFixed(2)}dB`, "-ar", "44100", "-b:a", "160k", dst]);
}

const env = Object.fromEntries(readFileSync(process.env.ELEVEN_ENV ?? "E:/1Hackathon2026/keys/elevenlabs.env", "utf8")
  .split(/\r?\n/).filter((l) => l.includes("=")).map((l) => [l.slice(0, l.indexOf("=")), l.slice(l.indexOf("=") + 1).trim()]));
const KEY = env.ELEVEN_MUSIC_KEY; // the paid key: commercial use, no attribution needed
const VOICE = "cjVigY5qzO86Huf0OWal"; // Eric - Smooth, Trustworthy
const VOICE_LUFS = -17, MUSIC_LUFS = -17; // the video plays music at 0.14 under speech, 0.32 between lines
const LEAD = 0.35; // seconds after a scene starts before its line begins
const API = "https://api.elevenlabs.io";

// one line per scene, from the shared running order (src/timeline.ts)
const LINES = SCENES.filter((s) => s.say).map((s) => ({ id: s.id, start: starts[s.id], len: s.len, text: s.say, lead: s.lead ?? LEAD }));
// raw clips are cached by their text, so a line that did not change is never generated twice
const rawFor = (text) => join(RAW, createHash("sha1").update(VOICE + "|" + text).digest("hex").slice(0, 12) + ".mp3");
// clips made before the cache was keyed by text: reuse them where the words are the same
try {
  const old = JSON.parse(readFileSync(join(ROOT, "src", "data", "voice.json"), "utf8")).clips;
  for (const c of old) {
    const was = join(RAW, c.file.replace(/^audio\//, ""));
    if (existsSync(was) && !existsSync(rawFor(c.text))) copyFileSync(was, rawFor(c.text));
  }
} catch {}

const MUSIC_PROMPT = "Instrumental underscore for a calm, curious product demo about a hand-drawn map of a dungeon beneath a cosy tavern. " +
  "Warm fingerpicked acoustic guitar and lute-like arpeggios, soft upright bass, light brushed hand percussion, gentle felt piano, a low string pad. " +
  "Unhurried and steady, about 90 BPM, in a major key with a hint of mystery. Keep the midrange sparse so a spoken voice sits clearly on top. " +
  "No vocals, no big drops, even energy throughout, a soft lift near the end and a clean, resolved ending.";

const seconds = (file) => Number(execFileSync(FFPROBE, ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", file]).toString().trim());

async function post(path, body) {
  const r = await fetch(API + path, { method: "POST", headers: { "xi-api-key": KEY, "Content-Type": "application/json" }, body: JSON.stringify(body) });
  if (!r.ok) throw new Error(`${path}: HTTP ${r.status} ${(await r.text()).slice(0, 400)}`);
  return Buffer.from(await r.arrayBuffer());
}

const what = process.argv[2] ?? "all";
if (what === "voice" || what === "all") {
  const clips = [];
  for (const { id, start, len, text, lead } of LINES) {
    const file = `vo-${id}.mp3`;
    const raw = rawFor(text), path = join(OUT, file);
    if (!existsSync(raw) || process.env.FORCE) {
      const audio = await post(`/v1/text-to-speech/${VOICE}?output_format=mp3_44100_128`, {
        text, model_id: "eleven_v3", seed: 7,
        voice_settings: { stability: 0.5, similarity_boost: 0.75, style: 0, use_speaker_boost: true, speed: 1 },
      });
      writeFileSync(raw, audio);
      console.log("generated", file);
    }
    level(raw, path, VOICE_LUFS);
    const dur = seconds(path), sp = speech(path, dur);
    const at = Number((start + lead).toFixed(3)); // the clip starts a beat after its scene
    const fits = at + sp.end + 0.3 <= start + len;
    clips.push({ file: `audio/${file}`, at, sceneStart: start, sceneLength: len, duration: Number(dur.toFixed(3)), speech: sp, text });
    console.log(`${file.padEnd(18)} scene ${start}s+${len}s  speech ${(at + sp.start).toFixed(2)}–${(at + sp.end).toFixed(2)}s  ${fits ? "fits" : "TOO LONG"}`);
    if (!fits) process.exitCode = 1;
  }
  writeFileSync(join(ROOT, "src", "data", "voice.json"), JSON.stringify({ voice: "Eric - Smooth, Trustworthy (ElevenLabs premade)", model: "eleven_v3", voiceLufs: VOICE_LUFS, clips }, null, 2) + "\n");
}
if (what === "music" || what === "all") {
  const raw = join(RAW, `music-${Math.ceil(TOTAL + 4)}s.mp3`), path = join(OUT, "music.mp3");
  if (!existsSync(raw) || process.env.FORCE) {
    const audio = await post(`/v1/music?output_format=mp3_44100_128`, { prompt: MUSIC_PROMPT, music_length_ms: Math.ceil(TOTAL + 4) * 1000, model_id: "music_v2_5", force_instrumental: true });
    writeFileSync(raw, audio);
  }
  level(raw, path, MUSIC_LUFS);
  // Eleven Music may return less than it was asked for; the Soundtrack then
  // crossfades a repeat of the piece's middle into its end (src/parts/Soundtrack.tsx)
  writeFileSync(join(ROOT, "src", "data", "music.json"), JSON.stringify({ duration: Number(seconds(path).toFixed(3)) }) + "\n");
  console.log(`music.mp3  ${seconds(path).toFixed(2)}s, levelled to ${MUSIC_LUFS} LUFS (the video lowers it further under speech)`);
}

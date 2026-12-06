import { Audio, interpolate, Sequence, staticFile, useVideoConfig } from "remotion";
import voice from "../data/voice.json";
import musicInfo from "../data/music.json";

// Narration (ElevenLabs, Eric, eleven_v3) and music (Eleven Music), both levelled to
// about -17.5 LUFS by scripts/voice.mjs. The music sits 10 dB down between lines and
// 17 dB down under speech, with short ramps so the change is never heard as a jump.
// The rendered MP4 measures -19.1 LUFS; the published file raises its audio by 2.5 dB
// (video stream copied) to -16.6 LUFS, true peak -1.6 dBTP:
//   ffmpeg -i out/undercroft-demo.mp4 -map 0 -c:v copy -af volume=2.5dB -c:a aac -b:a 192k -movflags +faststart <out>
const BETWEEN = 0.32, UNDER = 0.14, RAMP = 0.45; // seconds for the duck to move

export const Soundtrack: React.FC = () => {
  const { fps, durationInFrames } = useVideoConfig();
  const spoken = voice.clips.map((c) => [c.at + c.speech.start, c.at + c.speech.end] as const);
  const music = (frame: number) => {
    const t = frame / fps;
    // how far into a spoken stretch we are: 1 inside, ramping at the edges
    const duck = Math.max(0, ...spoken.map(([a, b]) => interpolate(t, [a - RAMP, a, b, b + RAMP], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })));
    const level = BETWEEN + (UNDER - BETWEEN) * duck;
    const fade = interpolate(frame, [0, fps, durationInFrames - 3 * fps, durationInFrames - 1], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
    return level * fade;
  };
  const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
  const long = durationInFrames / fps > musicInfo.duration - 1;
  const XF = 4 * fps; // crossfade length
  const cut = Math.round((musicInfo.duration - 24) * fps); // leave the first copy here...
  const back = Math.round((musicInfo.duration / 2.2) * fps); // ...and come back in here
  return (
    <>
      {/* Eleven Music came back shorter than the film: near its end, crossfade (4 s)
          into a second copy that starts from the piece's even middle section */}
      {long ? (
        <>
          <Sequence durationInFrames={cut + XF} layout="none">
            <Audio src={staticFile("audio/music.mp3")} volume={(f) => music(f) * interpolate(f, [cut, cut + XF], [1, 0], clamp)} />
          </Sequence>
          <Sequence from={cut} layout="none">
            <Audio src={staticFile("audio/music.mp3")} startFrom={back} volume={(f) => music(f + cut) * interpolate(f, [0, XF], [0, 1], clamp)} />
          </Sequence>
        </>
      ) : (
        <Audio src={staticFile("audio/music.mp3")} volume={music} />
      )}
      {voice.clips.map((c) => (
        <Sequence key={c.file} name={c.text.slice(0, 32)} from={Math.round(c.at * fps)} durationInFrames={Math.ceil(c.duration * fps) + 1} layout="none">
          <Audio src={staticFile(c.file)} />
        </Sequence>
      ))}
    </>
  );
};

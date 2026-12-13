// The demo video: filmed on gno.land mainnet on 13 December 2026, every play scene a real
// transaction (docs/measurements/filmed-mainnet.json). The page plays it in a dialog.
export const DEMO = {
  id: "NvMCv3pOfw4",
  watch: "https://youtu.be/NvMCv3pOfw4",
  length: "3:14",
} as const;

/**
 * The player for the dialog: YouTube's privacy-enhanced domain (no cookies until it plays),
 * starting at once because someone just pressed Watch, inline on phones, and no suggestions
 * from other channels when it ends.
 */
export function embedURL(id: string): string {
  return `https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}?autoplay=1&playsinline=1&rel=0`;
}

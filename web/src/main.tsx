import { render } from "preact";
import { App } from "./app.tsx";
import "./styles.css";

// dev builds can sign through scripts/dev-signer.mjs (no extension needed);
// the branch is removed from production builds
if (import.meta.env.DEV && import.meta.env.VITE_DEV_SIGNER && !window.adena) {
  const { installFakeAdena } = await import("./dev/fake-adena.ts");
  installFakeAdena();
}

// #app holds a snapshot of this same first render (src/first-paint.html), so the
// intro shows before this script runs. Clear it and render in one task: the
// browser never paints the empty box in between.
const root = document.getElementById("app")!;
root.textContent = "";
render(<App />, root);

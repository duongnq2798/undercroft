import { render } from "preact";
import { App } from "./app.tsx";
import "./styles.css";

// dev builds can sign through scripts/dev-signer.mjs (no extension needed);
// the branch is removed from production builds
if (import.meta.env.DEV && import.meta.env.VITE_DEV_SIGNER && !window.adena) {
  const { installFakeAdena } = await import("./dev/fake-adena.ts");
  installFakeAdena();
}

render(<App />, document.getElementById("app")!);

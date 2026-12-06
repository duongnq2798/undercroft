// Development only (never in a production build): a window.adena that
// forwards to scripts/dev-signer.mjs. Mirrors the parts of Adena we use.
const SIGNER = "http://127.0.0.1:8765";

export function installFakeAdena() {
  const post = (path: string, body?: unknown) =>
    fetch(SIGNER + path, { method: body ? "POST" : "GET", headers: { "content-type": "application/json" }, body: body ? JSON.stringify(body) : undefined }).then((r) => r.json());
  window.adena = {
    AddEstablish: async () => ({ status: "success" }),
    GetAccount: () => post("/account"),
    SwitchNetwork: async () => ({ status: "success" }),
    AddNetwork: async () => ({ status: "success" }),
    DoContract: async (tx) => {
      const msg = tx.messages[0] as any, m = msg.value;
      if (msg.type === "/vm.m_addpkg") return post("/addpkg", { path: m.package.path, files: m.package.files, gasWanted: tx.gasWanted, gasFee: tx.gasFee });
      return post("/call", { pkg_path: m.pkg_path, func: m.func, args: m.args, gasWanted: tx.gasWanted, gasFee: tx.gasFee });
    },
  };
  console.info("[undercroft] using the dev signer instead of Adena");
}

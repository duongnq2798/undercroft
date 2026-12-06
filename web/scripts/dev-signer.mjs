// Development only: a stand-in for the Adena extension so the whole play
// loop can be exercised in a browser against a local gnodev. It signs with a
// key from a local gnokey keybase by running `gnokey maketx call`.
//
//   KEYHOME=... KEYPW=... DEV_KEY=mason node scripts/dev-signer.mjs
//
// Listens on 127.0.0.1 only. Never point it at a key that holds real value.
import { createServer } from "node:http";
import { spawn } from "node:child_process";
import { readFileSync } from "node:fs";

const { KEYHOME, KEYPW, DEV_KEY = "mason", REMOTE = "tcp://127.0.0.1:26657", CHAIN = "dev" } = process.env;
if (!KEYHOME || !KEYPW) throw new Error("set KEYHOME and KEYPW");
const PORT = 8765;
const ALLOWED = new Set(["Enter", "Go", "Walk", "Do", "Use", "Return", "SetHandle", "Carve"]);

function gnokey(args, input) {
  return new Promise((resolve) => {
    const p = spawn("gnokey", args, { stdio: ["pipe", "pipe", "pipe"] });
    let out = "";
    p.stdout.on("data", (d) => (out += d));
    p.stderr.on("data", (d) => (out += d));
    p.on("close", (code) => resolve({ code, out }));
    p.stdin.end(input);
  });
}

async function address() {
  const { out } = await gnokey(["list", "-home", KEYHOME], "");
  const m = new RegExp(`\\b${DEV_KEY} \\(local\\) - addr: (g1[0-9a-z]+)`).exec(out);
  return m?.[1];
}

createServer(async (req, res) => {
  res.setHeader("access-control-allow-origin", "http://localhost:5173");
  res.setHeader("access-control-allow-headers", "content-type");
  if (req.method === "OPTIONS") return res.end();
  const send = (o) => { res.setHeader("content-type", "application/json"); res.end(JSON.stringify(o)); };
  if (req.url === "/account") return send({ status: "success", data: { address: await address(), chainId: CHAIN } });
  if (req.url !== "/call" || req.method !== "POST") { res.statusCode = 404; return res.end(); }
  let body = "";
  for await (const c of req) body += c;
  const { pkg_path, func, args = [], gasWanted = 30000000, gasFee = 30000 } = JSON.parse(body);
  if (!ALLOWED.has(func) || !/^gno\.land\/r\/[a-z0-9/_]+$/.test(pkg_path)) return send({ status: "failure", type: "REJECTED", message: "not allowed" });
  const argv = ["maketx", "call", "-pkgpath", pkg_path, "-func", func];
  for (const a of args) argv.push("-args", String(a));
  argv.push("-gas-fee", `${gasFee}ugnot`, "-gas-wanted", String(gasWanted), "-broadcast", "-chainid", CHAIN, "-remote", REMOTE,
    "-home", KEYHOME, "-insecure-password-stdin", DEV_KEY);
  const { code, out } = await gnokey(argv, readFileSync(KEYPW, "utf8").trim() + "\n");
  const grab = (re) => re.exec(out)?.[1];
  if (code !== 0 || /--= Error =--/.test(out)) return send({ status: "failure", type: "TRANSACTION_FAILED", message: out.slice(0, 3000) });
  const data = out.split("\n").filter((l) => l.startsWith("(")).join("\n");
  send({
    status: "success",
    data: {
      hash: grab(/TX HASH:\s+(\S+)/),
      height: grab(/HEIGHT:\s+(\d+)/),
      deliverTx: { ResponseBase: { Data: Buffer.from(data).toString("base64") }, GasUsed: grab(/GAS USED:\s+(\d+)/), GasWanted: grab(/GAS WANTED:\s+(\d+)/) },
    },
  });
}).listen(PORT, "127.0.0.1", () => console.log(`dev signer for ${DEV_KEY} on http://127.0.0.1:${PORT}`));

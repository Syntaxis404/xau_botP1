/**
 * /api/mt5 — MT5 connection diagnostics endpoints.
 *
 * GET  /api/mt5/status  — return cached mt5_status.json (fast)
 * POST /api/mt5/check   — run mt5_diagnostics.py, cache result, return it
 */

import { Router, type IRouter } from "express";
import fs from "fs";
import path from "path";
import { execFile } from "child_process";
import { promisify } from "util";

const router: IRouter = Router();
const execFileAsync    = promisify(execFile);

const BOT_DIR     = path.resolve(process.cwd(), "../../python-app");
const STATUS_FILE = path.join(BOT_DIR, "trades/mt5_status.json");

// ── Helpers ───────────────────────────────────────────────────────────────────

function readJson(file: string): Record<string, unknown> {
  try { return JSON.parse(fs.readFileSync(file, "utf-8")) as Record<string, unknown>; }
  catch { return {}; }
}

/** Synthesise a safe default when no status file exists yet. */
function defaultStatus(): Record<string, unknown> {
  return {
    available:        false,
    initialized:      false,
    connected:        false,
    account_detected: false,
    symbol_detected:  false,
    mode:             "unknown",
    reason:           "Not yet checked — click 'Run Diagnostics' to test MT5 connectivity.",
    detail:           "",
    limitation:       "",
    account:          null,
    symbol_info:      null,
    response_ms:      null,
    checked_at:       null,
    platform:         null,
    steps:            [],
  };
}

// ── GET /api/mt5/status ───────────────────────────────────────────────────────
// Returns the cached result from the last diagnostics run (instant).

router.get("/mt5/status", (_req, res) => {
  if (!fs.existsSync(STATUS_FILE)) {
    res.json(defaultStatus());
    return;
  }
  const data = readJson(STATUS_FILE);
  res.json(Object.keys(data).length ? data : defaultStatus());
});

// ── POST /api/mt5/check ───────────────────────────────────────────────────────
// Runs mt5_diagnostics.py (up to 25 s), caches the result, returns it.

router.post("/mt5/check", async (_req, res) => {
  try {
    const { stdout, stderr } = await execFileAsync(
      "python3",
      ["mt5_diagnostics.py"],
      {
        cwd:     BOT_DIR,
        timeout: 25_000,
        env:     { ...process.env },
      }
    );

    // The script writes json to stdout; stderr has step-by-step logs
    let result: Record<string, unknown>;
    try {
      result = JSON.parse(stdout.trim()) as Record<string, unknown>;
    } catch {
      result = {
        ...defaultStatus(),
        available: false,
        reason:    "Diagnostics script returned non-JSON output",
        detail:    stdout.slice(0, 500) + (stderr ? `\n${stderr.slice(0, 200)}` : ""),
        checked_at: new Date().toISOString(),
      };
    }

    // Cache to file (script already writes it, but guard in case of parse error)
    try {
      fs.mkdirSync(path.dirname(STATUS_FILE), { recursive: true });
      fs.writeFileSync(STATUS_FILE, JSON.stringify(result, null, 2));
    } catch { /* non-fatal */ }

    res.json({ success: true, result });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    const timedOut = msg.includes("ETIMEDOUT") || msg.includes("timed out");

    const result: Record<string, unknown> = {
      ...defaultStatus(),
      available:  false,
      reason:     timedOut
        ? "Diagnostics timed out (25 s) — MT5 terminal may be unreachable"
        : "Diagnostics script failed to run",
      detail:     msg,
      limitation: "On Linux/Replit the MetaTrader5 package is unavailable (Windows-only). Paper trading continues normally.",
      checked_at: new Date().toISOString(),
    };

    try {
      fs.mkdirSync(path.dirname(STATUS_FILE), { recursive: true });
      fs.writeFileSync(STATUS_FILE, JSON.stringify(result, null, 2));
    } catch { /* non-fatal */ }

    res.json({ success: false, result });
  }
});

export default router;

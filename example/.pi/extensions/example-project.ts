/**
 * example-project — a minimal project-local pi extension.
 *
 * One file, three primitives:
 *   1. A custom tool the model can call        (`project_stats`).
 *   2. A slash command for the human           (`/test`).
 *   3. A tool_call event hook that gates edits  (blocks writes outside src/ and test/).
 *
 * Placement: `.pi/extensions/example-project.ts` — auto-discovered ONLY
 * after you `/trust` this project. Hot-reload edits with `/reload`; no
 * restart needed.
 */
import { execSync } from "node:child_process";
import { readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { Type } from "typebox";
import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";

function walk(dir: string): { files: number; bytes: number } {
  let files = 0;
  let bytes = 0;
  for (const entry of readdirSync(dir)) {
    if (entry === "node_modules" || entry.startsWith(".")) continue;
    const p = join(dir, entry);
    const s = statSync(p);
    if (s.isDirectory()) {
      const sub = walk(p);
      files += sub.files;
      bytes += sub.bytes;
    } else if (entry.endsWith(".js")) {
      files += 1;
      bytes += s.size;
    }
  }
  return { files, bytes };
}

export default function (pi: ExtensionAPI) {
  // --- Custom tool: a first-class capability, not a shell-out. -----------
  pi.registerTool({
    name: "project_stats",
    label: "Project stats",
    description:
      "Return the count and byte total of JavaScript source files in this project.",
    parameters: Type.Object({}),
    async execute(_id, _params, _signal, _onUpdate, ctx) {
      const cwd = ctx.cwd ?? process.cwd();
      const js = walk(cwd);
      return {
        content: [
          { type: "text", text: `js files: ${js.files}\ntotal bytes: ${js.bytes}` },
        ],
        details: { files: js.files, bytes: js.bytes },
      };
    },
  });

  // --- Slash command: human-facing, runs the tests and shows the tail. ---
  pi.registerCommand("test", {
    description: "Run node --test and show the last few lines.",
    handler: async (args, ctx) => {
      try {
        const out = execSync(`node --test ${args ?? ""}`.trim(), {
          cwd: ctx.cwd,
          stdio: "pipe",
        }).toString();
        ctx.ui.notify(out.split("\n").slice(-4).join("\n"), "info");
      } catch (err) {
        const e = err as { stdout?: Buffer; stderr?: Buffer };
        const tail = (e.stdout?.toString() ?? "") + (e.stderr?.toString() ?? "");
        ctx.ui.notify(tail.split("\n").slice(-6).join("\n"), "error");
      }
    },
  });

  // --- Event hook: the gate. Refuse writes outside src/ and test/. -------
  pi.on("tool_call", async (event, ctx) => {
    if (event.toolName !== "write" && event.toolName !== "edit") return;
    const path = (event.input.path as string | undefined) ?? "";
    const allowed = path.includes("/src/") || path.includes("/test/");
    if (allowed) return;
    if (!ctx.hasUI) {
      return { block: true, reason: `write outside src/ or test/ blocked: ${path}` };
    }
    const ok = await ctx.ui.confirm("Out-of-scope write", `Allow ${event.toolName} on ${path}?`);
    if (!ok) return { block: true, reason: "Blocked by user" };
  });
}

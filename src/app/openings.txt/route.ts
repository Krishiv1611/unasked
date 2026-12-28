import { readFile } from "node:fs/promises";
import { join } from "node:path";

// The counting rules exactly as written, even while the repository is private.
export const dynamic = "force-static";

export async function GET() {
  const rules = await readFile(join(process.cwd(), "study", "REAL-OPENINGS.md"), "utf8");
  return new Response(rules, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}

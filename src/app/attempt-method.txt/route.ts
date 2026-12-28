import { readFile } from "node:fs/promises";
import { join } from "node:path";

// The method exactly as written before anyone took part.
export const dynamic = "force-static";

export async function GET() {
  const method = await readFile(join(process.cwd(), "study", "ATTEMPT-PROTOCOL.md"), "utf8");
  return new Response(method, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}

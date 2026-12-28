import { readFile } from "node:fs/promises";
import { join } from "node:path";

// Publish the same document the team uses, even when the repository is private.
export const dynamic = "force-static";

export async function GET() {
  const method = await readFile(join(process.cwd(), "study", "PROTOCOL.md"), "utf8");
  return new Response(method, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}

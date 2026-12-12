import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const scriptDir = dirname(fileURLToPath(import.meta.url));
const botDir = resolve(process.env.MAKEFUN_BOT_DIR ?? scriptDir);
const outputDir = resolve(process.env.MAKEFUN_OUTPUT_DIR ?? "/output");

const POST_URL_PATTERN = /^https:\/\/x\.com\/[A-Za-z0-9_]+\/status\/\d+$/;

function validatePosts(raw: string): void {
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    throw new Error("POSTS.json is not valid JSON");
  }

  if (typeof data !== "object" || data === null || Array.isArray(data)) {
    throw new Error("POSTS.json must be a JSON object");
  }

  const posts = (data as { posts?: unknown }).posts;
  if (!Array.isArray(posts) || posts.length < 1 || posts.length > 4) {
    throw new Error("POSTS.json field posts must be an array of 1-4 items");
  }

  for (const post of posts) {
    if (typeof post !== "string" || post.trim() === "") {
      throw new Error("POSTS.json posts items must be non-empty strings");
    }
    if (!POST_URL_PATTERN.test(post)) {
      throw new Error(
        `POSTS.json post must match https://x.com/<handle>/status/<digits>: ${post}`,
      );
    }
  }
}

async function main(): Promise<void> {
  const sourcePath = join(botDir, "POSTS.json");
  const raw = await readFile(sourcePath, "utf8");
  validatePosts(raw);

  await mkdir(outputDir, { recursive: true });
  await writeFile(join(outputDir, "POSTS.json"), raw, "utf8");

  console.log("Copied POSTS.json to output directory.");
}

main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : String(error);
  console.error(`Error: ${message}`);
  process.exit(1);
});

// Tonight's Boost hand-in checker (Dec 16 round).
// Reads POSTS.json beside this file, sanity-checks the quote-post
// links, and drops an untouched copy into the output folder.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const LINK_SHAPE = /^https:\/\/x\.com\/([A-Za-z0-9_]{1,15})\/status\/(\d{5,25})$/;
const HOUSE_HANDLE = "makefunai";

function envOr(name: string, fallback: string): string {
  const value = process.env[name]?.trim();
  return value ? value : fallback;
}

function loadLinks(dir: string): { body: string; links: string[] } {
  const body = readFileSync(join(dir, "POSTS.json"), "utf8");
  const doc = JSON.parse(body) as { posts?: unknown };
  if (!Array.isArray(doc.posts)) throw new Error("POSTS.json: posts array missing");
  const links = doc.posts.map((entry, i) => {
    if (typeof entry !== "string" || !entry.trim()) {
      throw new Error(`POSTS.json: posts[${i}] is blank`);
    }
    return entry.trim();
  });
  return { body, links };
}

function vetLinks(links: string[]): string {
  if (links.length < 1 || links.length > 4) {
    throw new Error(`expected 1-4 quote posts, saw ${links.length}`);
  }
  const ids = new Set<string>();
  let owner = "";
  for (const link of links) {
    const hit = LINK_SHAPE.exec(link);
    if (!hit) throw new Error(`unrecognised post link: ${link}`);
    const handle = hit[1].toLowerCase();
    if (handle === HOUSE_HANDLE) throw new Error("house posts cannot be handed in");
    if (!owner) owner = handle;
    if (handle !== owner) throw new Error("posts span more than one account");
    if (ids.has(hit[2])) throw new Error(`duplicate post id ${hit[2]}`);
    ids.add(hit[2]);
  }
  return owner;
}

const here = envOr("MAKEFUN_BOT_DIR", ".");
const { body, links } = loadLinks(here);
const owner = vetLinks(links);
const out = envOr("MAKEFUN_OUTPUT_DIR", "/output");
mkdirSync(out, { recursive: true });
writeFileSync(join(out, "POSTS.json"), body, "utf8");
console.log(`ok: ${links.length} quote posts by @${owner} copied to output`);

#!/usr/bin/env node
// Finds Pixabay photos for a blog post or newsletter section.
//
//   node pixabay-pick.mjs "<what the photo should show>" [--n 8] [--exclude 123,456] [--preview <dir>]
//   node pixabay-pick.mjs --save <photo id> --out <repo>/public/blog
//
// Search mode prints JSON: wide landscape photos not in --exclude. With
// --preview it also saves a small copy of each, to look at before choosing.
//
// Pixabay does not allow permanent hotlinking, so --save downloads the chosen
// photo into public/blog/pixabay-<id>.jpg and prints what the blog needs. The
// file must be committed and live on eltoaster.com before it is used.
//
// --exclude takes the ids already on the blog:
//   select distinct substring(image_url from 'pixabay-([0-9]+)') from blog_posts
//     where image_url like '%/blog/pixabay-%';
//
// The key is read from PIXABAY_API_KEY or ~/.claude/secrets/pixabay.key.
// Search answers are cached for 24 hours, as Pixabay requires.

import { readFileSync, mkdirSync, writeFileSync, statSync } from "node:fs";
import { createHash } from "node:crypto";
import { homedir, tmpdir } from "node:os";
import { join } from "node:path";

function arg(name, fallback) {
  const i = process.argv.indexOf(`--${name}`);
  return i > -1 ? process.argv[i + 1] : fallback;
}

function readKey() {
  let text = process.env.PIXABAY_API_KEY || "";
  if (!text) {
    try {
      text = readFileSync(join(homedir(), ".claude", "secrets", "pixabay.key"), "utf8");
    } catch {
      return "";
    }
  }
  // The file may carry a label line: take only what looks like a key.
  return /\d{6,9}-[a-f0-9]{20,}/.exec(text)?.[0] || "";
}

async function api(params, key) {
  const query = new URLSearchParams(params).toString();
  const dir = join(tmpdir(), "pixabay-cache");
  const file = join(dir, `${createHash("sha1").update(query).digest("hex")}.json`);
  try {
    if (Date.now() - statSync(file).mtimeMs < 864e5) return JSON.parse(readFileSync(file, "utf8"));
  } catch {
    /* not cached */
  }
  const res = await fetch(`https://pixabay.com/api/?key=${key}&${query}`);
  if (!res.ok) throw new Error(`PIXABAY_ERROR ${res.status}: ${(await res.text()).slice(0, 200)}`);
  const data = await res.json();
  mkdirSync(dir, { recursive: true });
  writeFileSync(file, JSON.stringify(data));
  return data;
}

async function download(url, file) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`DOWNLOAD_FAILED ${res.status}`);
  writeFileSync(file, Buffer.from(await res.arrayBuffer()));
}

async function main() {
  const saveId = arg("save", "");
  const query = process.argv[2] && !process.argv[2].startsWith("--") ? process.argv[2] : "";
  if (!query && !saveId) {
    console.error('Usage: node pixabay-pick.mjs "<query>" [--n 8] [--exclude a,b] [--preview <dir>]  |  --save <id> --out <dir>');
    process.exitCode = 2;
    return;
  }
  const key = readKey();
  if (!key) {
    console.error("NO_PIXABAY_KEY: put the API key in ~/.claude/secrets/pixabay.key");
    process.exitCode = 3;
    return;
  }

  if (saveId) {
    const out = arg("out", "");
    if (!/^\d+$/.test(saveId) || !out) throw new Error("--save needs a numeric id and --out <dir>");
    const hit = (await api({ id: saveId }, key)).hits?.[0];
    if (!hit) throw new Error(`NOT_FOUND ${saveId}`);
    mkdirSync(out, { recursive: true });
    const file = join(out, `pixabay-${hit.id}.jpg`);
    await download(hit.largeImageURL, file);
    console.log(JSON.stringify({
      file,
      image_url: `https://eltoaster.com/blog/pixabay-${hit.id}.jpg`,
      image_credit: { es: `Foto: ${hit.user} / Pixabay`, en: `Photo: ${hit.user} / Pixabay` },
      image_credit_url: hit.pageURL,
    }, null, 2));
    return;
  }

  const want = Math.max(1, Math.min(20, Number(arg("n", "8"))));
  const exclude = new Set(String(arg("exclude", "")).split(",").map((s) => s.trim()).filter(Boolean));
  const previewDir = arg("preview", "");
  const data = await api({
    q: query.slice(0, 100), image_type: "photo", orientation: "horizontal",
    safesearch: "true", min_width: "1200", per_page: "30",
  }, key);

  const picks = (data.hits || [])
    .filter((h) => !exclude.has(String(h.id)) && !h.isAiGenerated && !h.isLowQuality)
    .slice(0, want)
    .map((h) => ({
      id: h.id, tags: h.tags, width: h.imageWidth, height: h.imageHeight,
      photographer: h.user, pixabay_url: h.pageURL, _small: h.webformatURL,
    }));

  if (previewDir) {
    mkdirSync(previewDir, { recursive: true });
    for (const p of picks) {
      p.preview_file = join(previewDir, `pixabay-${p.id}.jpg`);
      await download(p._small, p.preview_file);
    }
  }
  for (const p of picks) delete p._small;
  console.error(`${picks.length} usable of ${(data.hits || []).length} Pixabay results for "${query}"`);
  console.log(JSON.stringify(picks, null, 2));
}

main().catch((e) => {
  console.error(e.message);
  process.exitCode = 5;
});

// 네이버 블로그 RSS 를 읽어서 blog-posts.json 을 만들어요. (GitHub 가 자동으로 실행해요. 고칠 필요 없어요)
// RSS 에는 최근 글 50개만 들어 있어서, 그보다 오래된 글은 전에 저장해 둔 것을 그대로 이어 붙여요.
import { readFile, writeFile } from "node:fs/promises";

const BLOG_ID = "et-english";
const FILE = "blog-posts.json";
const KEEP_ALIVE_DAYS = 20; // 저장소에 60일 동안 변화가 없으면 GitHub 가 자동 실행을 꺼서, 가끔 확인 날짜를 남겨요

const ENT = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };
const decode = (s) => s.replace(/&(#x[0-9a-f]+|#\d+|\w+);/gi, (m, e) => {
  if (e[0] !== "#") return ENT[e.toLowerCase()] ?? m;
  return String.fromCodePoint(/^#x/i.test(e) ? parseInt(e.slice(2), 16) : Number(e.slice(1)));
});
const clean = (s) => decode(s).replace(/[\u200b\ufeff]/g, "").replace(/\s+/g, " ").trim();
const field = (item, tag) => {
  const m = item.match(new RegExp("<" + tag + ">([\\s\\S]*?)</" + tag + ">"));
  return m ? m[1].replace(/^\s*<!\[CDATA\[([\s\S]*?)\]\]>\s*$/, "$1") : "";
};

export function parse(xml) {
  return [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)].map(([, item]) => {
    const desc = field(item, "description");
    const thumb = (desc.match(/<img[^>]+src="(https:\/\/[a-z0-9.-]+\.pstatic\.net\/[^"]+)"/i) || [])[1] || "";
    // 한국 시간 기준 날짜
    const date = new Date(new Date(field(item, "pubDate")).getTime() + 9 * 3600e3).toISOString().slice(0, 10);
    return {
      id: (field(item, "guid").match(/\/(\d+)\s*$/) || [])[1],
      title: clean(field(item, "title")),
      category: clean(field(item, "category")),
      date,
      excerpt: clean(desc.replace(/<[^>]+>/g, " ")).replace(/\.{4,}$/, "").slice(0, 150),
      thumb
    };
  }).filter((p) => p.id && p.title);
}

export function merge(fresh, old) {
  const oldest = fresh[fresh.length - 1];
  const ids = new Set(fresh.map((p) => p.id));
  // RSS 범위보다 오래된 글만 남겨요 (범위 안인데 RSS 에 없으면 블로그에서 지운 글이에요)
  const older = old.filter((p) => !ids.has(p.id) && Number(p.id) < Number(oldest.id));
  return [...fresh, ...older];
}

if (process.argv[1] && import.meta.url.endsWith("/" + process.argv[1].split("/").pop())) {
  const res = await fetch("https://rss.blog.naver.com/" + BLOG_ID + ".xml");
  if (!res.ok) throw new Error("RSS " + res.status);
  const fresh = parse(await res.text()).sort((a, b) => Number(b.id) - Number(a.id));
  if (!fresh.length) throw new Error("RSS 에 글이 없어요");
  const old = await readFile(FILE, "utf8").then(JSON.parse).catch(() => ({ checked: "", posts: [] }));
  const posts = merge(fresh, old.posts);
  const today = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
  const stale = !old.checked || Date.parse(today) - Date.parse(old.checked) >= KEEP_ALIVE_DAYS * 86400e3;
  if (stale || JSON.stringify(posts) !== JSON.stringify(old.posts)) {
    await writeFile(FILE, JSON.stringify({ checked: today, posts }, null, 1) + "\n");
    console.log("저장: " + posts.length + "개");
  } else console.log("새 글 없음");
}

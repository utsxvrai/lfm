// Tell Bing / Yandex / Seznam (IndexNow) about every URL in the live sitemap.
// Run after a deploy that adds pages:  npm run indexnow
// The key file is public/0c3632602d6c44d0f522b2bf349e7a22.txt, served at the site root as IndexNow requires.
const SITE = "https://www.learnfrommistakes.in";
const KEY = "0c3632602d6c44d0f522b2bf349e7a22";

const xml = await (await fetch(`${SITE}/sitemap.xml`)).text();
const urls = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
if (urls.length === 0) throw new Error("no URLs found in sitemap");

const res = await fetch("https://api.indexnow.org/indexnow", {
  method: "POST",
  headers: { "Content-Type": "application/json; charset=utf-8" },
  body: JSON.stringify({ host: new URL(SITE).host, key: KEY, keyLocation: `${SITE}/${KEY}.txt`, urlList: urls }),
});
console.log(`IndexNow: submitted ${urls.length} URLs -> HTTP ${res.status}`);
if (!res.ok && res.status !== 202) process.exit(1);

/**
 * Menayangkan versi terbaru yang sudah diunggah ke Cloudflare: `npm run release`
 *
 * Cloudflare kadang butuh 20 detik atau lebih untuk mengirim berkas baru pertama kalinya. Jadi versi
 * baru dipasang dulu untuk 0% pengunjung, semua berkasnya diambil sampai masuk cache, baru ditayangkan.
 * Berkas itu juga disalin ke R2, untuk server yang belum pindah versi (lihat tanstack/asset-backup.ts).
 * ponytail: hanya memanaskan pusat data tempat skrip ini dijalankan (dari Indonesia: Singapura).
 */
import { execSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const [worker = "xarrstreams", site = "https://xarrstreams.neuxie.my.id"] = process.argv.slice(2);
const WARM_MS = 90_000;
const BUCKET = "xarrstreams-opennext-cache";
const PAGES = ["/", "/movies", "/tv", "/anime", "/discover", "/my-list"];

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const wrangler = (command, target = `--name ${worker}`) =>
  execSync(`npx wrangler ${command} ${target} --config tanstack/wrangler.jsonc --profile xarrstreams`, {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "inherit"],
  });

const versions = JSON.parse(wrangler("versions list --json")).sort((a, b) => b.number - a.number);
const live = JSON.parse(wrangler("deployments status --json")).versions.sort((a, b) => b.percentage - a.percentage)[0].version_id;
const next = versions[0];
if (next.id === live) {
  console.log("Tidak ada versi baru. Tunggu build di Cloudflare selesai, lalu coba lagi.");
  process.exit(0);
}
console.log(`Versi baru ${next.id}, dibuat ${new Date(next.metadata.created_on).toLocaleString("id-ID")}`);
wrangler(`versions deploy ${live}@100% ${next.id}@0% -y`);

const headers = { "Cloudflare-Workers-Version-Overrides": `${worker}="${next.id}"` };
const deadline = Date.now() + WARM_MS;

/** Isi berkas, atau null bila belum berhasil sampai batas waktu. Yang macet diputus lalu dicoba lagi. */
async function fetchUntilOk(path) {
  while (Date.now() < deadline) {
    try {
      const res = await fetch(site + path, { headers, signal: AbortSignal.timeout(10_000) });
      const body = Buffer.from(await res.arrayBuffer());
      if (res.ok) return body;
    } catch {
      // Macet atau jaringan putus: coba lagi.
    }
    await sleep(800);
  }
  return null;
}

const entryOf = (html) => html?.toString().match(/\/assets\/index-[\w-]+\.js/)?.[0];
const currentEntry = entryOf(await (await fetch(site + PAGES[0])).text());
// Versi 0% butuh beberapa detik sampai dikenali. Kalau hanya kode server yang berubah, berkasnya memang sama.
let entry;
for (let i = 0; i < 15 && (!entry || entry === currentEntry); i++) {
  if (i) await sleep(1000);
  entry = entryOf(await fetchUntilOk(PAGES[0]));
}

const seen = new Map();
const bodies = new Map();
function warm(path) {
  if (!seen.has(path)) {
    seen.set(
      path,
      fetchUntilOk(path).then(async (body) => {
        if (body === null) return [path];
        if (!PAGES.includes(path)) bodies.set(path.slice(1), body);
        if (/\.woff2$/.test(path)) return [];
        const files = [...body.toString().matchAll(/(?:assets\/|\.\/)([\w.-]+\.(?:js|css|woff2))/g)];
        return (await Promise.all(files.map(([, file]) => warm(`/assets/${file}`)))).flat();
      })
    );
    return seen.get(path);
  }
  return [];
}
const failed = (await Promise.all(PAGES.map(warm))).flat();
console.log(`${seen.size - failed.length} dari ${seen.size} halaman dan berkas siap.`);

const brokenPages = failed.filter((path) => PAGES.includes(path));
if (!entry || brokenPages.length > 0) {
  console.error(`Batal tayang, halaman ini gagal di versi baru: ${brokenPages.join(", ") || PAGES[0]}. Versi lama tetap tayang.`);
  process.exit(1);
}
if (failed.length > 0) console.warn(`Belum siap, mungkin lambat sebentar: ${failed.join(", ")}`);

const dir = mkdtempSync(join(tmpdir(), "xarr-rilis-"));
try {
  const list = [...bodies].map(([key, body], i) => {
    const file = join(dir, String(i));
    writeFileSync(file, body);
    return { key, file };
  });
  writeFileSync(join(dir, "daftar.json"), JSON.stringify(list));
  wrangler(`r2 bulk put ${BUCKET} --filename "${join(dir, "daftar.json")}" --remote`, "");
  console.log(`${list.length} berkas disalin ke R2.`);
} catch {
  console.warn("Gagal menyalin berkas ke R2. Rilis tetap jalan, tapi sebagian halaman bisa galat sesaat.");
} finally {
  rmSync(dir, { recursive: true, force: true });
}

wrangler(`versions deploy ${next.id}@100% -y`);
console.log(`Sudah tayang di ${site}`);

import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(__dirname, "..");
const fontDir = path.join(root, "assets", "fonts");

const FONTS = [
  {
    file: "NotoSansCJKsc-Regular.otf",
    url: "https://github.com/notofonts/noto-cjk/raw/main/Sans/OTF/SimplifiedChinese/NotoSansCJKsc-Regular.otf",
  },
  {
    file: "NotoSansCJKsc-Medium.otf",
    url: "https://github.com/notofonts/noto-cjk/raw/main/Sans/OTF/SimplifiedChinese/NotoSansCJKsc-Medium.otf",
  },
];

const ICONS = [
  {
    file: "full-moon.png",
    url: "https://cdn.jsdelivr.net/gh/twitter/twemoji@14.0.2/assets/72x72/1f315.png",
  },
  {
    file: "new-moon.png",
    url: "https://cdn.jsdelivr.net/gh/twitter/twemoji@14.0.2/assets/72x72/1f311.png",
  },
];

async function download(url, dest) {
  console.log("Downloading", path.basename(dest), "...");
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Failed ${url}: ${res.status}`);
  fs.writeFileSync(dest, Buffer.from(await res.arrayBuffer()));
  console.log("Saved:", dest);
}

async function main() {
  fs.mkdirSync(fontDir, { recursive: true });
  const iconDir = path.join(root, "assets", "icons");
  fs.mkdirSync(iconDir, { recursive: true });
  for (const { file, url } of FONTS) {
    const dest = path.join(fontDir, file);
    if (fs.existsSync(dest)) {
      console.log("Exists:", dest);
      continue;
    }
    await download(url, dest);
  }
  for (const { file, url } of ICONS) {
    const dest = path.join(iconDir, file);
    if (fs.existsSync(dest)) {
      console.log("Exists:", dest);
      continue;
    }
    await download(url, dest);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

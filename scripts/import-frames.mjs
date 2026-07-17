import { constants } from "node:fs";
import { access, copyFile, mkdir, readdir } from "node:fs/promises";
import path from "node:path";

const [, , sourceArg, targetArg, countArg = "240"] = process.argv;
const frameCount = Number(countArg);

if (!sourceArg || !targetArg || !Number.isInteger(frameCount) || frameCount < 1) {
  console.error(
    "Usage: node scripts/import-frames.mjs <source> <target> [frameCount]",
  );
  process.exit(1);
}

const source = path.resolve(sourceArg);
const target = path.resolve(targetArg);
const digits = Math.max(3, String(frameCount).length);
const expectedSources = Array.from({ length: frameCount }, (_, index) =>
  `ezgif-frame-${String(index + 1).padStart(digits, "0")}.jpg`,
);
const sourceFiles = new Set(await readdir(source));
const missing = expectedSources.filter((file) => !sourceFiles.has(file));

if (missing.length > 0) {
  console.error(`Missing source frames: ${missing.join(", ")}`);
  process.exit(1);
}

await mkdir(target, { recursive: true });

for (let index = 0; index < frameCount; index += 1) {
  const number = String(index + 1).padStart(digits, "0");
  const from = path.join(source, `ezgif-frame-${number}.jpg`);
  const to = path.join(target, `frame-${number}.jpg`);

  try {
    await access(to, constants.F_OK);
    console.error(`Refusing to overwrite existing frame: ${to}`);
    process.exit(1);
  } catch (error) {
    if (error?.code !== "ENOENT") throw error;
  }

  await copyFile(from, to, constants.COPYFILE_EXCL);
}

console.log(`Imported ${frameCount} frames into ${target}`);

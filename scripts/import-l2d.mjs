// Copies a Live2D model into public/l2d/model for the /l2d page:
//
//   bun run l2d:import "<folder with the .model3.json>" [output folder]
//
// Files get plain ASCII names and textures become 2048px WebP. Give an
// output folder to prepare one for hosting elsewhere (NEXT_PUBLIC_L2D_MODEL_URL).
// The output is gitignored: model licences rarely allow redistributing files.
import {
  copyFile,
  mkdir,
  readdir,
  readFile,
  rm,
  stat,
  writeFile,
} from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const TEXTURE_SIZE = 2048;

const [source, target] = process.argv.slice(2);
if (!source) {
  console.error('Usage: bun run l2d:import "<model folder>" [output folder]');
  process.exit(1);
}

const settingsName = (await readdir(source)).find((name) =>
  name.endsWith(".model3.json"),
);
if (!settingsName) {
  console.error(`No .model3.json file in ${source}`);
  process.exit(1);
}

const settings = JSON.parse(
  await readFile(path.join(source, settingsName), "utf8"),
);
const files = settings.FileReferences;
const output = target
  ? path.resolve(target)
  : path.join(process.cwd(), "public", "l2d", "model");
// Only the default folder is ours to empty.
if (!target) await rm(output, { recursive: true, force: true });
await mkdir(output, { recursive: true });

await copyFile(path.join(source, files.Moc), path.join(output, "model.moc3"));
const references = { Moc: "model.moc3", Textures: [] };

for (const [index, texture] of files.Textures.entries()) {
  const name = `texture_${String(index).padStart(2, "0")}.webp`;
  await sharp(path.join(source, texture))
    .resize(TEXTURE_SIZE, TEXTURE_SIZE, {
      fit: "inside",
      withoutEnlargement: true,
    })
    .webp({ quality: 88, alphaQuality: 95 })
    .toFile(path.join(output, name));
  references.Textures.push(name);
}

for (const [key, name] of [
  ["Physics", "model.physics3.json"],
  ["Pose", "model.pose3.json"],
]) {
  if (!files[key]) continue;
  // Parsed and written back to drop the editor's whitespace.
  const json = JSON.parse(
    await readFile(path.join(source, files[key]), "utf8"),
  );
  await writeFile(path.join(output, name), JSON.stringify(json));
  references[key] = name;
}

await writeFile(
  path.join(output, "model.model3.json"),
  JSON.stringify({ ...settings, FileReferences: references }, null, 2),
);

let total = 0;
for (const name of await readdir(output)) {
  const { size: bytes } = await stat(path.join(output, name));
  total += bytes;
  console.log(`${(bytes / 1e6).toFixed(2).padStart(7)} MB  ${name}`);
}
console.log(`${(total / 1e6).toFixed(2).padStart(7)} MB  total`);

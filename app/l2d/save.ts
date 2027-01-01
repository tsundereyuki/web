"use server";

import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { L2D_OPTIONS } from "@/config/l2d";
import { writeOptions } from "@/lib/l2d/model";

/** Makes the toggles that are on now the ones config/l2d.ts starts with. */
export async function saveOptions(active: string[]) {
  if (process.env.NODE_ENV !== "development")
    throw new Error("Options can only be saved in development.");
  if (
    !Array.isArray(active) ||
    !active.every((id) => Object.hasOwn(L2D_OPTIONS, id))
  )
    throw new Error("Unknown Live2D option.");
  const file = path.join(process.cwd(), "config", "l2d.ts");
  const source = await readFile(file, "utf8");
  await writeFile(file, writeOptions(source, active));
}

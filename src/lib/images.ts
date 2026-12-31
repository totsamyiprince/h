import sharp from "sharp";
import { sql, UserError } from "./db.ts";

const MAX_BYTES = 4 * 1024 * 1024;
const WRONG_FORMAT = "Нужна картинка JPEG, PNG или WebP.";

/** Обрезает до квадрата 512×512 WebP. sharp не переносит метаданные, поэтому геолокация пропадает. */
export async function processImage(file: Blob): Promise<Buffer> {
  if (!file.size) throw new UserError("Выберите файл.");
  if (file.size > MAX_BYTES) throw new UserError("Файл больше 4 МБ.");
  const input = Buffer.from(await file.arrayBuffer());
  const isAllowed =
    input.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff])) ||
    input.subarray(0, 8).equals(Buffer.from("89504e470d0a1a0a", "hex")) ||
    (input.toString("latin1", 0, 4) === "RIFF" && input.toString("latin1", 8, 12) === "WEBP");
  if (!isAllowed) throw new UserError(WRONG_FORMAT);
  try {
    return await sharp(input, { limitInputPixels: 64_000_000 })
      .rotate()
      .resize(512, 512, { fit: "cover" })
      .webp()
      .toBuffer();
  } catch {
    throw new UserError(WRONG_FORMAT);
  }
}

// shortcut: картинки лежат в базе (около 40 КБ каждая), перенести в Supabase Storage, когда их станет больше 5000
export async function replaceImage(
  target: { table: "players"; key: "steam_id"; column: "photo_id"; id: string } | { table: "teams"; key: "id"; column: "logo_id"; id: string },
  file: Blob | null,
) {
  const data = file && (await processImage(file));
  await sql.begin(async (tx) => {
    const { table, key, column, id } = target;
    const [old] = await tx`select ${tx(column)} as image from ${tx(table)} where ${tx(key)} = ${id} for update`;
    if (!old) throw new UserError("Не найдено.");
    const image = data ? (await tx`insert into images (data) values (${data}) returning id`)[0].id : null;
    await tx`update ${tx(table)} set ${tx(column)} = ${image} where ${tx(key)} = ${id}`;
    if (old.image) await tx`delete from images where id = ${old.image}`;
  });
}

export async function getImage(id: string): Promise<Buffer | null> {
  const [image] = await sql`select data from images where id = ${id}`;
  return image?.data ?? null;
}

import { getImage } from "@/lib/images";

export async function GET(_request: Request, { params }: RouteContext<"/img/[id]">) {
  const { id } = await params;
  const image = /^[0-9a-f-]{36}$/.test(id) ? await getImage(id) : null;
  if (!image) return new Response("Не найдено", { status: 404 });
  return new Response(new Uint8Array(image), {
    headers: {
      "Content-Type": "image/webp",
      "Cache-Control": "public, max-age=86400, immutable",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

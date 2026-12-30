import { z } from "zod";
import { hotspotLoginHtml } from "@/features/site/lib/hotspot-files";

/**
 * Page de connexion du Wi-Fi d'un site, téléchargée par le routeur pendant l'installation en une
 * ligne. Publique : elle ne contient que le nom du site, déjà visible sur sa page d'achat.
 * Toute réponse autre que 200 fait échouer le téléchargement : le routeur garde alors son ancienne page.
 */
const siteSchema = z.object({ id: z.uuid(), name: z.string().min(1) });

const apiTarget = (
  process.env.API_PROXY_TARGET ?? "http://localhost:8080"
).replace(/\/+$/, "");

const refuse = (status: number) =>
  new Response(null, { status, headers: { "Cache-Control": "no-store" } });

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ siteId: string }> },
) {
  const { siteId } = await params;
  if (!z.uuid().safeParse(siteId).success) return refuse(404);
  try {
    const response = await fetch(`${apiTarget}/api/public/sites/${siteId}`, {
      headers: { Accept: "application/json" },
      cache: "no-store",
      signal: AbortSignal.timeout(8_000),
    });
    if (response.status === 404) return refuse(404);
    if (!response.ok) return refuse(502);
    const site = siteSchema.safeParse(await response.json());
    if (!site.success) return refuse(502);
    return new Response(hotspotLoginHtml(site.data), {
      headers: {
        "Content-Type": "text/html; charset=utf-8",
        "Cache-Control": "no-store",
        "X-Robots-Tag": "noindex",
      },
    });
  } catch {
    return refuse(502);
  }
}

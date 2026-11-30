import prisma from "@/lib/prisma";
import cloudinary from "@/lib/cloudinary";

/** Downloads the résumé PDF already uploaded on the About page (signed, server side). Null if there is none. */
export async function fetchAboutResumePdf(): Promise<{ bytes: Uint8Array; url: string } | null> {
  const about = await prisma.about.findFirst({ select: { resumeLink: true } });
  const link = about?.resumeLink;
  if (!link) return null;
  const match = link.match(/\/(?:image|raw|video)\/upload\/(?:v\d+\/)?(.+)$/);
  if (!match) return null;
  const publicId = match[1].replace(/\.[^/.]+$/, "");
  const format = match[1].split(".").pop() || "pdf";
  const signedUrl = cloudinary.url(publicId, {
    resource_type: "image", format, type: "upload", sign_url: true, secure: true,
    expires_at: Math.floor(Date.now() / 1000) + 300,
  });
  const res = await fetch(signedUrl);
  if (!res.ok) return null;
  return { bytes: new Uint8Array(await res.arrayBuffer()), url: link };
}

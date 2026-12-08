import { AdminHttpError, errorResponse } from '@/lib/admin-auth';
import { SITE_IMAGE_MAX_BYTES, SITE_IMAGE_TYPES, siteSteps } from '@/lib/admin-site-content';
import { authorizeAdmin, NO_STORE } from '@/lib/admin-session';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * POST /api/admin/site-content/media. Uploads one picture for a section (multipart form, field "file"): JPEG, PNG, WebP or GIF, up to 10 MB, the same kinds of file
 * the seller dashboard's media library takes. It goes to the image store (Cloudinary) and the answer is { url, publicId, width, height, bytes }; the editor puts
 * that into the section, with the alt text the admin writes. Capability content.write. Nothing is stored here: the picture belongs to a section only when a draft
 * that uses it is saved. 503 when the image store is not set up.
 *
 *   200 the picture   400 no file   403 not this level   413 too large   415 not an accepted kind   502 the image store refused it   503 not set up
 */
export async function POST(request: Request): Promise<Response> {
  try {
    await authorizeAdmin(request, 'content.write');
    let form: FormData;
    try {
      form = await request.formData();
    } catch {
      throw new AdminHttpError(400, 'Send the picture as a form with a "file" field');
    }
    const file = form.get('file');
    if (!(file instanceof Blob) || file.size === 0) throw new AdminHttpError(400, 'Choose a picture to upload', 'FILE_REQUIRED', 'file');
    if (!(SITE_IMAGE_TYPES as readonly string[]).includes(file.type)) throw new AdminHttpError(415, 'Use a JPEG, PNG, WebP or GIF picture', 'MEDIA_TYPE', 'file');
    if (file.size > SITE_IMAGE_MAX_BYTES) throw new AdminHttpError(413, 'A picture can be at most 10 MB', 'MEDIA_TOO_LARGE', 'file');
    const uploaded = await siteSteps.upload(file);
    return Response.json(uploaded, { status: 200, headers: NO_STORE });
  } catch (err) {
    return errorResponse(err);
  }
}

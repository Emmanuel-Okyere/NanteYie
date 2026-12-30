import { getUser } from "@hearse/core/lib/auth";
import { serveFile } from "@hearse/core/lib/serve-file";

/** Families open only their own documents */
export const GET = (_: Request, { params }: { params: Promise<{ key: string[] }> }) =>
  serveFile(params, async (ownerId) => (await getUser())?.id === ownerId);

import { getUser } from "@hearse/core/lib/auth";
import { serveFile } from "@hearse/core/lib/serve-file";

/** Staff open every document */
export const GET = (_: Request, { params }: { params: Promise<{ key: string[] }> }) =>
  serveFile(params, async () => !!(await getUser())?.isStaff);

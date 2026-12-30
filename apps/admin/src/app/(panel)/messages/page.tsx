import { requireStaff } from "@hearse/core/lib/auth";
import { db } from "@hearse/core/lib/db";
import { stamp } from "@hearse/core/lib/format";

const S: Record<string, string> = { SENT: "Sent", FAILED: "Failed", NOT_SET_UP: "Not sent: sending isn't set up" };
export default async function Messages() {
  await requireStaff();
  const list = await db.message.findMany({ orderBy: { createdAt: "desc" }, take: 100 });
  return (
    <div className="max-w-4xl"><h1 className="font-display text-3xl">Messages</h1><p className="mb-6 mt-2 text-soft">The last 100 emails and texts to families and the office.</p>
      <ul className="panel divide-y divide-line">{list.map((m) => <li key={m.id} className="px-5 py-4 text-[15px]"><p className="flex flex-wrap justify-between gap-3"><span><b>{m.channel === "SMS" ? "Text" : "Email"}</b> to {m.to}</span><span className="text-sm text-soft">{stamp(m.createdAt)}. <span className={m.status === "SENT" ? "text-emerald-800" : "font-semibold text-ox"}>{S[m.status]}</span></span></p><p className="mt-1 line-clamp-3 whitespace-pre-line break-words text-soft">{m.subject ? `${m.subject}: ` : ""}{m.body}</p>{m.status === "FAILED" && <p className="mt-1 text-sm text-ox">{m.error}</p>}</li>)}{!list.length && <li className="p-5 text-soft">Nothing sent yet.</li>}</ul>
    </div>
  );
}

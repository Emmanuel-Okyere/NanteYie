import { ActionForm } from "@hearse/core/components/ActionForm";
import { requireStaff } from "@hearse/core/lib/auth";
import { db } from "@hearse/core/lib/db";
import { stamp } from "@hearse/core/lib/format";
import { displayPhone } from "@hearse/core/lib/phone";
import { handleEnquiry } from "../actions";

export default async function Enquiries() {
  await requireStaff();
  const list = await db.enquiry.findMany({ orderBy: [{ handled: "asc" }, { createdAt: "desc" }], take: 100 });
  return (
    <div className="max-w-3xl"><h1 className="mb-6 font-display text-3xl">Enquiries</h1>
      <ul className="space-y-4">{list.map((e) => <li key={e.id} className={`panel p-5 ${e.handled ? "text-soft" : ""}`}><div className="flex flex-wrap justify-between gap-3"><p><b>{e.name}</b>, <a className="link" href={`tel:${e.phone}`}>{displayPhone(e.phone)}</a>{e.email && `, ${e.email}`}</p><p className="text-sm text-soft">{stamp(e.createdAt)}</p></div><p className="mt-2 whitespace-pre-line break-words">{e.message}</p>{!e.handled && <ActionForm action={handleEnquiry.bind(null, e.id)} submit="Mark as handled" submitClass="btn-small" className="mt-4" />}</li>)}</ul>
      {!list.length && <p className="panel p-6 text-soft">No enquiries yet.</p>}
    </div>
  );
}

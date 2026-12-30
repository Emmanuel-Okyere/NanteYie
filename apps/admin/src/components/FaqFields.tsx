"use client";
import { useState } from "react";
import { Field } from "@hearse/core/components/ui";

export function FaqFields({ initial }: { initial: [string, string][] }) {
  const [rows, setRows] = useState(() => initial.map((r, i) => ({ id: i, r })));
  return (
    <div className="space-y-5">
      {rows.map(({ id, r: [q, a] }) => (
        <div key={id} className="space-y-3 border-b border-line pb-5">
          <Field label="Question"><input name="q" className="input" maxLength={200} defaultValue={q} /></Field>
          <Field label="Answer"><textarea name="a" rows={3} className="input" maxLength={1500} defaultValue={a} /></Field>
          <button type="button" className="btn-small" onClick={() => setRows(rows.filter((x) => x.id !== id))}>Remove question</button>
        </div>
      ))}
      {rows.length < 20 && <button type="button" className="btn-line" onClick={() => setRows([...rows, { id: Math.max(-1, ...rows.map((x) => x.id)) + 1, r: ["", ""] }])}>Add question</button>}
    </div>
  );
}

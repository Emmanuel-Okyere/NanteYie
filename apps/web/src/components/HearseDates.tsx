"use client";
import Link from "next/link";
import { useState } from "react";
import { niceDate } from "@hearse/core/lib/format";
import { Calendar } from "@hearse/core/components/Calendar";

export function HearseDates({ slug, taken, today, last }: { slug: string; taken: string[]; today: string; last: string }) {
  const [date, setDate] = useState("");
  return (
    <>
      <Calendar taken={taken} date={date} today={today} last={last} onPick={setDate} />
      <Link href={`/book?hearse=${slug}${date ? `&date=${date}` : ""}`} className="btn-primary mt-5 w-full">{date ? `Book ${niceDate(date)}` : "Book this hearse"}</Link>
    </>
  );
}

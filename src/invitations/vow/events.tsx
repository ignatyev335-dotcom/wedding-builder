import type { EventIconCode } from "@/entities/wedding/model";

type Motif = Exclude<EventIconCode, "none">;

// Each miniature has a pen outline and a small area of gold leaf.
// The outline follows the text on the paper, dark programme and selected editor button.
const drawings: Record<Motif, { line: string; gold: string }> = {
  vows: {
    line: "M14.2 25.8a8.4 8.4 0 1 1 3.3-2.5 M17.7 10.3a8.4 8.4 0 1 1-3.15 2.3",
    gold: "M16 1.5Q16.7 5 20 5.5Q16.7 6 16 9.5Q15.3 6 12 5.5Q15.3 5 16 1.5",
  },
  welcome: {
    line: "M5.5 9.5H26.5C25 21 7 21 5.5 9.5ZM16 18.2V24q0 3-6 4h12q-6-1-6-4",
    gold: "M9 12c4 1 9-1 14 0-2.5 5-11.5 5-14 0 M14 6a1.2 1.2 0 1 1-2.4 0 1.2 1.2 0 1 1 2.4 0 M19 3a1.6 1.6 0 1 1-3.2 0 1.6 1.6 0 1 1 3.2 0",
  },
  dinner: {
    line: "M4 20a12 12 0 0 1 24 0 M2 20h28l-4 4H6z M16 8V5 M9 27h14",
    gold: "M13 4a3 2 0 1 1 6 0 3 2 0 1 1-6 0 M8 17q1-5 7-6-4 2-5 6z",
  },
  dance: {
    line: "M12 24V8L25 4V20 M12 12L25 8 M12 24a4.5 3.2-20 1 1-9 3 4.5 3.2-20 1 1 9-3 M25 20a4.5 3.2-20 1 1-9 3 4.5 3.2-20 1 1 9-3",
    gold: "M12.7 8.5 24.3 5v2.5L12.7 11Z M6 10q.7 4 4 4.5Q6.7 15 6 19q-.7-4-4-4.5Q5.3 14 6 10",
  },
  cake: {
    line: "M3 28h26M5.5 28V18q0-2 2-2h17q2 0 2 2v10 M10 16v-6q0-1.5 1.5-1.5h9Q22 8.5 22 10v6 M5.5 19q3.5 6 7 0 3.5 6 7 0 3.5 6 7 0",
    gold: "M16 7Q9 2 13.5 1.5 15 1.3 16 3q1-1.7 2.5-1.5Q23 2 16 7",
  },
  photo: {
    line: "M5 10h5l2-4h8l2 4h5q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V12q0-2 2-2Z M6 6.5h2 M22 18a6 6 0 1 1-12 0 6 6 0 1 1 12 0",
    gold: "M12.5 18a3.5 3.5 0 0 1 3.5-3.5V16a2 2 0 0 0-2 2z M26.5 14a1.5 1.5 0 1 1-3 0 1.5 1.5 0 1 1 3 0",
  },
  travel: {
    line: "M4.5 22H2.3V16q0-2 2-2h2l5-6h8l5 6q6 .5 5.5 8h-2.3M11.5 22h9 M6.3 14h18 M15 8v6 M11.5 22a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0 M27.5 22a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0",
    gold: "M13 16h4v2h-4z M24 16q3 0 3 2h-3z",
  },
  flowers: {
    line: "M12 29C15 18 7 3 20 3q4 0 4 4 M12 28Q2 21 4 10q7 6 8 18Z M14 13Q18 9 19 14 M20 11q2-9 8 0l-2 1-2-1-2 1Z M15 18q3-9 8 0l-2 1-2-1-2 1Z",
    gold: "M14 28q6-8 13-9-5 9-13 9Z",
  },
  party: {
    line: "M4 29 14 17 M11 13 5 15 M11 9 7 6 M16 6l1-4 M21 8l5-4 M24 12l5 1 M22 16l5 5 M18 19l-1 6",
    gold: "M17 7q.5 5 6 5.5-5.5.5-6 5.5-.5-5-6-5.5Q16.5 12 17 7 M4 19l2 2-2 2-2-2z M25 24l2 2-2 2-2-2z",
  },
  heart: {
    line: "M16 28C12 23 3 19 3 11 3 3 12 2 16 10 20 2 29 3 29 11c0 8-9 12-13 17Z",
    gold: "M7 14Q5 7 11 8q-4 1-4 6 M22 12q.5 4 4 4.5Q22.5 17 22 21q-.5-4-4-4.5Q21.5 16 22 12",
  },
  neutral: {
    line: "M13 4Q14 15 23 16 14 17 13 28 12 17 3 16 12 15 13 4Z",
    gold: "M24 1q.5 5 5 5.5-4.5.5-5 5.5-.5-5-5-5.5Q23.5 6 24 1 M25 21q.5 4 4 4.5-3.5.5-4 4.5-.5-4-4-4.5 3.5-.5 4-4.5",
  },
};

export function VowEvent({ icon, size }: { icon: Motif; size: number }) {
  const { line, gold } = drawings[icon];
  return <svg viewBox="0 0 32 32" width={size} height={size} aria-hidden="true">
    <path d={line} fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"/>
    <path d={gold} fill="#b2874e"/>
  </svg>;
}

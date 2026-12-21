import type { EventIconCode } from "@/entities/wedding/model";

// Vector paths from the approved icon sheet. The picker and the guest share one drawing.
const paths = {
  vows:"M14 13a6 6 0 1 1-12 0 6 6 0 1 1 12 0M22 13a6 6 0 1 1-12 0 6 6 0 1 1 12 0",
  welcome:"M4 3l6.9 2.2-1.6 5a3.6 3.6 0 0 1-6.9-2.1zM3.3 6l6.5 2M5 12l-2 7.5m-2.5-.8 5 1.5M20 3l-6.9 2.2 1.6 5a3.6 3.6 0 0 0 6.9-2.1zM20.7 6l-6.5 2M19 12l2 7.5m2.5-.8-5 1.5",
  dinner:"M5 2v6a2.6 2.6 0 0 0 5.2 0V2M7.6 2v20M18 22V2c-2.9 2.4-3.1 8-3.1 11.6l3.1.4",
  dance:"M8.5 17.5V6L21 2.5v12M8.5 17.5a3.3 2.5-18 1 1-6.3 2 3.3 2.5-18 1 1 6.3-2M21 14.5a3.3 2.5-18 1 1-6.3 2 3.3 2.5-18 1 1 6.3-2",
  cake:"M2 21h20M4 21v-7h16v7M7 14V8h10v6M12 8V5M12 5q-2-1-0.1-3.5Q14 4 12 5M4 17q2 3 4 0 2 3 4 0 2 3 4 0 2 3 4 0",
  photo:"M2 7h5l2-3h6l2 3h5v13H2zM16.4 13a4.4 4.4 0 1 1-8.8 0 4.4 4.4 0 1 1 8.8 0M18 9.5h1.5",
  travel:"M4 16h16V6q0-3-3-3H7Q4 3 4 6zM4 6h16M4 12h16M6.5 14h1.2m8.6 0h1.2M5.5 16v3h3v-3m7 0v3h3v-3M2 8v3m20-3v3",
  flowers:"M12 14c-5.3 0-7.5-4-7.5-9 5 1 7.5 5 7.5 9zm0 0c5.3 0 7.5-4 7.5-9-5 1-7.5 5-7.5 9zm-4-8q1-3 4-5 3 2 4 5m-4 8v8m0-1Q6 21 5 16q5 0 7 5",
  party:"M3 21l4-13 9 9zM5 15l4 4M6 11l7 7M11 8q-2-6 2-6m1 9q2-6 7-6m-4 9q3-3 5-1M17 3v1m4 5h1M5 4l1 1",
  heart:"M12 21C9 18 2 13 2 8a5.3 5.3 0 0 1 10-2 5.3 5.3 0 0 1 10 2c0 5-7 10-10 13z",
  neutral:"M10 3Q10 13 2 13q8 0 8 9 0-9 8-9-8 0-8-10zM19 1v7m-3.5-3.5h7M19 17v4m-2-2h4",
  moon:"M21.5 15A10.5 10.5 0 0 1 9 2.1 10 10 0 1 0 21.5 15z",
  phone:"M5 2h3l2.2 5.4-3 2.4a15 15 0 0 0 7 7l2.4-3L22 16v3q0 3-3 3A20 20 0 0 1 2 5q0-3 3-3z",
  message:"M2 5h20v14H2zM2 5l10 9L22 5M2 19l7-7.2M22 19l-7-7.2",
} satisfies Record<Exclude<EventIconCode,"none"> | "moon" | "phone" | "message", string>;

export function SvetDrawing({icon,size=32}:{icon:keyof typeof paths; size?:number}) {
  return <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor"
    strokeWidth={size < 30 ? 1.2 : .86} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={paths[icon]}/>
  </svg>;
}

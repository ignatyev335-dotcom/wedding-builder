import type { EventIconCode } from "@/entities/wedding/model";

const strokes = {
  welcome:"M4 13l23 5c-2 7-7 11-14 9S3 20 4 13zm1 4 20 4M13 27 9 44m-7 1q8-3 15 3L2 45m50-32-23 5c2 7 7 11 14 9s10-7 9-14zm-1 4-20 4m12 6 4 17m7 1q-8-3-15 3l15-3M28 11V5m-4 7-4-5m12 5 4-5",
  vows:"M28 41a15 15 0 1 1 3-17m-8 12a15 15 0 1 1 5 6M16 41A12 12 0 0 1 7 25m22 13q7-11-2-19m20 6q6 10-5 17M7 17l-2-5 6-5 5 3 2 6m-13-4 8-1-2-4 1 9",
  cake:"M6 38v-9q0-5 22-5t22 5v9c0 8-44 8-44 0zm1-8c0 6 42 6 42 0M15 25v-9c0-6 26-6 26 0v9c0 5-26 5-26 0zm0-8c0 5 26 5 26 0M6 33q4 10 11 1 5 11 11 1 6 10 11-1 7 9 11-1M2 39c-1 13 53 13 52 0M24 13q-4-13 4-6 9-7 4 6M28 7q2-5 7-5",
  dinner:"M9 29a19 19 0 1 0 38 0 19 19 0 1 0-38 0M13 29a15 15 0 1 0 30 0 15 15 0 1 0-30 0M0 10v12q3 10 6 0V10M3 10v37m49-37q-7 13 0 18v19z",
  dance:"M21 39V13L47 6v27M21 19l26-7M21 39c0 10-18 12-15 4 1-5 15-9 15-4M47 33c0 10-18 12-15 4 1-5 15-9 15-4",
  travel:"M6 34l2-10 7-11h26l7 11 2 10v9h-5v-5H11v5H6zm2-10h40M10 28l7 2v3h-7zm36 0-7 2v3h7zm-24 3h12m-12 3h12",
  photo:"M4 18h10l4-7h20l4 7h10v26H4zm13 12a11 11 0 1 0 22 0 11 11 0 1 0-22 0m5 0a6 6 0 0 1 6-6m14 0h5",
  flowers:"M29 51Q31 37 25 24M29 44Q10 45 9 33q15-1 20 11zm0-6q1-12 16-14-2 14-16 14zM25 14C8 0 6 20 17 20 6 34 31 34 25 20 43 29 44 2 25 14zm0 0q-13-13 2-11 7 1-2 11",
  party:"M5 51 18 15Q29 36 42 37zm8-21 12 13m-15-6 7 10M24 21q2-12 14-14m-7 20q10-11 16-8m-7 12q6-5 13-1M42 3l3 5 6 2-6 2-3 4-1-5-5-2 5-2z",
  heart:"M28 49C-13 22 8-4 28 15 48-4 69 22 28 49zm0-5C15 34 8 25 11 19",
  neutral:"M26 3Q27 25 49 26 27 28 26 51 24 28 3 26 24 25 26 3ZM44 4v13m-6-6h13M9 38v11m-5-6h10",
};

export function SweetDrawing({icon,size}:{icon:Exclude<EventIconCode,"none">;size:number}) {
  return <svg viewBox="-1 0 58 56" width={size} height={size} fill="none" stroke="#86101b" strokeWidth="1.55"
    strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={strokes[icon]}/></svg>;
}

import s from "./meadow.module.css";

export function Postmark() {
  return <svg aria-hidden="true" className={s.postmark} viewBox="0 0 174 96" fill="none" stroke="currentColor">
    <circle cx="48" cy="48" r="44" strokeWidth="2"/>
    <circle cx="48" cy="48" r="39" strokeDasharray="1 3"/>
    <circle cx="48" cy="48" r="33"/>
    <path d="M17 56Q38 44 79 60M23 66Q55 48 78 52M32 70Q51 56 70 63M47 72Q55 64 66 66"/>
    <path d="M35 51V40l8-6 7 6v12m-18-11 11-10 10 10m-13 9v-6h4v6M61 52V34m0 14q-10-1 0-23 10 21 0 23M26 30q4-2 7 2 0-5 5-6"/>
    {[29,37,45,53,61].map(y=><path key={y} d={`M83 ${y}q11-7 22 0t22 0t22 0t22 0`} strokeWidth="1.6"/>)}
  </svg>;
}

export function Journey() {
  return <svg aria-hidden="true" className={s.journey} viewBox="0 0 372 60" fill="none" stroke="currentColor" strokeLinecap="round">
    <path d="M15 33C83-14 145 79 189 42C225 11 168 5 188 32C213 65 270-11 349 32" strokeDasharray="4 5" strokeWidth="1.6"/>
    <circle cx="14" cy="34" r="5"/><circle cx="14" cy="34" r="2" fill="currentColor"/>
    <path d="M351 35V20l8-6 8 6v15h-16Zm-3-14 11-9 11 9m-13 14v-8h4v8m-14 3h23" strokeWidth="1.6"/>
    <path d="M67 20l5-9 5 9h-3l5 8H65l5-8ZM77 24l5-8 7 12H78M102 32l4-7 5 9m176-21q4-3 8 2 0-6 6-7m8 7q4-3 7 2 2-5 6-5"/>
  </svg>;
}

export function Needle() {
  return <svg aria-hidden="true" className={s.needle} viewBox="0 0 320 60" fill="none" strokeLinecap="round">
    <path d="M13 21c37 29 73-36 106-6s-23 29-8 9c20-27 90 38 114 13s-57-32-53-4c3 27 72 26 88 8"
      stroke="#8c321f" strokeWidth="2"/>
    <path d="M301 6 180 33q-8 2-7-2t6-4Z" fill="#b69667" stroke="#674424"/>
    <path d="m178 30 88-17" stroke="#fff4d9" strokeWidth="1.5"/>
    <path d="M172 34q-3-7 9-12" stroke="#8c321f" strokeWidth="2"/>
  </svg>;
}

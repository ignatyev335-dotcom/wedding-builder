import type { tools } from "./catalog";
import s from "./planning.module.css";

type Tool = typeof tools[number]["slug"];

export function ToolArt({ slug }: { slug: Tool }) {
  const ink = "#27483f";
  const paper = "#fffcf3";
  const rose = "#b55b45";
  const ground = { budget: "#e5e9d8", drinks: "#fae5bd", checklist: "#e1e9ea", palette: "#f4ddd3" };
  return <svg className={s.art} viewBox="0 0 200 174" fill="none" aria-hidden="true">
    <rect width="200" height="174" rx="8" fill={ground[slug]}/>
    <g stroke={ink} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      {slug === "budget" && <g transform="rotate(-9 96 87)">
        <rect x="50" y="25" width="93" height="127" rx="10" fill={ink}/>
        <rect x="50" y="20" width="93" height="127" rx="10" fill={paper}/>
        <rect x="61" y="32" width="71" height="28" rx="3" fill="#c6d6ba"/>
        <path d="M92 39h7v14h-7zM104 39h7v14h-7zM116 39h7v14h-7z"/>
        {[0, 1, 2].map(row => [0, 1, 2].map(col =>
          <rect key={row + "-" + col} x={62 + 25 * col} y={71 + row * 23} width="19" height="16" rx="4"
            fill={row === 2 && col === 2 ? rose : "#eee6ce"}/>))}
        <path d="M118 123h7m-7 4h7" stroke={paper}/>
        <circle cx="151" cy="111" r="22" fill="#f3c565"/>
        <path d="M148 123V99h6a7 7 0 0 1 0 14h-10m0 5h11"/>
      </g>}
      {slug === "drinks" && <>
        <path d="M68 28h23v38q20 13 20 31v48H48V97q0-18 20-31Z" fill="#79967b"/>
        <rect x="65" y="23" width="29" height="12" rx="3" fill={paper}/>
        <path d="M49 96h61v36H49" fill={paper}/>
        <path d="M78 123q-20-15-9-19 6-2 9 5 5-9 11-4 7 6-11 18" fill={rose} stroke="none"/>
        <path d="M117 66h45l-4 35q-2 14-18 14t-19-14Z" fill={paper}/>
        <path d="M119 83h41l-2 18q-2 14-18 14t-19-14Z" fill="#eaa58b"/>
        <path d="M140 115v30m-16 0h32"/>
        <path d="M143 66a18 18 0 1 1 19 18V66Z" fill="#efbb43"/>
        <path d="M162 66V52m0 14 10-10m-10 10h14" stroke={paper}/>
      </>}
      {slug === "checklist" && <g transform="rotate(7 100 87)">
        <rect x="47" y="30" width="100" height="122" rx="4" fill="#8dabaf"/>
        <rect x="52" y="25" width="100" height="122" rx="4" fill={paper}/>
        <rect x="81" y="20" width="42" height="14" rx="4" fill="#edb665"/>
        {[52, 83, 114].map((y, i) => <g key={y} transform={"translate(68 " + y + ")"}>
          <rect width="15" height="15" rx="2"/>
          {i < 2 && <path d="m3 6 5 5 11-15" stroke={rose} strokeWidth="3"/>}
          <path d="M28 4h39m-39 8h26"/>
        </g>)}
        <path d="m143 132 2-17 20-59 10 4-20 59Z" fill="#edb665"/>
        <path d="m145 115 10 4"/>
      </g>}
      {slug === "palette" && <g>
        {["#983c4b", "#da8073", "#f7c878", "#9aa986", "#426b60"].map((fill, i) =>
          <g key={fill} transform={"rotate(" + (i * 21 - 42) + " 100 130)"}>
            <rect x="79" y="20" width="42" height="130" rx="5" fill={paper}/>
            <path d="M84 26h32v78H84z" fill={fill} stroke="none"/>
            <path d="M84 111h24"/>
          </g>)}
        <circle cx="100" cy="130" r="5" fill="#efbb43"/>
      </g>}
    </g>
  </svg>;
}

export const hints = {
  budget: ["Введите число гостей и стоимость меню. Узнайте, хватит ли бюджета и сколько ещё нужно заплатить.", "Составить смету"],
  drinks: ["Переведите порции в бутылки и составьте список покупок с учётом запаса.", "Рассчитать напитки"],
  checklist: ["Выберите дату свадьбы, чтобы увидеть сроки. Добавьте свои задачи и отмечайте готовые.", "Составить план"],
  palette: ["Выберите пять оттенков для дресс-кода и скачайте открытку с вашим текстом.", "Собрать палитру"],
} as const;

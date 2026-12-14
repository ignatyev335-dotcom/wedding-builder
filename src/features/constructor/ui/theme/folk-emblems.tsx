import { useId, type ReactNode } from "react";
import type { IllustratedChapter } from "./chapters";
import s from "./folk-edition.module.css";

// Small reliefs, lit from the upper left. Keep the materials local to a single
// SVG so the editor, gallery and guest copy can share a page without ID clashes.
type Materials = { brass: string; lacquer: string; ivory: string };

function Pair({ children }: { children: ReactNode }) {
  return <>{children}<g transform="translate(240 0) scale(-1 1)">{children}</g></>;
}

function Hourglass({ brass, lacquer, ivory }: Materials) {
  return <>
    <path d="M92 26C92 56 113 58 116 71C113 84 92 87 92 117H148C148 87 127 84 124 71C127 58 148 56 148 26Z"
      fill={ivory} stroke="#875031" strokeWidth="2.5"/>
    <path d="M98 41Q120 44 142 41C140 53 124 58 121 70H119C116 58 100 53 98 41ZM96 115C103 108 112 108 120 98C128 108 137 108 144 115Z"
      fill={brass} stroke="#a4632e" strokeWidth="1.5"/>
    <path d="M120 72V98" stroke="#b16726" strokeDasharray="2 4" strokeWidth="2.5"/>
    <path d="M99 32Q99 47 108 52M99 107Q101 95 109 90M141 32V38M141 105L139 100" fill="none" stroke="#fffdf2" strokeWidth="3.5"/>
    <Pair>
      <path d="M76 22H86V39Q94 45 85 53V88Q94 96 86 103V120H76V103Q68 96 77 88V53Q68 45 76 39Z" fill={brass}/>
      <path d="M81 55C68 67 72 77 81 86C90 77 94 67 81 55Z" fill={lacquer}/>
      <path d="M77 67L80 62" stroke="#ffdea1" strokeWidth="2.5"/>
    </Pair>
    <path d="M74 8H166L173 17H67ZM67 125H173L166 134H74Z" fill={lacquer}/>
    <rect x="64" y="15" width="112" height="9" rx="4" fill={brass}/>
    <rect x="64" y="117" width="112" height="9" rx="4" fill={brass}/>
    <path d="M76 11H157M70 18H129M70 120H129M77 129H156" stroke="#ffdc96" strokeWidth="1.6"/>
    <path d="M75 134H89L85 139H77ZM151 134H165L163 139H155Z" fill={brass}/>
  </>;
}

function Samovar({ brass, lacquer, ivory }: Materials) {
  return <>
    <Pair>
      <path d="M83 47C45 34 31 39 40 56C45 63 58 61 77 68" fill="none" stroke={brass} strokeWidth="6"/>
      <path d="M39 32Q32 47 42 65Q49 70 53 61Q44 48 50 34Q48 27 39 32Z" fill="#411813"/>
      <path d="M41 36Q38 44 42 54" fill="none" stroke="#c67849" strokeWidth="2"/>
    </Pair>
    <path d="M101 100H139V117L152 123V130H88V123L101 117Z" fill={brass}/>
    <path d="M97 108H143M94 118H146M92 127H148" stroke="#722814" strokeWidth="3"/>
    <path d="M87 35C58 43 67 91 103 104H137C173 91 182 43 153 35Z" fill={brass}/>
    <path d="M92 42Q75 65 100 93M109 43Q102 70 112 98M131 43Q138 70 128 98M148 42Q165 65 140 93" fill="none" stroke="#9e501f" opacity=".8"/>
    <path d="M85 47Q78 60 86 75M101 46Q96 58 100 71" fill="none" stroke="#fff1bc" strokeWidth="4"/>
    <path d="M77 31H163L155 38H85ZM84 31Q92 20 120 20T156 31ZM109 7H131V21H109ZM105 5H135V11H105Z" fill={brass}/>
    <path d="M94 31V21M146 31V21M113 15H127" strokeWidth="3"/>
    <circle cx="94" cy="21" r="4" fill="#431810"/><circle cx="146" cy="21" r="4" fill="#431810"/>
    <circle cx="120" cy="79" r="12" fill={lacquer} stroke="#f7cf80" strokeWidth="3"/>
    <path d="M116 71V62H124V72Q130 76 125 82V92H115V82Q110 76 116 71Z" fill={brass}/>
    <path d="M107 62Q105 52 116 57L120 61L124 57Q135 52 133 62Q130 67 120 64Q110 67 107 62Z" fill={lacquer}/>
    <Pair>
      <path d="M42 96Q19 89 27 105Q33 115 45 113" stroke={brass} strokeWidth="5" fill="none"/>
      <path d="M34 91H79Q77 117 64 122H49Q36 117 34 91Z" fill={ivory}/>
      <path d="M27 122H86Q80 129 57 129T27 122Z" fill={brass}/>
      <path d="M36 97H77M45 115H68" stroke="#bf6b2e" strokeWidth="2"/>
      <path d="M55 109Q44 104 53 102L56 104L59 102Q68 104 57 109Z" fill={lacquer} stroke="none"/>
    </Pair>
  </>;
}

function Doves({ brass, lacquer, ivory }: Materials) {
  return <>
    <Pair>
      <path d="M100 58L119 53L101 49Z" fill={brass}/>
      <path d="M44 79Q20 78 7 63Q9 79 24 88L10 93Q25 102 37 98L24 114Q39 115 54 99C92 101 108 78 105 53C104 35 82 32 76 51Q74 66 66 67Z" fill={ivory}/>
      <path d="M77 78C66 51 35 64 21 24C12 66 45 93 77 78Z" fill={lacquer}/>
      <path d="M30 46Q41 71 65 75M37 58Q47 64 58 66M40 89L28 91M65 99L60 108M73 98L70 108" fill="none" stroke="#b6793f" strokeWidth="2.6"/>
      <circle cx="96" cy="50" r="2.7" fill="#422114"/>
    </Pair>
    <path d="M120 35C113 28 102 24 106 15Q111 6 120 16Q129 6 134 15C138 24 127 28 120 35Z" fill={lacquer}/>
    <path d="M48 109Q91 118 120 103Q149 118 192 109" stroke="#a1602e" strokeWidth="3" fill="none"/>
    <path d="M120 107Q104 95 91 99Q96 113 120 107Q104 127 91 121Q96 109 120 107Q136 95 149 99Q144 113 120 107Q136 127 149 121Q144 109 120 107Z" fill={brass}/>
    <circle cx="120" cy="107" r="6" fill={lacquer}/>
  </>;
}

function Relief({ chapter, ...metal }: Materials & { chapter: IllustratedChapter }) {
  const { brass, lacquer, ivory } = metal;
  switch (chapter) {
    case "WELCOME": return <Doves {...metal}/>;
    case "COUNTDOWN": return <Hourglass {...metal}/>;
    case "TIMELINE": return <Samovar {...metal}/>;
    case "GALLERY": return <>
      <path d="M87 39Q89 25 103 26L120 15L137 26Q151 25 153 39Z" fill={brass}/>
      <rect x="53" y="32" width="134" height="91" rx="5" fill={lacquer}/>
      <path d="M59 38H181V117H59Z" fill={brass}/>
      <path d="M67 46H173V109H67Z" fill={ivory}/>
      <circle cx="145" cy="65" r="12" fill={brass} stroke="none"/>
      <path d="M67 102L104 64L127 87L143 78L173 103V109H67Z" fill={lacquer}/>
      <path d="M69 104L104 74L132 102M124 97L142 87L163 104" fill="none" stroke="#ffc075" strokeWidth="3"/>
    </>;
    case "DRESS_CODE": return <>
      <path d="M94 20L105 15Q120 39 135 15L146 20L174 54L156 68L143 51L141 64L166 121Q120 135 74 121L99 64L97 51L84 68L66 54Z" fill={ivory}/>
      <path d="M94 20L103 16Q107 38 120 45Q133 38 137 16L146 20L141 64L166 121Q120 135 74 121L99 64Z" fill={lacquer}/>
      <path d="M100 69L83 116M140 69L157 116M109 69L103 119M131 69L137 119" stroke="#741916" strokeWidth="3"/>
      <path d="M71 51L84 60M169 51L156 60M80 114Q120 126 160 114" fill="none" stroke="#d89c50" strokeWidth="4"/>
      <path d="M98 60H142V68H98ZM115 45H125V58H115Z" fill={brass}/>
    </>;
    case "MAP": return <>
      <path d="M34 66L120 18L206 66V121H34Z" fill={lacquer}/>
      <path d="M15 67L120 7L225 67L220 76L120 21L20 76ZM24 119H216V128H24Z" fill={brass}/>
      <path d="M40 67H200M40 73H200M40 109H200" stroke="#ecb564" strokeWidth="3"/>
      <Pair>
        <path d="M50 114V82Q71 65 92 82V114Z" fill={ivory}/>
        <path d="M55 111V85H87V111Z" fill="#734132"/>
        <path d="M71 86V110M55 96H87" stroke="#ffdea1" strokeWidth="3"/>
      </Pair>
      <path d="M101 119V83Q120 57 139 83V119Z" fill={brass}/>
      <path d="M109 119V85Q120 67 131 85V119Z" fill="#622418"/>
      <circle cx="120" cy="48" r="14" fill={ivory}/>
      <path d="M120 36V60M108 48H132" stroke="#9b5631" strokeWidth="3"/>
    </>;
    case "TRANSFER": return <>
      <path d="M78 40Q120 6 162 40L178 91H62Z" fill={lacquer}/>
      <path d="M80 39H160L170 79H70Z" fill={ivory}/>
      <path d="M94 40L87 77M146 40L153 77M120 40V77" stroke="#813928" strokeWidth="4"/>
      <path d="M50 74L75 79H165L190 74L181 99H59Z" fill={lacquer}/>
      <path d="M48 73Q62 75 84 75H155Q176 75 192 73M95 92H145" fill="none" stroke="#f8ce81" strokeWidth="3"/>
      <path d="M68 33Q120 1 172 33L162 39H78Z" fill={brass}/>
      <Pair>
        <circle cx="80" cy="106" r="23" fill={brass}/><circle cx="80" cy="106" r="16" fill={lacquer}/>
        <path d="M80 89V123M63 106H97M68 94L92 118M68 118L92 94" stroke="#f3c177" strokeWidth="2.6"/>
        <circle cx="80" cy="106" r="6" fill={brass}/>
      </Pair>
    </>;
    case "WISHLIST": return <>
      <path d="M53 67Q53 22 85 22H155Q187 22 187 67V113L179 122H61L53 113Z" fill={lacquer}/>
      <path d="M57 63Q57 28 84 28H156Q183 28 183 63Z" fill={ivory}/>
      <path d="M53 59H187V70H53ZM57 108H183V117H57ZM74 69H86V108H74ZM154 69H166V108H154Z" fill={brass}/>
      <path d="M75 61Q75 37 87 24H98Q87 44 87 61ZM165 61Q165 37 153 24H142Q153 44 153 61Z" fill={brass}/>
      <path d="M104 60H136V83L120 96L104 83Z" fill={brass}/>
      <path d="M116 77A6 6 0 1 1 124 77L125 84H115Z" fill="#421511"/>
    </>;
    case "COORDINATOR": return <>
      <circle cx="120" cy="25" r="13" fill={brass}/>
      <circle cx="120" cy="25" r="6" fill={lacquer}/>
      <circle cx="120" cy="114" r="14" fill={lacquer}/>
      <path d="M61 111C95 93 62 34 120 31C178 34 145 93 179 111Z" fill={brass}/>
      <path d="M81 96H159L167 106H73ZM92 48Q120 53 148 48L151 58Q120 64 89 58Z" fill={lacquer}/>
      <rect x="59" y="105" width="122" height="10" rx="5" fill={brass}/>
      <path d="M120 68L130 78L120 88L110 78Z" fill={ivory}/>
    </>;
    case "FAQ": return <>
      <path d="M46 41H194V116Q153 111 120 126Q87 111 46 116Z" fill={lacquer}/>
      <Pair>
        <path d="M54 33Q90 26 120 43V117Q91 101 54 108Z" fill={ivory}/>
        <path d="M63 50Q89 46 111 57M63 63Q89 59 111 70M63 76Q89 72 111 83M63 89Q89 85 111 96" fill="none" stroke="#a56740" strokeWidth="3"/>
      </Pair>
      <path d="M106 36L117 41V89L111 82L106 85Z" fill={lacquer}/>
    </>;
    case "RSVP": return <>
      <path d="M55 52L120 13L185 52V118H55Z" fill={brass}/>
      <path d="M70 35H170V98H70Z" fill={ivory}/>
      <path d="M82 49H158M82 60H148" stroke="#b88548" strokeWidth="3"/>
      <path d="M55 52L120 89L185 52V118H55Z" fill={ivory}/>
      <path d="M55 118L120 78L185 118Z" fill={ivory}/>
      <circle cx="120" cy="85" r="20" fill={lacquer}/>
      <path d="M120 97Q101 84 111 79Q116 76 120 81Q124 76 129 79Q139 84 120 97Z" fill={brass}/>
    </>;
    case "POST_WEDDING": return <>
      <path d="M120 122V60M120 110Q77 113 70 86Q104 85 120 110ZM120 99Q136 74 170 75Q163 102 120 99Z" fill={brass} strokeWidth="3"/>
      <path d="M120 71Q82 90 72 63Q65 44 97 50Q77 16 104 22L120 39L136 22Q163 16 143 50Q175 44 168 63Q158 90 120 71Z" fill={lacquer}/>
      <circle cx="120" cy="58" r="14" fill={brass}/>
    </>;
  }
}

export function FolkEmblem({ chapter }: { chapter: IllustratedChapter }) {
  const id = useId();
  const metal = { brass:`url(#${id}-brass)`, lacquer:`url(#${id}-red)`, ivory:`url(#${id}-enamel)` };
  const full = chapter === "TIMELINE" || chapter === "WELCOME" || chapter === "MAP";
  return <figure className={s.engraving} data-emblem={chapter} data-folk-emblem={chapter} aria-hidden="true">
    <svg viewBox="0 0 240 146" width="240" height="146" focusable="false" strokeLinecap="round" strokeLinejoin="round">
      <defs>
        <linearGradient id={id + "-brass"}>
          <stop stopColor="#985526"/><stop offset=".18" stopColor="#ffd783"/><stop offset=".3" stopColor="#fff1bd"/>
          <stop offset=".54" stopColor="#dfa154"/><stop offset=".78" stopColor="#a65423"/><stop offset="1" stopColor="#f4b859"/>
        </linearGradient>
        <radialGradient id={id + "-red"} cx=".37" cy=".2" r=".86">
          <stop stopColor="#ed5b34"/><stop offset=".54" stopColor="#b7241d"/><stop offset="1" stopColor="#6d1817"/>
        </radialGradient>
        <linearGradient id={id + "-enamel"} x2=".95" y2=".23">
          <stop stopColor="#d39960"/><stop offset=".26" stopColor="#fffef0"/><stop offset=".73" stopColor="#f8eaca"/>
          <stop offset="1" stopColor="#c68448"/>
        </linearGradient>
      </defs>
      {!full && <Pair>
        <path d="M55 116C24 96 18 68 29 44L35 36M29 44L24 28M29 44L20 42" fill="none" stroke="#9d5a2c" strokeWidth="3"/>
        <path d="M25 67Q34 43 44 44Q46 57 25 67ZM30 87Q42 86 47 67Q34 67 30 87ZM42 107Q19 108 13 92Q31 91 42 107ZM24 80Q7 74 7 56Q24 62 24 80Z"
          fill={metal.brass} stroke="#9e5323" strokeWidth="1.4"/>
        <g fill={chapter === "WISHLIST" ? metal.ivory : metal.lacquer}>
          <circle cx="21" cy="42" r="7"/><circle cx="35" cy="36" r="6"/><circle cx="24" cy="28" r="5"/>
        </g>
      </Pair>}
      <g stroke="#682611" strokeWidth="2" style={{filter:"drop-shadow(0 3px 1.8px #2c0f0b52)"}}>
        <Relief chapter={chapter} {...metal}/>
      </g>
    </svg>
  </figure>;
}

import { useId } from "react";
import s from "./folk-edition.module.css";

const cuts = {
  WELCOME: {
    body:"M18 45Q34 46 45 63Q60 37 81 39Q79 30 88 23Q100 19 107 29L119 32L105 37Q100 64 77 76Q50 91 35 108L39 91L22 101L28 84L8 85L21 72L8 68L29 65ZM222 45Q206 46 195 63Q180 37 159 39Q161 30 152 23Q140 19 133 29L121 32L135 37Q140 64 163 76Q190 91 205 108L201 91L218 101L212 84L232 85L219 72L232 68L211 65Z",
    lines:"M49 66Q62 47 83 44Q77 62 57 70M191 66Q178 47 157 44Q163 62 183 70M91 31h2m56 0h-2M87 85Q111 71 120 90Q129 71 153 85M107 93l-11 13m37-13l11 13M120 20v17m-9-9h18",
  },
  GALLERY: {
    body:"M48 22h144v91H48zM56 30v75h128V30Z M79 98l27-37 18 21 16-14 22 30z",
    lines:"M38 40l12 12m-12 0l12-12M190 40l12 12m-12 0l12-12M41 102l10 10M189 112l10-10M66 39h108v57H66zm8 52l28-38 10 13m12 16l17-18 25 27M152 53a10 10 0 1 1-20 0a10 10 0 1 1 20 0ZM87 18q18-17 33 0q15-17 33 0",
  },
  COUNTDOWN: {
    body:"M78 20h84v10H78zM78 108h84v10H78zM94 41h52q-3 15-26 27Q97 57 94 41ZM96 103q4-14 24-19q20 5 24 19z",
    lines:"M89 29v15q0 12 23 25q-23 13-23 25v14m62-79v15q0 12-23 25q23 13 23 25v14M99 23v4m13-4v4m15-4v4m13-4v4M112 74h16M120 75v8M63 40l-8 9 8 9 8-9zm114 0 8 9-8 9-8-9z",
  },
  TIMELINE: {
    body:"M107 33q-37 13-37 38t49 30t49-30t-37-38zM96 98h46l12 13H84zM99 29h42v8H99zM111 15h18v13h-18zM167 64q27-5 24 11l-20 1z",
    lines:"M110 38Q82 52 82 72q0 19 36 22M119 39q-19 18-19 44m28-45q22 15 22 40M138 39q24 10 24 29M73 56Q38 37 44 66q4 15 22 19M164 55q36-29 34-1M59 103h28v13H59zM169 103h29v13h-29zM54 116h50m56 0h45m-9-49q10-2 12 5m-88-61q20-11 27 1",
  },
  DRESS_CODE: {
    body:"M92 21l17-7 11 10 11-10 17 7 28 31-20 14-13-15-2 15 21 49H79l21-49-3-15-13 15-20-14z",
    lines:"M107 19l13 22 13-22m-13 22v21M104 60h32m-31 6h30m-34 10l-18 36m55-37l18 37M75 48l15 11m60 0l15-11M91 103h58M97 96l6-14 6 14 11-17 11 17 6-14 6 14M107 39l4 4-4 4-4-4zm26 0 4 4-4 4-4-4z",
  },
  MAP: {
    body:"M22 69l96-49 90 49h-18v39H43V69zM48 75v22h37V75zm44 0v22h37V75zm51-1v34h25V74zM106 47l12-10 12 10-12 10z",
    lines:"M19 66l99-52 96 53M32 65l86-43 82 43m-147 7h133M35 108h171M45 79h42m8 0h37M52 76v25m12-25v25m42-25v25m14-25v25M51 90h33m9 0h36m27-9v17M39 102h93m43 0h23M208 109v-18m10 22V89m9 26V93M205 98l24 7M15 111q19-7 29-4m-13 11h34m95 0h63",
  },
  TRANSFER: {
    body:"M29 70h113v19H29zM45 38h59l26 33H42zM166 64q20 4 34-28l11-8 8 23-19 11-6 28h-9l2-20-22 8-18 12-6-4z",
    lines:"M64 46h24l12 20H61zM47 95a14 14 0 1 1 28 0a14 14 0 1 1-28 0Zm56 0a14 14 0 1 1 28 0a14 14 0 1 1-28 0ZM61 84v22m-11-11h22m45-11v22m-11-11h22M141 81l25-5m30-13l9 23m-65 25h81",
  },
  WISHLIST: {
    body:"M44 60q2-36 37-41h78q35 4 37 41v40l-12 10H54l-10-10zM78 43h84v10H78zM108 60h24v27h-24z",
    lines:"M44 64h152M50 101h140M65 26v77m110-77v77M77 36v55m86-55v55M112 68q8-11 16 0q4 6-4 8v5h-8v-5q-8-2-4-8ZM76 80q12-25 23-4q-10 21-23 4Zm88 0q-12-25-23-4q10 21 23 4ZM87 73v14m66-14v14M57 114h127",
  },
  COORDINATOR: {
    body:"M104 28q0-12 16-12t16 12q26 7 28 30l4 23 14 13H58l14-13 4-23q2-23 28-30zM108 97h24q-2 13-12 13t-12-13z",
    lines:"M81 79q5-46 37-49q35 2 41 49M88 75q6-29 21-34M74 89h92M62 50l-15-8m19-8l-11-12m123 29l15-8m-19-9 10-12",
  },
  FAQ: {
    body:"M44 35q44-14 76 9q32-23 76-9v66q-39-10-76 10q-37-20-76-10z",
    lines:"M38 40v68q50-9 82 11q32-20 82-11V40M120 44v66M56 48q32-7 53 7m-53 4q32-7 53 7m-53 4q32-7 53 7m-53 4q32-7 53 7m-53 4q32-7 53 7m22-44q21-14 53-7m-53 18q21-14 53-7m-53 18q21-14 53-7m-53 18q21-14 53-7m-53 18q21-14 53-7",
  },
  RSVP: {
    body:"M58 48h124v59H58zM58 48l62-25 62 25-62 33zM115 73q-7-10-15-3q-8 9 20 27q28-18 20-27q-8-7-15 3l-5 4z",
    lines:"M63 52l37 23m40 0 37-23M61 102l38-25m42 0 38 25M61 45h118M70 39l50-22 51 22M91 88l-8 7m74-7 9 7M111 86q8 6 9 6q6-3 10-8",
  },
  POST_WEDDING: {
    body:"M104 52q-29-28-13-36q18-8 29 18q11-26 29-18q16 8-13 36q35-2 40 14q4 17-28 16q-13-2-28-14q-15 12-28 14q-32 1-28-16q5-16 40-14z",
    lines:"M120 68v48m0-14q-38-4-45-24q34 3 45 24Zm0-7q33-22 49-20q-12 22-49 20ZM120 51a8 8 0 1 1-16 0a8 8 0 1 1 16 0Zm16 0a8 8 0 1 1-16 0a8 8 0 1 1 16 0Z",
  },
};

export function FolkEmblem({ chapter }: { chapter: keyof typeof cuts }) {
  const id = useId();
  const cut = cuts[chapter];
  return <figure className={s.engraving} data-emblem={chapter} data-folk-emblem={chapter} aria-hidden="true">
    <svg viewBox="0 0 240 132" width="240" height="132" focusable="false">
      <defs>
        <pattern id={id} width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(30)">
          <path d="M0 0V4" stroke="currentColor" strokeWidth="1.25" opacity=".6"/>
        </pattern>
      </defs>
      <path d={cut.body} fill="currentColor" fillRule="evenodd" opacity=".14"/>
      <path d={cut.body} fill={`url(#${id})`} fillRule="evenodd" stroke="currentColor" strokeWidth="1.9" strokeLinejoin="round"/>
      <path d={cut.lines} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
      <path d="M28 52Q13 37 20 23q10 15 8 29Zm-4-18Q6 29 8 17q14 5 16 17ZM212 52q15-15 8-29q-10 15-8 29Zm4-18q18-5 16-17q-14 5-16 17Z" fill="currentColor" opacity=".75"/>
      <path d="M8 121h89m46 0h89m-104-6 7 6-7 6-8-6-8 6-7-6 7-6 8 6z" fill="none" stroke="currentColor" strokeWidth="1.25"/>
    </svg>
  </figure>;
}

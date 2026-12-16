import { monthGrid } from "./guest-flow";
import shared from "./experience.module.css";
import s from "./whisper-calendar.module.css";

type WhisperCalendarProps = {
  date: Date;
  stamp: string;
  month: string;
  week: readonly string[];
  title: string;
  clock: string;
  ceremonyLabel: string;
};

export function WhisperCalendar({ date, stamp, month, week, title, clock, ceremonyLabel }: WhisperCalendarProps) {
  const day = date.getUTCDate();
  return (
    <div className={s.calendar} data-whisper-calendar="" data-invitation-date={stamp} data-calendar-style="WHISPER">
      <time dateTime={stamp} className={shared.srOnly}>{title}</time>
      <div aria-hidden="true" data-month-grid="">
        <div className={s.month}>{month}</div>
        <div className={s.days}>
          {week.map((label, index) => <span className={s.weekday} key={index}>{label}</span>)}
          {monthGrid(date).map((value, index) => (
            <span key={index} data-selected-day={value === day ? stamp : undefined}>
              {value}
              {value === day && (
                <svg viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="1.25" focusable="false">
                  <path d="M37 39a20 20 0 1 1 5-7"/>
                  <path d="M32 43q10-6 13-16m-6 9q-2-5 1-9 2 5-1 9Zm-2 3q5-5 10-4-3 5-10 4Z"
                    strokeLinejoin="round" fill="currentColor"/>
                </svg>
              )}
            </span>
          ))}
        </div>
      </div>
      {clock && (
        <div className={s.ceremony}>
          <span>{ceremonyLabel}</span>{" "}<time dateTime={clock}>{clock}</time>
        </div>
      )}
    </div>
  );
}

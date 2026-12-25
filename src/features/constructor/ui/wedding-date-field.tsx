import { CalendarDays, Clock } from "lucide-react";
import { invitationDay } from "./theme/invitation-time";
import s from "./wedding-date-field.module.css";

const format = new Intl.DateTimeFormat("ru-RU", {
  day: "numeric", month: "long", year: "numeric", timeZone: "UTC",
});

type Props = {
  value: string;
  onChange: (value: string) => void;
  onFocus?: () => void;
  required?: boolean;
};

export function WeddingDateField({ value, onChange, onFocus, required }: Props) {
  const date = invitationDay(value);
  return (
    <span className={s.control}>
      <input type="date" name="weddingDate" max="9999-12-31" required={required}
        value={value} onFocus={onFocus} onChange={event => onChange(event.currentTarget.value)}/>
      <span data-wedding-date-value="" aria-hidden="true">
        {date ? format.format(date).replace(/\s*г\.$/, "") : "Выберите дату"}
        <CalendarDays size={18} strokeWidth={1.6}/>
      </span>
    </span>
  );
}

export function WeddingTimeField({ value, onChange, required }: Props) {
  return <span className={s.control}>
    <input type="time" name="ceremonyTime" required={required} value={value}
      onChange={event => onChange(event.currentTarget.value)}/>
    <span data-wedding-time-value="" aria-hidden="true">
      {value || "–:–"}<Clock size={18} strokeWidth={1.6}/>
    </span>
  </span>;
}

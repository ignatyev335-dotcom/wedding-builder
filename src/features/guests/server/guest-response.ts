import {
  alcoholPreferenceCodes,
  type AlcoholPreferenceCode,
  coupleAttendanceCodes,
  type CoupleAttendanceCode,
  guestTagCodes,
  languageCodes,
  type GuestTagCode,
  type GuestResponse,
  type GuestStatus,
  type TransportPreferenceCode,
} from "@/entities/wedding/model";
import { readAnswerHistory } from "@/features/guests/server/answer-history";
import { readPersonalLetter } from "@/features/guests/server/personal-letter";

type GuestRecord = {
  id: string;
  name: string;
  phone: string;
  status: GuestStatus;
  magicToken: string | null;
  inviteLanguage: string | null;
  foodPreference: string | null;
  partnerFoodPreference: string | null;
  alcoholPreferences: string;
  needsTransport: boolean;
  transportPreference: TransportPreferenceCode | null;
  hasPlusOne: boolean;
  plusOneName: string | null;
  musicRequest: string | null;
  isCouple: boolean;
  partnerName: string | null;
  salutation?: string | null;
  message?: string | null;
  attendanceChoice: string | null;
  tags: string;
  customAnswers: string;
  respondedAt: Date | null;
  createdAt: Date;
};

export function toGuestResponse(
  guest: GuestRecord,
  slug: string,
  origin = "",
  { includeLetter = false } = {},
): GuestResponse {
  let alcoholPreferences: AlcoholPreferenceCode[] = [];

  try {
    const parsed = JSON.parse(guest.alcoholPreferences) as string[];
    alcoholPreferences = parsed.filter(
      (value): value is AlcoholPreferenceCode =>
        alcoholPreferenceCodes.includes(value as AlcoholPreferenceCode),
    );
  } catch {
    alcoholPreferences = [];
  }

  const drinks = alcoholPreferences.join(", ");
  let tags: GuestTagCode[] = [];
  const { current, archived } = readAnswerHistory(guest.customAnswers);

  try {
    const parsed = JSON.parse(guest.tags) as string[];
    tags = parsed.filter((value): value is GuestTagCode =>
      guestTagCodes.includes(value as GuestTagCode),
    );
  } catch {
    tags = [];
  }

  return {
    id: guest.id,
    name: guest.name,
    phone: guest.phone,
    status: guest.status,
    inviteLanguage: languageCodes.find((code) => code === guest.inviteLanguage) ?? null,
    magicToken: guest.magicToken,
    invitationUrl: guest.magicToken
      ? `${origin}/wedding/${encodeURIComponent(slug)}?guest=${encodeURIComponent(guest.magicToken)}`
      : null,
    foodPreference: guest.foodPreference ?? "",
    partnerFoodPreference: guest.partnerFoodPreference ?? "",
    drinks,
    alcoholPreferences,
    needsTransport: guest.needsTransport,
    transportPreference:
      guest.transportPreference ?? (guest.needsTransport ? "TRANSFER" : null),
    hasPlusOne: guest.hasPlusOne,
    plusOneName: guest.plusOneName ?? "",
    musicRequest: guest.musicRequest ?? "",
    isCouple: guest.isCouple,
    partnerName: guest.partnerName ?? "",
    salutation: guest.salutation ?? null,
    // The builder and CSV export share this mapper. Only the owner API opts in.
    ...(includeLetter && { personalLetter: readPersonalLetter(guest.message ?? null) }),
    attendanceChoice: coupleAttendanceCodes.includes(
      guest.attendanceChoice as CoupleAttendanceCode,
    )
      ? (guest.attendanceChoice as CoupleAttendanceCode)
      : null,
    tags,
    customAnswers: Object.fromEntries(current.map(item => [item.id, item.value])),
    customAnswerDetails: [...current, ...archived.map(item => ({ ...item, archived: true }))],
    respondedAt: (guest.respondedAt ?? guest.createdAt).toISOString(),
  };
}

export function getRequestOrigin(request: Request) {
  return (
    process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, "") ??
    new URL(request.url).origin
  );
}

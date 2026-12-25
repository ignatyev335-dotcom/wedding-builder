import type { CrewTimingItem, EventIconCode, WeddingBuilderData } from "@/entities/wedding/model";
import { retimeCeremony } from "@/features/constructor/lib/ceremony-time";

export type ScheduleActions = {
  setCeremonyTime: (ceremonyTime: string) => void;
  addTimelineEvent: () => void;
  setProgramEventTime: (id: string, value: string) => void;
  setEventIcon: (id: string, icon?: EventIconCode) => void;
  updateTimelineEvent: (
    id: string,
    field: "time" | "title",
    value: string,
  ) => void;
  removeTimelineEvent: (id: string) => void;
  addCrewTiming: () => void;
  updateCrewTiming: (
    id: string,
    field: keyof Pick<
      CrewTimingItem,
      "time" | "description" | "contactPerson"
    >,
    value: string,
  ) => void;
  removeCrewTiming: (id: string) => void;
};

export function scheduleActions(set: (update: (state: WeddingBuilderData & { ceremonyBeforeClear: string | null }) => Partial<WeddingBuilderData & { ceremonyBeforeClear: string | null }>) => void): ScheduleActions {
  return {
    // A native time input can briefly emit "" between two valid values.
    // Retain the old comparison value without changing a manually timed event.
    setCeremonyTime: (ceremonyTime) => set((state) => {
      const previous = state.ceremonyTime || state.ceremonyBeforeClear || "";
      return {
        ceremonyTime,
        ceremonyBeforeClear: ceremonyTime ? null : previous,
        timelineEvents: retimeCeremony(state.timelineEvents, previous, ceremonyTime),
      };
    }),
    addTimelineEvent: () =>
      set((state) => ({
        timelineEvents: [
          ...state.timelineEvents,
          {
            id: crypto.randomUUID(),
            time: "19:00",
            title: "Новое событие",
          },
        ],
      })),
    setProgramEventTime: (id, value) =>
      set((state) => {
        if (!state.timelineEvents.some(event => event.id === id)) return state;
        const isCeremony = id === "ceremony" && /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(value);
        return {
          ...(isCeremony && { ceremonyTime: value, ceremonyBeforeClear: null }),
          timelineEvents: state.timelineEvents.map(event => event.id === id ? { ...event, time: value } : event),
        };
      }),
    setEventIcon: (id, icon) => set(state => ({
      timelineEvents: state.timelineEvents.map(event => event.id === id ? { ...event, icon } : event),
    })),
    updateTimelineEvent: (id, field, value) =>
      set((state) => ({
        timelineEvents: state.timelineEvents.map((event) =>
          event.id === id ? { ...event, [field]: value } : event,
        ),
      })),
    removeTimelineEvent: (id) =>
      set((state) => ({
        timelineEvents: state.timelineEvents.filter((event) => event.id !== id),
      })),
    addCrewTiming: () =>
      set((state) => ({
        crewTimings: [
          ...state.crewTimings,
          {
            id: crypto.randomUUID(),
            time: "12:00",
            description: "Новая задача",
            contactPerson: "Координатор",
          },
        ],
      })),
    updateCrewTiming: (id, field, value) =>
      set((state) => ({
        crewTimings: state.crewTimings.map((item) =>
          item.id === id ? { ...item, [field]: value } : item,
        ),
      })),
    removeCrewTiming: (id) =>
      set((state) => ({
        crewTimings: state.crewTimings.filter((item) => item.id !== id),
      })),
  };
}

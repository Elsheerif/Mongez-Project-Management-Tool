import { useQuery } from "@tanstack/react-query";
import calendarService from "../services/api/calendarService";

export function useCalendarPreferencesQuery() {
  return useQuery({
    queryKey: ["calendar", "preferences"],
    queryFn: () => calendarService.fetchCalendarPreferences(),
  });
}

export function useCalendarEventsQuery({
  from,
  to,
  spaceId,
  departmentId,
  boardId,
  holidayCountry,
  enabled = true,
}) {
  return useQuery({
    queryKey: ["calendar", "events", from, to, spaceId, departmentId, boardId, holidayCountry],
    queryFn: () =>
      calendarService.fetchCalendarEvents({
        from,
        to,
        spaceId,
        departmentId,
        boardId,
        holidayCountry,
      }),
    // Must have spaceId — otherwise the backend SpaceMemberGuard returns 403
    enabled: enabled && Boolean(from) && Boolean(to) && Boolean(spaceId),
    staleTime: 2 * 60 * 1000, // 2 minutes
  });
}


export function useGoogleCalendarStatusQuery(spaceId) {
  return useQuery({
    queryKey: ["calendar", "google-status", spaceId],
    queryFn: () => calendarService.getGoogleSyncStatus(spaceId),
    enabled: Boolean(spaceId),
  });
}

// Central place for plan rules so pricing/limits stay consistent across
// routes, sockets and the frontend pricing page copy.
export const PLAN_LIMITS = {
  free: {
    maxParticipants: 4,
    maxMeetingMinutes: 40,
    maxActiveMeetingsPerDay: 3,
    chatHistoryDays: 7,
  },
  premium: {
    maxParticipants: 50,
    maxMeetingMinutes: null, // unlimited
    maxActiveMeetingsPerDay: null, // unlimited
    chatHistoryDays: null, // unlimited
  },
};

export function limitsFor(plan) {
  return PLAN_LIMITS[plan] ?? PLAN_LIMITS.free;
}

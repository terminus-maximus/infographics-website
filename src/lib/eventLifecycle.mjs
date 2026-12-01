// Calendar dates are UTC, matching the site's published game calendar. No reset hour is inferred.
export function calendarDay(now = new Date()) { return now.toISOString().slice(0, 10); }
export function eventState(event, day = calendarDay()) {
  if (!event.startsOn || !event.endsOn) return 'undated';
  if (event.startsOn > event.endsOn) throw new Error('Event end precedes its start');
  return day < event.startsOn ? 'upcoming' : day > event.endsOn ? 'ended' : 'active';
}
export function currentSeason(seasons, day = calendarDay()) {
  const eligible = seasons.filter(s => s.status === 'Ready' && s.startDate <= day).sort((a,b) => b.startDate.localeCompare(a.startDate));
  if (!eligible.length) throw new Error(`No verified current Guild Raid season for ${day}`);
  return eligible[0];
}

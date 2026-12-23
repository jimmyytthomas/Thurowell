import {
  DEFAULT_SESSION_MINUTES,
  isSessionDurationMinutes,
  type SessionDurationMinutes,
} from '@/lib/breathPhases';

const LENGTH_KEY = 'thurowell_session_minutes';

/** The length this person chose last time on this device, or 5 minutes. */
export function getSavedLength(): SessionDurationMinutes {
  try {
    const saved = Number(localStorage.getItem(LENGTH_KEY));
    return isSessionDurationMinutes(saved) ? saved : DEFAULT_SESSION_MINUTES;
  } catch {
    return DEFAULT_SESSION_MINUTES;
  }
}

export function saveLength(minutes: SessionDurationMinutes): void {
  try {
    localStorage.setItem(LENGTH_KEY, String(minutes));
  } catch {
    // The choice still works for this session
  }
}

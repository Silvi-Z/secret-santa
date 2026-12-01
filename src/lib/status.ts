import type { ParticipantSummary } from './types'

/** A participant counts as "filled in" once they've added a gift or written their note. */
export function isComplete(p: ParticipantSummary): boolean {
  return p.item_count > 0 || Boolean(p.note?.trim())
}

/** Short Armenian label for the "done" status pill. */
export function completeLabel(p: ParticipantSummary): string {
  return p.item_count > 0 ? `Լրացված է · ${p.item_count} նվեր` : 'Լրացված է · հուշում'
}

/** Turns a database error into a sentence a student understands. */
export function friendlyDbError(message: string): string {
  if (message.includes("already approved")) return "This submission is already approved. Ask an admin to change it.";
  if (message.includes("Only admins")) return "Only admins can give final approval.";
  if (message.includes("rejection_needs_reason")) return "A rejection needs a reason.";
  if (message.includes("submissions_event_id_roll_no_key")) return "Another submission for this event already uses that roll number.";
  if (message.includes("does not belong to this event")) return "That team belongs to a different event.";
  return `Could not save: ${message}`;
}

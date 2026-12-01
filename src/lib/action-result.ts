/**
 * What every form action sends back to the page:
 *   ok       → did it work?
 *   message  → a sentence to show the user
 *   fieldErrors → optional errors under specific fields, e.g. { slug: "Already used" }
 */
export type ActionResult = {
  ok: boolean;
  message: string;
  fieldErrors?: Record<string, string>;
};

export const initialResult: ActionResult = { ok: false, message: "" };

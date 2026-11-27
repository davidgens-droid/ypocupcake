// Salad Bowl — the bowl's own word rules, mirrored from the database.
//
// The database stays the final authority on every entry (saladbowl_add_word in
// supabase/migrations/0026_saladbowl.sql). These mirrors only let the server
// routes know in advance what it would say, so the idea machine never offers a
// word the bowl would refuse and the word checker never pays for a model call
// on one. Keep them in step with saladbowl__clean, saladbowl__norm and
// saladbowl__word_error.

/** The longest entry the bowl keeps; anything longer is cut off there. */
export const WORD_LEN = 40

export type WordRuleError = "one_word" | "letter" | "every_word"

/**
 * An entry as the bowl stores it, mirroring saladbowl__clean(text, 40):
 * control characters become spaces, runs of whitespace become one space, the
 * ends are trimmed and the result is cut to 40 characters.
 */
export function cleanEntry(s: string): string {
  const flat = s
    .replace(/\p{Cc}/gu, " ")
    .replace(/\s+/g, " ")
    .trim()
  return Array.from(flat).slice(0, WORD_LEN).join("")
}

/**
 * Comparison form, mirroring saladbowl__norm: lower-case, no punctuation,
 * single spaces. Combining marks stay (the database keeps vowel signs), so
 * two words are never merged here that the bowl would keep apart.
 */
export function norm(s: string): string {
  return s
    .toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}\s]/gu, "")
    .replace(/\s+/g, " ")
    .trim()
}

/**
 * Does a word (in its comparison form) fit the host's word-shape rules?
 * Mirrors saladbowl__word_error, in the same order: null when it fits, else
 * the error code the bowl would answer with.
 */
export function wordRuleError(key: string, settings: Record<string, unknown>): WordRuleError | null {
  const letter = typeof settings.letter === "string" ? settings.letter : ""
  const multi = settings.multiWord !== false
  const every = settings.everyWord === true
  if (!multi && key.includes(" ")) return "one_word"
  if (letter !== "") {
    const first = (w: string) => (Array.from(w)[0] ?? "").toUpperCase()
    if (first(key) !== letter) return "letter"
    if (multi && every && key.split(" ").some((w) => w !== "" && first(w) !== letter)) return "every_word"
  }
  return null
}

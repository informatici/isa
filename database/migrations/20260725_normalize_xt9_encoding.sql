/*
 * Repair Italian dictionary entries that were UTF-8 encoded twice in the
 * legacy dump (for example, com'Ã¨ instead of com'è). The hex predicate limits
 * the update to the known mojibake signature and makes this migration
 * idempotent.
 */
UPDATE xt9_dictionary_it
SET word = CONVERT(BINARY CONVERT(word USING latin1) USING utf8)
WHERE HEX(word) LIKE '%C383C2%';

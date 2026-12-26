---
name: name-something
description: Find a name for a product, company, app, package, repository or feature with Namentum. Use when the user asks for name ideas, wants to rename something, or asks whether a name's domain or package is taken.
---

# Name something with Namentum

1. Read what the user wants to name. If you know the project, use what you know; ask only if it is unclear what the thing does.
2. Choose two short, concrete keywords: one for what it is, one for how it should feel. "steer horizon" works better than "governance continuity".
3. Call `suggest_names` with these keywords. Put a few plain words in `what_is_it`. Do this for two or three different keyword pairs.
4. Pick the five that fit best. Say why each fits, using the reason Namentum gives. Do not invent names and present them as Namentum's.
5. Call `check_names` for these five only, with the endings the user cares about. If they did not say, use com, ai, app and dev.
6. Show a short list: name, reason, which domains look free. Say that "looks free" must be confirmed at a registrar and that this is not a trademark check.

If the user likes one, call `suggest_names` again with its keyword and the names already shown in `exclude`.

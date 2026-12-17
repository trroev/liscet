# Passkey sign-in

Practitioners sign in with email and password or with Google. Liscet doesn't offer passkeys.

## Why this is out of scope

**Two sign-in methods are enough for v1.** Sign-up is a closed allowlist of known Practitioners (ADR 0004), and both methods work for them. Passkeys would add a third way in, not fix a problem.

**It's not a small add-on.** It needs a new dependency, a table and migration, a Settings section to add, rename and delete passkeys, changes to the sign-in form, and end-to-end tests with a virtual authenticator.

## When to revisit

Reconsider if Practitioners ask for it, or if sign-up opens to the public (revisiting ADR 0004). #188 has an agent-ready brief, written against better-auth 1.6, so check it against the current version first.

## Prior requests

- #188: "Passkey sign-in"

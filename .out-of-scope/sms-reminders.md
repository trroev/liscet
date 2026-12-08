# SMS reminders

Liscet sends renewal reminders by email only. It doesn't send SMS or text messages, and it doesn't collect phone numbers.

## Why this is out of scope

**It conflicts with the compliance posture.** ADR 0005 says to collect only what the product needs, and names phone numbers explicitly as something Liscet does not store. SMS can't work without one. Adding it means deliberately replacing that ADR, not filling a gap in the product.

**The cost is real and the payoff is small.** Sending SMS in the US requires 10DLC brand and campaign registration with the carriers, a per-message bill, recorded opt-in consent, and STOP/HELP handling. It also brings in a new subprocessor (for example, Twilio) that would hold Practitioner PII. v1 serves a closed allowlist of known Practitioners (ADR 0004) who already get every reminder by email, so SMS would duplicate a channel that works.

**It's awkward for the disclaimer.** Every surface that shows progress, renewal reminders included, has to carry the disclaimer that the Practitioner remains responsible for verifying compliance with their state board (ADR 0005). That fits poorly in a text message.

**It's not a small add-on.** Reminders are deduplicated per Practitioner, License, notification type and local date, with no notion of a channel. A second channel would change how reminders are deduplicated, not just add a sender.

## When to revisit

Reconsider if Practitioners actually ask for SMS, or if sign-up opens to the public (revisiting ADR 0004). Start with an ADR that replaces 0005's phone number rule. Only then design the channel, opt-in and dedupe changes.

## Prior requests

- #187: "SMS renewal reminders"

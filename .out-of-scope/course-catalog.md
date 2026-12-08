# Course catalog

Liscet has no shared catalog of Providers and their Courses to search and pick from. A Practitioner logs each Course by typing its details, optionally attaching the certificate.

## Why this is out of scope

**There is no data source.** No single public feed lists continuing-education courses across Providers, Approving Bodies and state boards. A catalog would have to be curated by hand and kept current as courses change, which is an ongoing editorial job. That's the same kind of admin-edited content the project dropped when it retired the north star (#161) and its "CMS-edited rules" idea.

**It breaks the ownership model.** Every domain row belongs to a Practitioner and cascades from `user.id`. A catalog would be the first shared, non-Practitioner-owned domain table, and it would need its own admin surface to maintain it.

**It pays off only at scale.** v1 serves a closed allowlist of known Practitioners (ADR 0004). With a handful of users, the same Course is rarely logged twice, so a shared catalog would mostly sit empty.

**The schema already moved away from it.** Courses used to carry a `source: 'manual' | 'catalog'` enum for this. It was dropped in #214 because every Course is logged by its Practitioner, so the column carried nothing.

If sign-up ever opens to the public (revisiting ADR 0004), this is worth reconsidering, together with where the catalog's data would come from.

A lighter alternative fits v1: autocomplete Provider and title from the Practitioner's *own* past Courses. It needs no shared data or new table, and it isn't covered by this rejection. It's tracked in #223.

## Prior requests

- #184: "Provider catalog: search and pick known courses"

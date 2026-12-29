# Rule Set verification against primary sources

Research for [#287](https://github.com/trroev/liscet/issues/287). All sources accessed 2026-12-29.

**This is research against public sources, not partner confirmation.** It does not change the status of any state doc. Each state's partner still has to sign off.

Checked: the four docs in [`docs/rule-sets/`](../rule-sets/README.md) and the Rule Sets in `packages/rules-engine/src/rule-sets` (all version 2).

**Coverage gap:** Mass.gov refused automated requests, so no Massachusetts Board page or policy was read. Massachusetts findings rest on the regulation as reproduced by Cornell's Legal Information Institute (LII) and on the statute. See [Sources not reached](#sources-not-reached).

## Summary

### Michigan human trafficking

**The encoded value is right: 2 hours are owed every Renewal Cycle.** R 338.2961(4):

> "At least 2 of the 45 continuing education contact hours in each renewal period must be in human trafficking."

The confusion comes from a second, separate rule. R 338.2929(1) says a licensee "shall have completed training in identifying victims of human trafficking". It sets content standards but no hour count, and LARA calls it "a one-time training that is separate from Continuing Education". Moving the 2 hours to `specialRequirements` as one-time would be wrong.

### Contradictions and omissions, by impact

| # | State | Finding | Effect on a Practitioner |
| --- | --- | --- | --- |
| 1 | MI | **Omitted:** implicit bias training, 1 hour per year of the license cycle, so 3 hours per cycle. | Can be shown as complete while 3 hours short. |
| 2 | CA | **Omitted:** 7-hour HIV/AIDS course in a new licensee's first renewal period. | A new LCSW can be shown as complete without it. |
| 3 | CA | **Contradicted (encoding):** the suicide-risk and telehealth gate picks the wrong people. | Newer licensees who proved it at application are told they owe it. Older licensees never see it, but their first renewal after each trigger date should already have passed, so few are affected today. |
| 4 | CT | **Omitted:** first-time renewals are exempt from CE. The veterans note is contradicted for the same reason. | A new licensee is told they owe 15 hours, including veterans and cultural competency, when they owe none. |
| 5 | MA | **Contradicted:** the regulation makes domestic and sexual violence training one-time. The Rule Set requires 2 hours every cycle. | Likely told to repeat training already completed. |
| 6 | MA | **Omitted:** first-period proration (75%, 50%, 25% or 0%) and an exemption for state, county and municipal social workers. | Told they owe 30 hours when they may owe fewer or none. |
| 7 | MA | **Ambiguous:** the 10 clinical and 3 ethics hours are not in 258 CMR 31.00, and no primary source for them could be read. | If unsupported, progress is blocked by minimums that don't exist. |
| 8 | CA | **Rule change on 2027-01-01:** new creditable activities with 6-hour caps, and "law and ethics" becomes "California law and ethics". | Totals and the main minimum are unchanged. |
| 9 | MI | **Contradicted (informational):** retention is fixed at 5 years (6 for implicit bias), and renewal is not always April 30. | Could discard records too early. |

### Multi-cycle credit is lost at renewal

This is an engine finding, from reading the code rather than running it. It affects CA and CT now, and MA if item 5 is fixed.

`evaluateCourse` returns `null` for any Course completed before the current cycle when `carryOverMaxHours` is `null`. Editing a License's expiry re-evaluates every Course, and `recredit` deletes credits no longer earned. So a one-time or six-year requirement met in an earlier cycle shows as unmet again after renewal.

That conflicts with BBS guidance. A one-time course taken before the renewal period "will count toward your one-time coursework requirement but will NOT count toward your overall 36 hours" ([BBS brochure](https://www.bbs.ca.gov/pdf/publications/ceinfo_brochure.pdf), section B).

## Encoded values versus docs

Every encoded number, category, format list and cap matches its doc. Three differences are in meaning or wording:

- **CA special requirements.** The doc says "licensees who renew/reactivate after" the trigger date. The engine compares `effectiveFrom` with `reactivationDate ?? issuedAt`, so it tests when the License was issued, not when it renews. A License issued in 2015 and never reactivated is never shown either requirement. `ca-lcsw.test.ts` asserts this behavior.
- **CT veterans.** The doc gives a first-renewal rule, then every 6 years. The Rule Set encodes only `{ everyMonths: 72 }`, anchored to the issue date.
- **Test titles.** All four Rule Set tests say "matches the partner-confirmed … requirements", but all four docs are still pending.

## California LCSW

| Field | Current value | Finding | Evidence |
| --- | --- | --- | --- |
| Cycle | 24 months, from the day after the prior expiry | Verified | "the two-year period that spans from the first day after your license's issue date or prior expiration date" ([brochure][ca-brochure], A). |
| Total hours | 36 | Verified | "not less than 36 hours" (B&P Code 4996.22(a)(1)); 16 CCR 1887.3(a) ([BBS law book][ca-laws]). Also applies to first renewals since 2023-07-01 ([BBS summary][ca-2023]). |
| Accepted formats | live, home-study, in-person | Verified | "all CE may be taken online" ([BBS summary][ca-2023], p. 3). |
| Law and ethics | 6 per cycle | Verified | "a minimum of six (6) hours ... for each renewal period" (16 CCR 1887.3(c)). A supervisor-training law and ethics course does not count toward the 6. |
| Format constraints | None | Verified | None in 1887.3 or the brochure. Caps by *activity* do exist; see below. |
| Approving-body caps | None | Verified | None in 1887.3. Courses must still come from an accepted provider (1887.4.3). |
| Suicide risk: hours, recurrence | 6, one-time | Verified | "As a one-time requirement ... a minimum of six hours of coursework or applied experience under supervision" (B&P Code 4996.27(b)). |
| Suicide risk: trigger | `effectiveFrom: 2021-01-01` | **Contradicted (encoding)** | Owed "prior to the time of their first renewal after January 1, 2021", or on reactivation. The doc is right. Applicants since that date prove it at application (4996.27(a)). |
| Telehealth: hours, recurrence | 3, one-time | Verified | "a minimum of three hours ... which shall include law and ethics related to telehealth" (B&P Code 4996.27.1(b)). |
| Telehealth: trigger | `effectiveFrom: 2023-07-01` | **Contradicted (encoding)** | Owed "before the time of their first renewal after July 1, 2023", or on reactivation. The doc is right. |
| Carry-over | None | Verified | "Courses may be credited to only one renewal period" ([brochure][ca-brochure], A). |
| Record retention | 2 years | Verified | "at least two (2) years from the date of license renewal for which the course was completed" (16 CCR 1887.12(a)). |

### Omitted: California

| Requirement | Source | Fits `RuleSet`? |
| --- | --- | --- |
| HIV/AIDS course, 7 hours, one-time, in the first renewal period. | 16 CCR 1887.3(b). The [BBS chart][ca-chart] (rev. 05/2026) lists it for LCSWs under "Required for a NEW Licensee's FIRST Renewal Only". | Partly. Hours and one-time fit with a new `SubjectCategory`. "First renewal only" does not. |
| Teaching credit capped at 18 hours per cycle. | 16 CCR 1887.3(e) | No. There are no activity types. |
| Some activities, such as BBS case review, count only toward law and ethics. | 16 CCR 1887.3(g)-(i), (k) | No |
| The same course can't be claimed twice in a cycle. | 16 CCR 1887.3(d) | No |
| Supervisors: 6 hours of supervision professional development per cycle. | 16 CCR 1871(c) ([law book][ca-laws]); [brochure][ca-brochure], FAQ 3 | No. Depends on the Practitioner's role. |
| Spousal or partner abuse course, 7 hours, one-time, for those who began graduate study before 2004. | B&P Code 4996.22(a)(2) | No. Depends on education date. Probably met long ago. |
| Exemption for inactive or retired licenses. Temporary waivers still require the 6 law and ethics hours. | 16 CCR 1887.2 | No |

### Change effective 2027-01-01

The Office of Administrative Law approved BBS's "Continuing Education; Exams; Renewals" package on 2026-10-29: "This regulatory action becomes effective on 1/1/2027" ([notice and adopted text][ca-noa]). For LCSWs:

- The 36-hour total, 6 law and ethics hours, 7-hour HIV/AIDS course and 2-year retention stay.
- The 6 hours must be in "California law and ethics", now defined in 1887.3(a).
- Attending BBS board meetings earns up to 6 hours per cycle, and supervising associates or trainees up to 6. Neither counts toward law and ethics.
- Subsections of 1887.3 are relettered, so later citations will differ from the table above.

AB 1598 (2026) was reportedly chaptered. The version BBS reviewed in May 2026 changed CE wording for *associate* registrants. The chaptered text was not read.

## Massachusetts LICSW

Regulation text is from LII, which shows 258 CMR 31.00 as last amended 2017-12-29. LII is a reproduction, not the official edition.

| Field | Current value | Finding | Evidence |
| --- | --- | --- | --- |
| Cycle | 24 months, keyed to birthday | Verified, except the first period | Renewal is every two years on the birthday. The original license runs "a minimum period of 24 months" and expires on the next birthday, so it can last almost 36 months ([258 CMR 9.08][ma-908]). |
| Total hours | 30 | Verified | "(LICSWs) - 30 continuing education hours" ([258 CMR 31.03(1)(a)][ma-3103]). |
| Accepted formats | live, home-study, in-person | Ambiguous | [258 CMR 31.04][ma-3104] sets no delivery-format limit but does not list formats. Board guidance not read. |
| Clinical | 10 | **Ambiguous** | Not in 258 CMR 31.03 or 31.04. No primary source found. |
| Ethics | 3 | **Ambiguous** | Not in 31.03 or 31.04, which list ethics only as acceptable content. No primary source found. |
| Anti-racism | 2 | Ambiguous, likely correct | A search extract of the Board's [policy PDF][ma-policy] gives 2 hours per licensing cycle, effective 2021-09-28. The document itself was not opened. |
| Anti-discrimination | 1 | Ambiguous, likely correct | Same extract and same limit. |
| Domestic and sexual violence: cadence | Every cycle | **Contradicted** | A renewing licensee "who has previously completed a program or course approved by the Board shall not be required to participate in a subsequent program", unless the Board requires it ([258 CMR 31.03(4)(b)][ma-3103]). |
| Domestic and sexual violence: hours | 2 | Ambiguous | The regulation says "at least one" training and gives no hours. [M.G.L. c. 112, s. 264][ma-264] requires the training. The 2-hour figure appeared only in secondary sources. |
| Format constraints | None | Ambiguous | None in the regulation. Board guidance not read. |
| Approving-body cap | 25% from APA, NBCC, NHA, ANCC, ACCME | Verified | "up to 25% of continuing education credit in courses that have been approved by the following organizations", naming the same five ([258 CMR 31.04(5)][ma-3104]). |
| Special requirements | None | **Contradicted** | The domestic and sexual violence training belongs here, per 31.03(4)(b). |
| Carry-over | None | Verified by implication | Hours must be completed "during each licensure period" (31.03(1)). No carry-over provision exists. |
| Record retention | 2 cycles (4 years) | Verified | "not less than two consecutive licensure periods, inclusive of the licensure period during which the course ... was completed" ([258 CMR 31.05(1)][ma-3105]). |

### Omitted: Massachusetts

| Requirement | Source | Fits `RuleSet`? |
| --- | --- | --- |
| First-period proration: licensed in the first quarter of the period, 75%; second, 50%; third, 25%; last, none. For 30 hours: 22.5, 15, 7.5, 0. | 258 CMR 31.03(3) | No. `totalHours` is fixed. |
| Exemption for those working exclusively as state, county or municipal social workers. | 258 CMR 31.03(2); [M.G.L. c. 112, s. 136][ma-136] | No. Depends on employment. |
| At least 75% of credit from recognized entities (ASWB, NASW, CSWE schools and others). | 258 CMR 31.04(2), (5) | Partly. The 25% cap covers the five named bodies, not a Course with no recognized approval. |
| Individually approved activities, such as publishing or presenting, capped at 50% of required hours. | 258 CMR 31.04(4)(e) | No |

## Michigan LMSW-C

Rule text is from the state's own [Social Work General Rules PDF][mi-rules]. Part 5's last amendment took effect 2022-04-25 ([LII note][mi-2961]).

| Field | Current value | Finding | Evidence |
| --- | --- | --- | --- |
| Cycle length | 36 months | Verified | "Renewal Cycle: 3 years" ([LARA guide][mi-guide]); R 338.2961(1). |
| Renewal date | "licenses renew by April 30" | **Contradicted** | The current guide says "Full licenses are valid for three years from the date of issuance". The April 30 date is in an older [LARA brochure][mi-brochure] (rev. 1/2020). Not encoded, so progress is unaffected. |
| Total hours | 45 | Verified | "not less than 45 continuing education contact hours" (R 338.2961(1)). |
| Accepted formats | live, home-study, in-person | Verified | Half live; the rest "in any other approved format" (R 338.2963(1)). |
| Ethics | 5 | Verified | "At least 5 of the 45" (R 338.2961(2)). |
| Pain and symptom management | 2 | Verified | "At least 2 of the 45" (R 338.2961(3)). |
| Human trafficking | 2 per cycle | Verified | "At least 2 of the 45 ... in each renewal period" (R 338.2961(4)). |
| Format constraint | At least 22.5 hours live or in-person | Verified; LARA's wording is narrower | The rule says "in person or using a format that permits live, synchronous contact" (R 338.2963(1)). The guide says "completed in person using live, synchronous contact". The rule controls and allows live online. |
| Approving-body caps | None | Verified | None for attended courses. Other activities are capped; see below. |
| Special requirements | None | **Contradicted** | R 338.2929 requires the separate one-time trafficking training. |
| Carry-over | None | Verified | Hours "may not be carried forward to the next renewal cycle" (R 338.2963(2)). |
| Record retention | "does not fix a single retention window" | **Contradicted** | "5 years from the date of applying for license renewal" (R 338.2961(5)). Implicit bias records: 6 years (R 338.7004(6)). The 2020 brochure's 4 years is out of date. |

### Omitted: Michigan

| Requirement | Source | Fits `RuleSet`? |
| --- | --- | --- |
| **Implicit bias: 3 hours per 3-year cycle.** "a minimum of 1 hour of implicit bias training for each year of the applicant's license or registration cycle". Applies to social workers. May be asynchronous, may count toward the 45 hours, and can't be carried forward. | [R 338.7004(2)-(5)][mi-7004] (last amended 2024-05-16), required for renewal by R 338.2961(1). [LARA FAQ][mi-ib] names social workers: "not a 'one time' training". | Yes, as a `categoryMinimum` of 3 with a new `SubjectCategory`. |
| One-time training in identifying trafficking victims, with no hour count. | R 338.2929; [LARA summary][mi-ht] | No. `SpecialRequirement` needs `minHours`. New licensees complete it before licensure. |
| Presenting capped at 15 hours per cycle, publishing at 10. | R 338.2963(4)(d), (e) | No |
| The same course can't be credited twice in a cycle. | R 338.2963(3) | No |
| Courses must come from ASWB, NASW, an approved school or another state's social work board. | R 338.2963(4) | No |

**First renewal:** no proration found. R 338.2961(1) applies to someone "licensed for the 3-year period immediately preceding the expiration date", so by its words it does not reach a shorter first license. LARA now issues full three-year licenses, so this should be rare.

**Pending:** two House bills on implicit bias conflict. [HB 4915][mi-4915] would rescind R 338.7004; it passed the House on 2025-12-11 and was referred to a Senate committee on 2025-12-16, the last action shown. [HB 6407][mi-6407], introduced 2026-09-24 and in a House committee, would put the training in statute. The requirement stands today, but check HB 4915 before encoding it. No pending change to the social work CE rules was found.

## Connecticut LICSW

The statute is [Conn. Gen. Stat. 20-195u][ct-statute], last amended by P.A. 23-31. The [2026 Supplement][ct-supp] has no change to it, and the legislature's [June 2026 health professions report][ct-olr] lists no social worker CE change.

| Field | Current value | Finding | Evidence |
| --- | --- | --- | --- |
| Cycle | 12 months | Verified | "the twelve-month period for which a license has been renewed" (20-195u(a)). Renewal is in the birth month ([19a-88(e)(1)][ct-19a88]). |
| Total hours | 15 | Verified, except the first renewal | "a minimum of fifteen hours ... during each registration period" (20-195u(a)). |
| Accepted formats | live, home-study, in-person | Verified | The statute covers in-person, synchronous online, asynchronous online, distance learning and home study. |
| Cultural competency | 1 per cycle | Verified | "not less than one contact hour ... each registration period" (20-195u(b)). |
| Format constraint | At most 10 home-study | Verified | At least 5 hours in person or synchronous, at most 10 asynchronous (20-195u(a)). With a 15-hour total, the encoded cap enforces both. |
| Approving-body caps | None | Verified | None in 20-195u. |
| Veterans: hours, 6-year recurrence | 2, every 72 months | Verified | "not less than two contact hours ... not less than once every six years thereafter" (20-195u(b)). |
| Veterans: first due | "the first renewal period after licensure" | **Contradicted** | Due in "the first renewal period *in which continuing education is required*" (20-195u(b), emphasis added). First-time renewals are exempt, so that is the next period. |
| Carry-over | None | Verified by implication | Hours are owed "during each registration period". No carry-over provision exists. |
| Record retention | 3 years | Verified | "a minimum of three years following the license renewal date for which the activity satisfies" the requirement (20-195u(c)). |

### Omitted: Connecticut

| Requirement | Source | Fits `RuleSet`? |
| --- | --- | --- |
| **First renewal is exempt.** "A licensee applying for the first time for license renewal ... shall be exempt from the continuing education requirements". | 20-195u(e); [DPH page][ct-dph] | No |
| 7 hours within 6 months of returning to practice after a waiver. | 20-195u(f) | No |
| 7 hours in the year before applying to reinstate a void license. | 20-195u(g) | No |
| Holders of a school social work educator certificate may substitute professional development hours. | 20-195u(d) | No |
| Courses must be offered or approved by ASWB, NASW or a CSWE-accredited school. | 20-195u(b). **The sources disagree:** DPH adds "or other nationally recognized organization", which the statute does not. | No |

## What the `RuleSet` type can't express

In rough order of value:

1. **First-renewal rules:** an exemption (CT), proration (MA) and a requirement owed only at first renewal (CA HIV/AIDS).
2. **A trigger based on renewal date:** "first renewal after date X, unless already proven at licensure" (CA suicide risk and telehealth). `effectiveFrom` is compared with the issue or reactivation date.
3. **Credit for one-time and multi-year requirements from earlier cycles** (CA, CT, MA). This is mainly an evaluator change.
4. **A requirement with no hour count** (MI trafficking identification, MA domestic and sexual violence).
5. **Practitioner-specific exemptions and duties** (MA government employees, CA supervisors).
6. **Caps by activity type** (CA teaching, MI presenting and publishing, MA individual activities).
7. **An approved-provider requirement**, rather than only a cap on named bodies (all four).
8. **No repeat credit for the same course within a cycle** (CA, MI).

Michigan implicit bias needs only a new `SubjectCategory`.

## Remaining questions for partners

**California**

- Does BBS still expect the 7-hour HIV/AIDS course of every new LCSW, including those who covered it in their degree?

**Massachusetts**

- Does the Board require 10 clinical and 3 ethics hours? If so, where is that written?
- Is domestic and sexual violence training one-time in practice, and is it 2 hours?
- Are 2 anti-racism and 1 anti-discrimination hours still required every cycle?
- How does the Board prorate the first period? The regulation counts "quarters" of a period that it also defines as starting at initial licensure.
- Does the Board limit home-study or online hours?

**Michigan**

- Can one course satisfy both the one-time identification training and that cycle's 2 trafficking hours? The rules don't say.
- Do any existing LMSW licenses still expire on April 30?

**Connecticut**

- Does DPH accept courses approved by a "nationally recognized organization" outside the statute's list?

## Sources not reached

| Source | What happened | Effect |
| --- | --- | --- |
| Mass.gov: CE information page, renewal page, 258 CMR 31.00 | HTTP 403 to automated requests | Clinical, ethics, anti-racism, anti-discrimination and violence-training hours not verified at source. |
| Mass.gov: anti-racism and anti-discrimination policy PDF | Not opened, same site; seen only as a search extract | As above. |
| NASW-MA CE FAQ (cited by the MA doc) | HTTP 403 | Secondary source; not used. |
| California Legislative Information | HTTP 403 | Statutes read from BBS's January 2026 law book instead. Chaptered AB 1598 not read. |
| LARA Master's Licensing Guide PDF (cited by the MI doc) | 404, so the doc's link is dead | Used LARA's current web guide. |

A person can open the Mass.gov pages in a browser. That is the quickest way to settle most of the Massachusetts questions.

[ca-brochure]: https://www.bbs.ca.gov/pdf/publications/ceinfo_brochure.pdf
[ca-chart]: https://www.bbs.ca.gov/pdf/forms/cechart.pdf
[ca-laws]: https://www.bbs.ca.gov/pdf/publications/lawsregs.pdf
[ca-2023]: https://www.bbs.ca.gov/pdf/law_changes_2023/ce_regulation_changes.pdf
[ca-noa]: https://www.bbs.ca.gov/pdf/forms/ceer_noa.pdf
[ma-908]: https://www.law.cornell.edu/regulations/massachusetts/258-CMR-9-08
[ma-3103]: https://www.law.cornell.edu/regulations/massachusetts/258-CMR-31-03
[ma-3104]: https://www.law.cornell.edu/regulations/massachusetts/258-CMR-31-04
[ma-3105]: https://www.law.cornell.edu/regulations/massachusetts/258-CMR-31-05
[ma-136]: https://malegislature.gov/Laws/GeneralLaws/PartI/TitleXVI/Chapter112/Section136
[ma-264]: https://malegislature.gov/Laws/GeneralLaws/PartI/TitleXVI/Chapter112/Section264
[ma-policy]: https://www.mass.gov/doc/anti-racism-and-anti-discrimination-continuing-education-pdf/download
[mi-rules]: https://ars.apps.lara.state.mi.us/AdminCode/DownloadAdminCodeFile?FileName=R%20338.2921%20to%20R%20338.2965.pdf
[mi-2961]: https://www.law.cornell.edu/regulations/michigan/Mich-Admin-Code-R-338-2961
[mi-7004]: https://www.law.cornell.edu/regulations/michigan/Mich-Admin-Code-R-338-7004
[mi-guide]: https://www.michigan.gov/lara/bureau-list/bpl/health/hp-lic-health-prof/social/masters-social-work-licensing-guide-and-faqs
[mi-brochure]: https://www.michigan.gov/-/media/Project/Websites/lara/healthsystemslicensing/Folder10/LARA_Social_Work_CE_Brochure_5-11.pdf
[mi-ib]: https://www.michigan.gov/documents/lara/Implicit_Bias_FAQs_FINAL_7.22.2021_731300_7.pdf
[mi-ht]: https://www.michigan.gov/documents/lara/HumanTraffickingRequirementsOnline4.14.21_722697_7.pdf
[mi-4915]: https://www.legislature.mi.gov/Bills/Bill?ObjectName=2025-HB-4915
[mi-6407]: https://www.legislature.mi.gov/Bills/Bill?ObjectName=2026-HB-6407
[ct-statute]: https://www.cga.ct.gov/current/pub/chap_383b.htm
[ct-supp]: https://www.cga.ct.gov/2026/sup/chap_383b.htm
[ct-19a88]: https://www.cga.ct.gov/current/pub/chap_368a.htm
[ct-dph]: https://portal.ct.gov/dph/practitioner-licensing--investigations/socialworker/continuing-education-requirements
[ct-olr]: https://www.cga.ct.gov/2026/rpt/pdf/2026-R-0080.pdf

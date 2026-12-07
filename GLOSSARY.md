# Liscet

Liscet tracks continuing-education credits for licensed professionals, so they can see whether they're on track to renew their licenses.

## People

**Practitioner**:
A licensed professional who uses Liscet to track their own licenses and continuing-education credits.
_Avoid_: User, member, customer, account, admin

## Licensure

**License**:
A **Practitioner**'s professional credential, defined by a state and a license type, which must be renewed at the end of every **Renewal Cycle**.

**Renewal Cycle**:
The period between consecutive renewals of a **License**. Its length is fixed by the **Rule Set**, not chosen by the **Practitioner**.
_Avoid_: Renewal period, CE period

**Active License**:
A **License** in good standing. Only an Active License accrues **Course Credits**.

**Inactive License**:
A **License** that has lapsed, been suspended or been revoked. It accrues no **Course Credits**.
_Avoid_: Expired license

**Reactivation**:
A lapsed **License** returning to **Active License**. The date it happens can determine which **Special Requirements** apply.

**Telehealth Registration**:
A **Practitioner**'s registration to practise telehealth into another state, attached to their home-state **License**. It creates no **Requirements** of its own; that **License**'s **Rule Set** still governs.
_Avoid_: CO license, telehealth license

## Continuing education

**CE Hour**:
The unit of continuing education. Every quantity in Liscet is measured in CE Hours.
_Avoid_: CEU, credit, PDH (as units)

**Course**:
A continuing-education activity a **Practitioner** completed. It belongs to the **Practitioner**, not to any one **License**.
_Avoid_: Class, training, CE

**Provider**:
The organisation that delivered a **Course**.

**Approving Body**:
The accrediting organisation that approved a **Course** for continuing education, such as APA or NBCC.
_Avoid_: Provider, accreditor

**Course Credit**:
The record that a **Course** counts toward a particular **License**: the **CE Hours** and subject categories credited under a specific **Rule Set Version**.
_Avoid_: Credit (as a quantity), CEUs

## Rules

**Rule Set**:
The **Requirements** that a state sets for one license type to renew a **License**.
_Avoid_: Rules, state rules, requirements config

**Rule Set Version**:
One immutable revision of a **Rule Set**. Each **Course Credit** keeps the version it was evaluated under.

**Requirement**:
One condition a **Rule Set** places on renewal: total **CE Hours**, a **Category Minimum**, a cap on formats or **Approving Bodies**, a **Special Requirement**, or the **Carry-over** limit.

**Category Minimum**:
A **Requirement** for a minimum number of **CE Hours** in one subject category during each **Renewal Cycle**.

**Special Requirement**:
A **Requirement** for **CE Hours** in a specific subject that recurs on its own schedule, or applies only once, independent of the **Renewal Cycle**.

**Carry-over**:
Surplus **CE Hours** from one **Renewal Cycle** that count toward the next, up to the limit the **Rule Set** allows.

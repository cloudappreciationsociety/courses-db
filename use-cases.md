# Use Cases

## Login

See: `app/login/actions.ts`

To login, we check that the user with the given `netId` exists in `app_user`.
Next, we check that the input password's hash matches with that stored in the entry.
If the login was successful, we store a session cookie with payload computed from `role` and `universityId`.

On logout, we delete the session cookie and redirect.

## Shopping Cart

See: `app/courses/actions.ts`

The `/courses` page contains search and cart functionality.
Modifying a student's cart modifies (inserts, deletes, alters) the `in_cart` table.

`addToCart`:
The requested `sectionId`s are gathered from selected checkboxes of a particular course
To add to a student's cart, we first check that there exists valid sections in `sections`.
We ensure that the selection is valid: the student must add exactly one of each course component.
The app prevents students from adding invalid selections to the cart.

Then, we delete all sections for that course that exist in `in_cart` and insert the `{studentId, sectionId}` pairs.

`removeFromCart`:
We simply delete from `in_cart` matching on the `studentId` and `sectionId`.

`clearCart`:
Delete all from `in_cart` matching the `studentId`.

## Enrollment

Main function: `lib/registration/enroll.ts`

To enroll in a section, the student must have selected some in their cart.
No checking beyond ensuring the student has all necessary components of a course is done as the student adds sections to their cart.
The comprehensive checking is done when they press the verify or enroll buttons in `/schedule`.

Sections in cart are queried and stored as the enrollment targets for the registration attempt.

We then build a registration context (see: `lib/registration/load.ts`) containing the student's
taken sections (history), the prerequisites of the courses, the entries of the `grade_scale` table (used for checking prerequisites),
and any pending sections.

What we check (see `lib/registration/evaluate.ts`):

- The section's course is in the enrolling session and is not canceled or closed
- The student must not be already enrolled or waitlisted in the section
- The student must not have already taken the section's course with a passing grade in the past
- The section's time slot cannot overlap with that of any other enrolled or enrolling sections.
- The student is already in another section of that course, with the same component
- The prerequisites are met (see: `lib/prereqs.ts`)
- All of these checks must pass for every section being requested; if any fail, none of the sections are enrolled.

If the section requires department consent, the enrollment result becomes pending and a registration request that can be viewed by admins is created.
If a section has a free seat, the enrollment is successful.
Otherwise, the enrollment joins the waitlist.

The result of the entire registration attempt is an array of `SectionCheck`s, which record the result of each section registration attempt and
stores error messages (e.g., prerequisite unfulfilled) if blocked.

If enrolling, we then update for each successful section evaluation, either enrolling, waitlisting or creating an enrollment request (see `lib/registration/tx.ts`).
Finally, all enrolled sections are removed from the student's cart.

## Drop

Main function: `lib/registration/drop.ts`

Dropping is done per-course; all sections of a course are dropped so a student cannot be enrolled with a missing component.
We select all sections of that course in `takes` and drop each one.

If we drop a section that has a waitlist, we also promote every other student in the waitlist. If a seat opens up from our drop,
the student who is first in line gets enrolled automatically. Otherwise, everyone following our waitlist spot gets moved up one spot.

## Swap

Main function: `lib/registration/swap.ts`

Swapping is a combination of a drop and enrollment. Swapping is only permitted within a component of a course.

As we are enrolling into a new section due to the swap, we must perform some verification as we did with normal enrollment.
This includes checking if the section's status has changed, if the time slot would create a conflict, and if the swap is valid (e.g., are we already enrolled in that section?).
We do not need to construct a registration context to check prerequisites as it's assumed that the student will be able to enroll in
any other section of the course if they have already enrolled in one of them.

If the swap was successful, we drop the student from the swap-from section and enroll them in the swap-to section.

## Department Consent & Admin Review

Main function: `lib/registration/review.ts`

Registration requests are grouped per course (done in `lib/requests.ts`). Admins decide whether students take all or none of the consent-requiring sections they have selected. They submit the response form with an approve or deny decision and an optional note (see `app/requests/actions.ts`).

If the admin approves all relevant sections, we must further verify that the student is able to enroll in them (time conflicts).
Prerequisites are ignored.

Finally, we update the registration request entry in the table, setting the `reviewed_at` timestamp, decision and note.

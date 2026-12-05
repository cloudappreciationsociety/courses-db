# File Summary

- `db`
  - `index.ts`: exports generated schemas and creates connection pool

- `lib`
  - `registration`
    - `drop.ts`: performs a course drop
    - `enroll.ts`: attempts to enroll in all sections in the student's cart
    - `enrollingSession.ts`: utility query that gets the enrolling session details
    - `evaluate.ts`: evaluates section enrollment using registration context
    - `load.ts`: builds registration context for student (history, prerequisites of courses)
    - `review.ts`: performs admin request reviews
    - `swap.ts`: swaps a section of an enrolled course
    - `tx.ts`: write transactions for updating sections on enrollment, swap or drop
    - `types.ts`: types used
    - `verify.ts`: evaluates without enrolling in sections (`enroll.ts` without enrollment transaction)
  - `dal.ts`: redirect guards for student and admin pages
  - `prereq.ts`: functions for building prerequisite trees from prerequisite database nodes and evaluating trees given student attempts
  - `queries.ts`: general queries used throughout frontend (e.g., getting courses with their sections)
  - `requests.ts`: queries for aggregating registration requests per course
  - `session.ts`: create and delete session coookies
  
## Frontend

- `hooks`
  - `useResultAction.ts`: hook for frontend components that call an action function without sending form data
  
- `types`
  - `common.ts`: time types
  - `db.ts`: string enums for database string enum attributes

- `utils`
  - `cmp.ts`: comparator for sections so frontend orders sections consistently
  - `cx.ts`: frontend utility for concatenating HTML class names
  - `fmt.ts`: to-string utilities for various database entry values
  - `cartSelection.ts`: function for checking if a list of selected section components is valid

- `components`:
  - `course`
    - `CourseTitle.tsx`: displays course code, title and credits
  - `layout`
    - `Page.tsx`: wrapper component for pages
    - `PageSection.tsx`: named sections on pages (e.g., "Shopping cart," "Enrolled courses," "Requests" on `/schedule`)
  - `section`
    - `SectionBrief.tsx`: displays section properties in list format
    - `SectionStatus.tsx`: styled section status text
  - `topbar`
    - `Navbar.tsx`: generic navbar component
    - `Topbar.tsx`: renders `Navbar` and `UserStatus`, poisitoned at top of each page
    - `UserStatus.tsx`: displays username, role and sign out button
  - `ui`
    - `Alert.tsx`: boxed message for displaying errors
    - `Badge.tsx`: small rounded label for request statuses and enrolling tab
    - `Button.tsx`: generic button component
    - `Chevron.tsx`: animated chevron, used in `/courses` catalog course and section components

- `app`
  - `courses`: the course catalog page, only accessible to students
    - `SectionCard.tsx`: expandable section cards under each catalog course card
    - `CourseCard.tsx`: a catalog course card that can be expanded to view all sections, check them and add them to cart
    - `CourseSearch.tsx`: search bar and search button (by adding query parameters)
    - `CartSidebar.tsx`: the cart display and buttons on the left of the page
    - `page.tsx`: renders the page and handles query parameters for catalog searches
    - `actions.ts`: calls functions for adding, removing and clearing the cart
  - `login`: the login page
    - `page.tsx`: renders the login page
    - `actions.ts`: functions for logging in and out
  - `requests`: the course request page, only accessible to admins
    - `AdminRequestCard.tsx`: displays a student's request for consent to take a section with forms to respond
    - `page.tsx`: renders list of current student requests
    - `actions.ts`: calls function for submitting admin response
  - `schedule`: displays past student schedules and current enrolling schedule, with shopping cart, enrolled sections and requests. Only accessible to students
    - `CartPanel.tsx`: the cart display, enroll and verify buttons and messages for enrollment/verification results
    - `DropCourseButton.tsx`: top right button of an enrolled course card, drops all sections of the course after confirmation
    - `EnrollingCourseCard.tsx`: course card in the cart and for enrolled courses, renders in a tabular form along with enrollment status
    - `EnrollmentStatusIcon.tsx`: icon representing enrollment status and description tooltip on hover
    - `RequestCard.tsx`: consent request with course, sections, outcome and admin note
    - `SessionTabs.tsx`: tabs for all sessions the student has enrolled or is enrolling in; the first is the enrolling session
    - `SwapRow.tsx`: section row used in `EnrollingCourseCard`; can be configured to display swaps and drop button for enrolled courses
    - `TakenCourseCard.tsx`: a course card from a past session
    - `page.tsx`: renders the schedule page
    - `actions.ts`: calls functions for submitting the cart (validating or enrolling), dropping and swapping

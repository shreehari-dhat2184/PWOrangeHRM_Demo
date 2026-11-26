# OrangeHRM Playwright framework

JavaScript end-to-end tests for the OrangeHRM demo at
`https://opensource-demo.orangehrmlive.com`. Tests use Playwright Test, page
objects, an authenticated storage-state fixture, and generated employee data.

## Requirements and installation (Ubuntu)

Node.js and npm must be installed. From this project directory:

```bash
cp .env.example .env
npm install
sudo npx playwright install-deps chromium
npx playwright install chromium
```

`install-deps` installs the Ubuntu system packages needed by Chromium.
For Firefox and WebKit, install their dependencies and browsers too:

```bash
sudo npx playwright install-deps firefox webkit
npx playwright install firefox webkit
```

Configure `.env` with:

```dotenv
BASE_URL=https://opensource-demo.orangehrmlive.com
ORANGEHRM_USERNAME=Admin
ORANGEHRM_PASSWORD=admin123
BROWSERS=chromium
```

The credentials above are OrangeHRM's publicly displayed demo credentials.
Change them to run against another permitted environment. Do not commit `.env`.
Playwright may not identify a future Ubuntu release by name; if dependency
installation reports an unsupported distribution, use the equivalent package
names reported by Playwright's installer with Ubuntu's `apt` package manager.

## Running tests

```bash
npm test                          # Headless; uses BROWSERS in .env
npm run test:headed               # Headed
npm run test:chromium             # Headless Chromium
npm run test:firefox              # Headless Firefox
npm run test:webkit               # Headless WebKit
npm run test:ui                   # Playwright UI runner
npm run test:debug                # Playwright Inspector
npx playwright test src/tests/pim.spec.js
npx playwright test src/tests/recruitment.spec.js --workers=1
npm run report                    # Open generated HTML report
```

Set `BROWSERS=chromium,firefox,webkit` in `.env` to run the configured test
projects on all three engines. The HTML report is written to
`playwright-report/`. Screenshots and retained traces for failed tests are in
`test-results/`. An authenticated browser state is generated at
`playwright/.auth/user.json`; these generated files are git-ignored.

CI behavior: set `CI=1` to enable two retries, cap workers at two, and fail if
any test uses `test.only`.

## GitHub Actions CI

The workflow at `.github/workflows/playwright.yml` runs the Chromium suite on
pushes, pull requests, and manual dispatch. It uses `npm ci`, installs the
Playwright browser and Ubuntu dependencies, and runs tests serially to reduce
load on the shared public OrangeHRM demo. Failed tests are retried according
to the Playwright CI configuration.

The HTML report and test results (including failure screenshots and traces)
are uploaded as workflow artifacts for 14 days, even when tests fail. Open the
completed workflow run in GitHub and download `playwright-html-report` or
`playwright-test-results`.

The workflow defaults to the public demo URL and its public demo credentials.
To test a different permitted instance, define the `BASE_URL` repository
variable and `ORANGEHRM_USERNAME` and `ORANGEHRM_PASSWORD` repository secrets
in GitHub Actions settings. This project tests an externally hosted app and
does not build or deploy the OrangeHRM application itself.

A focused workflow at `.github/workflows/recruitment.yml` runs only the
Recruitment suite when Recruitment source files change or when manually
dispatched. It uploads its own `recruitment-html-report` and
`recruitment-test-results` artifacts. The full-suite workflow continues to run
on every push and pull request.

## Test case catalog

| ID | Title | Preconditions | Steps | Expected result |
|---|---|---|---|---|
| LOGIN-01 | Valid credentials open Dashboard | Login page; configured credentials are valid | Open login, enter configured username and password, submit | Dashboard URL and heading appear |
| LOGIN-02 | Empty credentials are validated | Login page | Submit both fields empty | Two required messages appear and login page remains open |
| LOGIN-03 | Incorrect password is rejected | Login page; configured username exists | Enter configured username and wrong password; submit | Invalid-credentials message appears |
| LOGIN-04 | Forgot-password navigation | Login page | Open Forgot your password? | Reset Password page and username field appear |
| LOGIN-05 | OrangeHRM logo is visible and loaded | Login page | Open login | OrangeHRM logo image is visible and loaded |
| LOGIN-06 | Login label is displayed | Login page | Open login | Login heading is visible |
| LOGIN-07 | Copyright text and company link are displayed | Login page | Open login | Product version, copyright years, company link, and rights-reserved text are visible |
| LOGIN-08 | Social media links are displayed | Login page | Open login | LinkedIn, Facebook, Twitter, and YouTube links are visible with expected destinations |
| DASH-01 | Dashboard widgets render | Authenticated admin session | Open Dashboard | Dashboard heading and Time at Work, My Actions, Quick Launch widgets are visible |
| DASH-02 | Module navigation | Authenticated admin session | Navigate to Admin, PIM, then Leave using side navigation | Each module's route/page loads |
| ADMIN-01 | System user page opens | Authenticated admin session | Open Admin | System Users heading and Add button appear |
| ADMIN-02 | Search an unknown username | Authenticated admin session | Search for a generated, unlikely username | No Records Found appears |
| ADMIN-03 | Blank Add User form validation | Authenticated admin session | Open Add and submit without values | Required-field validation appears |
| PIM-01 | Employee list opens | Authenticated admin session | Open PIM | Employee Information and Search control appear |
| PIM-02 | Blank employee form validation | Authenticated admin session | Open Add Employee and submit blank form | Required-field validation appears |
| PIM-03 | Create, find, and remove an employee | Authenticated admin session | Create a uniquely named employee with a generated ID; search by ID; verify row; remove it in cleanup | The test-owned employee is found and removed |
| LEAVE-01 | Apply-leave form state | Authenticated admin session | Open Leave > Apply Leave; submit blank form when available | Required-field validation appears, or the no-balance state is reported |
| LEAVE-02 | Employee created in PIM appears in Leave | Authenticated admin session | Create unique employee in PIM; open Assign Leave; select employee; delete employee in cleanup | Created employee is selectable for assignment; record is removed afterward |
| REC-01 | Candidates page opens | Authenticated admin session | Open Recruitment > Candidates | Candidates heading, Add, Search, and Candidate Name filter appear |
| REC-02 | Vacancies page opens | Authenticated admin session | Open Recruitment > Vacancies | Vacancies heading, Add, Search, and records table appear |
| REC-03 | Top tabs switch views | Authenticated admin session | Switch to Vacancies, then back to Candidates | URL and heading change for each view |
| REC-04 | Blank vacancy form validation | Authenticated admin session | Open Vacancies > Add and save without entering data | Three Required messages appear; Add Vacancy remains open |
| REC-05 | Vacancy create, find, update, and remove | Generated hiring-manager employee exists | Create vacancy with generated data; search it; change status to Closed; delete in cleanup | Vacancy row shows Active, then Closed, and is removed afterward |
| REC-06 | Vacancy filter isolates one record | Test-owned vacancy exists | Filter by generated vacancy name and check a different generated name | Only the matching vacancy row appears |
| REC-07 | Blank candidate form validation | Authenticated admin session | Open Candidates > Add and save without entering data | Three Required messages appear; Add Candidate remains open |
| REC-08 | Candidate create, find, view, and remove | Authenticated admin session | Add generated candidate; open from list; verify profile email; delete in cleanup | Candidate profile shows generated email; candidate is removed |
| REC-09 | Candidate moves to Hired | Generated vacancy, manager, and candidate exist | Advance through Shortlist, interview scheduling and pass, Offer Job, and Hire | Every status persists and Hired is reached; records are removed in cleanup |
| REC-10 | Candidate can be rejected | Generated vacancy, manager, and candidate exist | Open candidate and apply Reject status | Rejected persists; records are removed in cleanup |
| REC-11 | Cancel returns to the list | Authenticated admin session | Open Add Vacancy and Add Candidate, cancelling each form | Each cancel returns to the matching list URL |
| REC-12 | Candidate name filter finds a candidate | Test-owned candidate exists | Create candidate without vacancy; filter by generated first name | Matching row contains generated first and last names; candidate is removed |

## Adding a page or test

1. Add a page object in `src/pages/` extending `BasePage`; keep interaction
   methods and locators there.
2. Register the object on the `app` fixture in `src/fixtures/test.js`.
3. Add a spec under `src/tests/` and use the shared `test` and `expect`.
4. Assign stable IDs, generate test-owned data, and remove created records in a
   `finally` block. Prefer accessible roles and labels, and Playwright's
   auto-waiting/assertions rather than fixed sleeps.

## Notes and residual risks

- Login specs explicitly use an empty storage state; other specs reuse the
  session established by global setup. Test cases do not depend on execution
  order.
- Employee IDs are generated uniquely for each test, and cleanup verifies both
  employee ID and generated name before deletion to avoid removing another
  user's record. A network interruption during save can still leave an
  untracked record; unique QA-prefixed names help identify it.
- The public demo is shared and may be slow, unavailable, or modified by other
  users. UI labels and validation may change. Page navigations detect an
  expired demo session, sign in again with configured credentials, and retry
  the navigation once.
- Leave assignment is tested by selecting an employee but not submitting a
  leave request because leave policy and balance are mutable demo data.
  LEAVE-01 accepts the public demo's "No Leave Types with Leave Balance" state
  because that state removes the Apply form entirely.
- Recruitment tests generate the candidate, vacancy, and hiring-manager
  employee and delete them in a `finally` block. Cleanup verifies the generated
  name or employee ID before deleting a row. These tests use a 120-second
  timeout because public-demo status changes can be slow.
- Admin permission behavior for non-admin roles is not asserted: the supplied
  demo credentials provide an administrator account, not a separate limited
  role. Add credentials for a permitted non-admin account to test role access.

# Forever Home — Automated API Test Report

- **Date:** 2026-12-11 (IST)
- **Test Script:** `ForeverHome/backend/tests/api-test.js`
- **Target Server:** `http://localhost:5000` (Node.js + Express + MongoDB)
- **Result:** **46 / 46 Passed (0 Failed)**

---

## Test Results Table

| # | Test Case | Expected Result | Actual Result | Pass/Fail |
|---|-----------|-----------------|---------------|-----------|
| 1 | Auth: Valid register | 201 Created | 201 Created | PASS |
| 2 | Auth: Missing fields on register | 400 Bad Request | 400 (Name, email, and password are required.) | PASS |
| 3 | Auth: Short password (<6 chars) | 400 Bad Request | 400 (Password must be at least 6 characters long.) | PASS |
| 4 | Auth: Invalid email format | 400 Bad Request | 400 (Please enter a valid email address.) | PASS |
| 5 | Auth: Fake email domain (DNS check) | 400 Bad Request | 400 (This email domain does not appear to exist.) | PASS |
| 6 | Auth: Disposable email domain | 400 Bad Request | 400 (Disposable email addresses are not allowed. Please use a permanent email.) | PASS |
| 7 | Auth: Duplicate email | 409 Conflict | 409 (An account with this email already exists.) | PASS |
| 8 | Auth: Login success | 200 OK with JWT | 200 OK (role: applicant) | PASS |
| 9 | Auth: Login wrong password | 401 Unauthorized | 401 (Invalid email or password.) | PASS |
| 10 | Access: No token on protected route | 401 Unauthorized | 401 (Access denied. No token provided.) | PASS |
| 11 | Access: Applicant calling shelter route | 403 Forbidden | 403 (Forbidden. You do not have permission to perform this action.) | PASS |
| 12 | Access: Shelter calling admin route | 403 Forbidden | 403 (Forbidden. You do not have permission to perform this action.) | PASS |
| 13 | Animals: List available animals | 200 OK array | 200 OK (6 animals) | PASS |
| 14 | Animals: Filter by species=Dog | 200 OK only Dogs | 200 OK (3 dogs) | PASS |
| 15 | Animals: Get by valid ID | 200 OK Bruno | 200 OK (Bruno) | PASS |
| 16 | Animals: Get by invalid ID | 404 Not Found | 404 (Animal not found.) | PASS |
| 17 | Access: Shelter editing another shelter pet | 403 Forbidden | 403 (You can only edit your own animal listings.) | PASS |
| 18 | Animals: Create with missing field | 400 Bad Request | 400 (Please fill in all required animal fields.) | PASS |
| 19 | Animals: Create with invalid image type (.txt) | 400 Bad Request | 400 (Only image files (JPEG, PNG, WEBP, GIF) are allowed.) | PASS |
| 20 | Applications: Invalid phone rejected | 400 Bad Request | 400 (Please enter a valid 10-digit Indian mobile number starting with 6-9 (optional +91).) | PASS |
| 21 | Applications: Valid apply | 201 Created | 201 Created | PASS |
| 22 | Applications: Duplicate pending apply | 409 Conflict | 409 (You already have a pending application for this animal.) | PASS |
| 23 | Applications: Shelter approves & auto-rejects competing | 200 OK, pet Adopted | 200 OK (pet: Adopted, competing app: Rejected) | PASS |
| 24 | Applications: Reviewing non-pending application | 400 Bad Request | 400 (Only pending applications can be reviewed.) | PASS |
| 25 | Applications: Apply to non-available pet | 400 Bad Request | 400 (This animal is no longer available for adoption or fostering.) | PASS |
| 26 | Visits: Past date rejected | 400 Bad Request | 400 (Visit date and time must be in the future.) | PASS |
| 27 | Visits: Outside 9:00-18:00 IST rejected | 400 Bad Request | 400 (Visiting hours are between 9:00 AM and 6:00 PM IST.) | PASS |
| 28 | Visits: Non-30-min slot rejected | 400 Bad Request | 400 (Visits must start on a whole 30-minute slot (e.g. 10:00 or 10:30).) | PASS |
| 29 | Visits: Valid booking | 201 Created | 201 Created | PASS |
| 30 | Visits: Duplicate active visit | 409 Conflict | 409 (You already have an active visit request for this pet.) | PASS |
| 31 | Visits: Overlapping approved visit rejected | 409 Conflict | 409 (You already have an approved visit in this 30-minute time slot.) | PASS |
| 32 | Visits: Future approved visit cannot be completed | 400 Bad Request | 400 (A visit can only be marked completed after its scheduled time.) | PASS |
| 33 | Visits: Applicant cancels own approved visit | 200 OK Cancelled | 200 OK (Cancelled) | PASS |
| 34 | Favourites: Add favourite | 201 Created | 201 Created | PASS |
| 35 | Favourites: Duplicate favourite rejected | 409 Conflict | 409 (This pet is already in your favourites.) | PASS |
| 36 | Favourites: Remove favourite | 200 OK | 200 OK | PASS |
| 37 | Favourites: Shelter blocked from favourites | 403 Forbidden | 403 (Forbidden. You do not have permission to perform this action.) | PASS |
| 38 | Notifications: Created after apply & approve | 200 OK with notifications | 200 OK (3 applicant notifications) | PASS |
| 39 | Notifications: Unread count | 200 OK with count | 200 OK (count: 3) | PASS |
| 40 | Notifications: Mark single read | 200 OK isRead=true | 200 OK | PASS |
| 41 | Notifications: Another user notification returns 404 | 404 Not Found | 404 (Notification not found.) | PASS |
| 42 | Notifications: Mark all read | 200 OK, unread=0 | 200 OK (unread: 0) | PASS |
| 43 | Quiz: /api/animals/match scores 0-100 sorted desc | 200 OK sorted scores | 200 OK (top: Bruno 94%) | PASS |
| 44 | Admin: Dashboard counts (users, animals, apps, visits) | 200 OK with counts | 200 OK (users: 7, animals: 7, visits: 2) | PASS |
| 45 | Admin: Cannot delete admin account | 400/403 Protected | 400 (You cannot delete your own admin account.) | PASS |
| 46 | Admin: Delete user cascades records | 200 OK | 200 OK (User and related records deleted successfully.) | PASS |

---

## Bugs Found & Fixes Applied
- **Bugs found:** None — all 46 API test cases passed on the first run. No application code was modified.

## What Could Not Be Tested in This Script
- **Frontend UI / CSS / Client-Side Validation:** `api-test.js` tests the REST API only (not React components, Polaroid layout, or responsive breakpoints).
- **Rate Limiter (`429`) & Past-Visit Completion (`Completed`):** Not triggered inside `api-test.js` against the live demo server so the IP would not be rate-limited during the run and because real-time `POST /api/visits` only allows future slots (both were previously verified in `verify-phase0.js` and `verify-phase4.js` using in-memory test DBs).
- **Real Email Mailbox Delivery:** Registration DNS validation verifies domain MX/A records, not whether a specific mailbox exists.

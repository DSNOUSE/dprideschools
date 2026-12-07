Working
Grade entry on the live site. Each CA accepts 0–20 and the exam accepts 0–60. You confirmed a Year 9 save succeeds after that change.
CA-only results. When the exam is still empty, the results page turns the two CA marks into a percentage of 40. A student with 18 and 20 shows 95 and an A, instead of a raw 38 graded as F.
Closed student routes. The student list, student detail, and student update routes require a staff or administrator session. The old debug and password-reset routes return 404.
Year 2 and Year 5 on save. Literature, Business Studies, French, and Hausa are rejected for those two classes when a grade is saved.
Done
One database string. `databaseUrl()` in src/lib/database-url.ts is the only resolver. It prefers DPRIDE_DATABASE_URL, then DATABASE_URL, and copies the chosen string onto DATABASE_URL. Prisma, the API routes, and the scripts use it. Local .env and the Vercel Production values for both names are the young-math school database. A production check on 7 Dec 2026 returned the Year 2 and Year 9 subject lists from that database.
Not working
The letter scale is still two scales. The screen uses A from 80, B from 60, C from 50, D from 40, and F below 40. The database bands still use A from 70 and include an E. A full total of 75 can be stored as A and shown as B.
The same score is calculated in three places. The results check, the student dashboard, and the student history each call subjectPercentage. The grade save computes the percentage again inside the grades route. The offering seeder keeps its own copy of the Year 2 and Year 5 list and only matches the names YEAR 2 and YEAR 5 exactly, while saving uppercases the class name first. Year 2 is blocked on save and can be missed by the seeder.
Old limits still exist off the live path. Import scripts for the older sessions still create assessments as 10, 10, and 80. Guides in the repo still say CA is 0–10 and the exam is 0–80. Those are not what the live save uses, and they will put the old limits back if someone runs them.
Other local edits are not part of this. Auth, canonical URLs, and the public pages are still uncommitted. They are separate from the grade and database work.
Refactor plan
Do this in order. Each step gets tests before the code moves, and the other local edits stay out of it.

Lock the behavior that already works. Tests for 0–20 and 0–60, a rejected mark of 21 or 61, a CA-only 18 and 20 becoming 95 and an A, a full 8 + 7 + 50 staying 65, and Year 2 and Year 5 rejecting those four subjects. Staff-only access on the student routes stays covered too.

One database string. Done. `databaseUrl()` is that function. Both Vercel names still hold the same string until the extra name can be removed.

One grade result. Saving a mark and showing a result both call the same function: sum the marks that were entered, divide by their maximum (40 when only the two CAs exist, 100 when the exam exists), then apply one letter scale. Pick that scale once, in src/lib/grading/scheme.ts, and make the stored grade bands match it so the screen and the database cannot disagree.

One subject list. Year 2 and Year 5 exclusions live only in src/lib/academics/curriculum.ts. The seeder imports that list and matches class names the same way saving does, including Year 2.

Stop the old scheme from coming back. Point the import scripts at the 20 / 20 / 60 scheme, or leave them clearly marked as one-off history loads that must not be run against the live database. Update the guides that still say 0–10 and 0–80.
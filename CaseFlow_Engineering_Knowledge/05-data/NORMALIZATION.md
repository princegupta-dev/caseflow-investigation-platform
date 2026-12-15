# Keys, functional dependencies and normalization

**Milestone 5.3:** learner attempted decomposition but requested explanation twice. Learning, not mastered. All examples are reconstructed teaching examples.

## Key terminology
A key is a property of a relation under business rules, not just a column that happens to be unique today.
- Superkey: any set that uniquely identifies a tuple. If id unique, {id,email} is a superkey.
- Candidate key: minimal superkey (no removable attribute). id and required unique email can each be candidate keys.
- Primary key: chosen candidate key, non-null and unique. Other candidate keys are alternate keys.
- Composite key: made of more than one attribute; e.g. {investigation_id, person_id} if each pair unique and neither member alone identifies.
- Foreign key: references a unique/candidate key in another (or same) relation; does not have to be unique itself.
- Surrogate key: artificial identifier, natural key: business identity. Surrogate does not remove business uniqueness constraints.
- Prime attribute: belongs to some candidate key. Non-prime does not.

## Dependencies
X → Y means any two rows agreeing on X must agree on Y. A determinant is X. Same department_id implies same department_name in a model with one current name per department. FDs are rules, not statistical correlation. Even decomposed relations have FDs (id → attributes); the goal isn't eliminating FDs, but structuring them appropriately.
Anomalies: updating department label in many rows risks inconsistencies; deleting last employee loses department data; cannot insert department until employee exists.

## Normal forms
1NF: each field holds a value in its intended domain, no repeating column groups/arrays used as a substitute for relational association in this example.
2NF: in 1NF, every non-prime attribute fully depends on every candidate key; no partial dependency on a proper subset. If all candidate keys single-column, 2NF is automatic once in 1NF.
3NF: for every nontrivial FD X → A, X is superkey or A is prime. Common simple violation: key → department_id → department_name where last is non-prime.
BCNF: every determinant of a nontrivial FD is a superkey. Stronger than 3NF. Example relation (student, subject, instructor) with rules (student,subject)→instructor and instructor→subject; candidate keys (student,subject) and (student,instructor); instructor→subject satisfies 3NF since subject prime, violates BCNF since instructor not superkey. Decomposition may be lossless while failing to preserve every dependency locally. Do not decompose mechanically without checking business rules.

## Reconstructed evidence challenge
Suppose EvidenceRecord(evidence_id, case_id, case_title, uploader_id, uploader_name, department_id, department_name, evidence_type) and evidence_id globally unique. Illustrative FDs:
- evidence_id → case_id, uploader_id, evidence_type
- case_id → case_title
- uploader_id → uploader_name, department_id
- department_id → department_name
Original relation with globally unique evidence_id can be 2NF yet violates 3NF through transitive dependencies. Adding {case_id,evidence_id} does not make a candidate key because evidence_id alone suffices.
Decompose into cases(case_id,case_title), departments(department_id,department_name), users(uploader_id,name,department_id), evidence(evidence_id,case_id,uploader_id,type). If these are all the relevant FDs and determinants are keys, these relations satisfy BCNF. Do not assume no FDs after decomposition.

Learner correctly separated department, user, case/evidence tables and foreign-key idea. Misconceptions: proposed composite PK with id/name, claimed no FDs after decomposition, treated case_id+evidence_id as candidate under global ID assumption, classified original as only 1NF and asserted BCNF without checking determinants. User later asked repeat explanation of keys/normalization. All need teach-back.

## New challenge (unanswered)
Relation Enrollment(student_id, course_id, student_name, course_name, instructor_id, instructor_name, grade); assume pair uniquely identifies enrollment, course determines one instructor, student/instructor IDs determine names. Identify all candidate keys, FDs, partial and transitive dependencies; decompose to 3NF; check BCNF and reconstruct via joins. State any assumptions. Repeat without notes.

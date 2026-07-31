# Week 2 examiner guide

## Requirement map

| Requirement | Evidence |
| --- | --- |
| One ERD for Academic, Finance, and HR | `docs/erd/academic.md`, `finance.md`, and `hr.md` |
| Tables match the ERDs | `database/init/001_schema.sql` |
| 3NF design | Design explanations beneath each ERD |
| Index at least two frequently searched tables | Students, invoices, employees, enrollments, payments, and payroll indexes in `001_schema.sql` |
| Backup, intentional deletion, and restore | `scripts/database/demo-backup-restore.ps1` |

## Start from a clean database

The following command deletes the current local database volume. Use it only
for the examiner's intentional clean-start demonstration:

```powershell
docker compose down -v
docker compose up --build
```

Wait until `docker compose ps` reports the database as healthy.

## Explain one ERD decision

Use the Academic relationship as the simplest example:

> A student can take many courses and a course can have many students, so we do
> not put course columns on the student table. The enrollment table connects one
> student to one course for one semester and academic year. A grade points to
> that enrollment, so the grade automatically has the correct student, course,
> and term context.

This is 3NF because each non-key fact is stored once and depends on the key of
its own table. Names and emails are not copied into enrollment, invoice, or
payroll rows.

## Demonstrate index use

```powershell
.\scripts\database\search-index.ps1
```

The first plan should name `ux_students_email_ci`; the second should name
`ux_employees_email_ci`. Explain that PostgreSQL uses the index to locate a
matching email instead of checking every row. The seed contains thousands of
rows so the planner has a realistic reason to choose an index.

## Demonstrate backup and restore

```powershell
.\scripts\database\demo-backup-restore.ps1
```

The script:

1. confirms `student424@example.test` exists;
2. creates a PostgreSQL custom-format dump;
3. deliberately deletes that student;
4. confirms the student is missing;
5. recreates the database from the dump; and
6. confirms the student exists again.

The final count of `1` proves the restored data is intact.

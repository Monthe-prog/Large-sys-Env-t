# PostgreSQL database

The database is split into three PostgreSQL schemas so each ERP module has a
clear boundary while still allowing explicit foreign keys between modules:

- `academic`: students, courses, enrollments, and grades
- `finance`: fee types, invoices, invoice items, and payments
- `hr`: departments, employees, payroll periods, payroll entries, and payroll deductions

The initialization files run automatically, in filename order, when PostgreSQL
creates a fresh data volume:

1. `init/001_schema.sql` creates the normalized schemas, tables, constraints,
   foreign keys, and indexes.
2. `init/002_seed.sql` adds deterministic classroom demonstration data and
   updates planner statistics.

To rebuild from a completely clean database volume:

```powershell
docker compose down -v
docker compose up --build
```

`docker compose down -v` permanently removes the local database volume. Use it
only when you intentionally want a fresh classroom database.

Backups created by the scripts are placed in the repository-level `backups/`
directory, which is ignored by Git.

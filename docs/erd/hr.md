# HR module ERD

```mermaid
erDiagram
    DEPARTMENTS ||--o{ EMPLOYEES : employs
    EMPLOYEES ||--o{ PAYROLL_ENTRIES : paid
    PAYROLL_PERIODS ||--o{ PAYROLL_ENTRIES : groups
    PAYROLL_ENTRIES ||--o{ PAYROLL_DEDUCTIONS : subtracts

    DEPARTMENTS {
        bigint id PK
        varchar code UK
        varchar name UK
    }
    EMPLOYEES {
        bigint id PK
        varchar employee_number UK
        bigint department_id FK
        varchar first_name
        varchar last_name
        varchar email UK
        date hired_on
        varchar status
        timestamptz created_at
    }
    PAYROLL_PERIODS {
        bigint id PK
        date period_start UK
        date period_end UK
        date payment_date
        varchar status
    }
    PAYROLL_ENTRIES {
        bigint id PK
        bigint employee_id FK
        bigint payroll_period_id FK
        numeric gross_pay
        timestamptz created_at
    }
    PAYROLL_DEDUCTIONS {
        bigint id PK
        bigint payroll_entry_id FK
        varchar deduction_type
        numeric amount
    }
```

Departments are stored once and referenced by employees. Payroll periods are
also shared instead of repeating dates for every employee. Individual
deductions are separate rows so a payroll entry can have any number of clearly
identified deductions without repeated columns.

Net pay is calculated as gross pay minus the sum of deductions; it is not stored
as a second value that could become inconsistent.

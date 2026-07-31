# Finance module ERD

```mermaid
erDiagram
    STUDENTS ||--o{ INVOICES : billed
    INVOICES ||--|{ INVOICE_ITEMS : contains
    FEE_TYPES ||--o{ INVOICE_ITEMS : classifies
    INVOICES ||--o{ PAYMENTS : settles

    STUDENTS {
        bigint id PK
        varchar registration_number UK
    }
    FEE_TYPES {
        bigint id PK
        varchar code UK
        varchar name UK
        text description
    }
    INVOICES {
        bigint id PK
        bigint student_id FK
        varchar invoice_number UK
        date issued_on
        date due_on
        varchar status
    }
    INVOICE_ITEMS {
        bigint id PK
        bigint invoice_id FK
        bigint fee_type_id FK
        varchar description
        integer quantity
        numeric unit_amount
    }
    PAYMENTS {
        bigint id PK
        bigint invoice_id FK
        varchar reference UK
        numeric amount
        varchar payment_method
        timestamptz paid_at
    }
```

Invoice lines and payments are separate because one invoice can contain several
fee types and can be paid in several installments. The invoice total is derived
from its items instead of being duplicated on the invoice row.

The Finance schema references `academic.students.id` rather than copying a
student's name or email, which prevents inconsistent student data.

# Academic module ERD

```mermaid
erDiagram
    STUDENTS ||--o{ ENROLLMENTS : registers
    COURSES ||--o{ ENROLLMENTS : contains
    ENROLLMENTS ||--o| GRADES : receives

    STUDENTS {
        bigint id PK
        varchar registration_number UK
        varchar first_name
        varchar last_name
        varchar email UK
        date date_of_birth
        varchar status
        timestamptz created_at
    }
    COURSES {
        bigint id PK
        varchar code UK
        varchar name
        smallint credit_units
    }
    ENROLLMENTS {
        bigint id PK
        bigint student_id FK
        bigint course_id FK
        varchar semester
        varchar academic_year
        timestamptz enrolled_at
    }
    GRADES {
        bigint id PK
        bigint enrollment_id FK,UK
        numeric score
        timestamptz graded_at
    }
```

`ENROLLMENTS` resolves the many-to-many relationship between students and
courses. A grade belongs to an enrollment, not directly to a student or course,
so its semester and course context cannot disagree with the enrollment.

The model is in 3NF: student details, course details, enrollment facts, and
grade facts are each stored once in the table whose key determines them.
Letter grades can be calculated from the numeric score and the current grading
policy instead of being duplicated as another stored fact.

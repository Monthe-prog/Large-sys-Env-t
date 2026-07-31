BEGIN;

CREATE SCHEMA academic;
CREATE SCHEMA finance;
CREATE SCHEMA hr;

CREATE TABLE academic.students (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    registration_number VARCHAR(30) NOT NULL UNIQUE,
    first_name VARCHAR(80) NOT NULL,
    last_name VARCHAR(80) NOT NULL,
    email VARCHAR(254) NOT NULL,
    date_of_birth DATE,
    status VARCHAR(20) NOT NULL DEFAULT 'active'
        CHECK (status IN ('active', 'graduated', 'suspended', 'withdrawn')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE UNIQUE INDEX ux_students_email_ci
    ON academic.students ((lower(email)));
CREATE INDEX idx_students_name_search
    ON academic.students ((lower(last_name)), (lower(first_name)));

CREATE TABLE academic.courses (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    code VARCHAR(20) NOT NULL UNIQUE,
    name VARCHAR(150) NOT NULL,
    credit_units SMALLINT NOT NULL CHECK (credit_units BETWEEN 1 AND 12)
);

CREATE TABLE academic.enrollments (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    student_id BIGINT NOT NULL REFERENCES academic.students(id) ON DELETE RESTRICT,
    course_id BIGINT NOT NULL REFERENCES academic.courses(id) ON DELETE RESTRICT,
    semester VARCHAR(20) NOT NULL CHECK (semester IN ('first', 'second', 'summer')),
    academic_year VARCHAR(9) NOT NULL CHECK (academic_year ~ '^[0-9]{4}/[0-9]{4}$'),
    enrolled_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (student_id, course_id, semester, academic_year)
);

CREATE INDEX idx_enrollments_student_term
    ON academic.enrollments (student_id, academic_year, semester);

CREATE TABLE academic.grades (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    enrollment_id BIGINT NOT NULL UNIQUE
        REFERENCES academic.enrollments(id) ON DELETE CASCADE,
    score NUMERIC(5, 2) NOT NULL CHECK (score BETWEEN 0 AND 100),
    graded_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE finance.fee_types (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    code VARCHAR(30) NOT NULL UNIQUE,
    name VARCHAR(120) NOT NULL UNIQUE,
    description TEXT
);

CREATE TABLE finance.invoices (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    student_id BIGINT NOT NULL REFERENCES academic.students(id) ON DELETE RESTRICT,
    invoice_number VARCHAR(40) NOT NULL UNIQUE,
    issued_on DATE NOT NULL DEFAULT CURRENT_DATE,
    due_on DATE NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'unpaid'
        CHECK (status IN ('unpaid', 'part_paid', 'paid', 'cancelled')),
    CHECK (due_on >= issued_on)
);

CREATE INDEX idx_invoices_student_status
    ON finance.invoices (student_id, status);
CREATE INDEX idx_invoices_due_unpaid
    ON finance.invoices (due_on) WHERE status IN ('unpaid', 'part_paid');

CREATE TABLE finance.invoice_items (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    invoice_id BIGINT NOT NULL REFERENCES finance.invoices(id) ON DELETE CASCADE,
    fee_type_id BIGINT NOT NULL REFERENCES finance.fee_types(id) ON DELETE RESTRICT,
    description VARCHAR(200) NOT NULL,
    quantity INTEGER NOT NULL DEFAULT 1 CHECK (quantity > 0),
    unit_amount NUMERIC(12, 2) NOT NULL CHECK (unit_amount >= 0),
    UNIQUE (invoice_id, fee_type_id)
);

CREATE TABLE finance.payments (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    invoice_id BIGINT NOT NULL REFERENCES finance.invoices(id) ON DELETE RESTRICT,
    reference VARCHAR(60) NOT NULL UNIQUE,
    amount NUMERIC(12, 2) NOT NULL CHECK (amount > 0),
    payment_method VARCHAR(20) NOT NULL
        CHECK (payment_method IN ('cash', 'card', 'bank_transfer', 'mobile_money')),
    paid_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_payments_invoice_paid_at
    ON finance.payments (invoice_id, paid_at DESC);

CREATE TABLE hr.departments (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    code VARCHAR(20) NOT NULL UNIQUE,
    name VARCHAR(120) NOT NULL UNIQUE
);

CREATE TABLE hr.employees (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    employee_number VARCHAR(30) NOT NULL UNIQUE,
    department_id BIGINT NOT NULL REFERENCES hr.departments(id) ON DELETE RESTRICT,
    first_name VARCHAR(80) NOT NULL,
    last_name VARCHAR(80) NOT NULL,
    email VARCHAR(254) NOT NULL,
    hired_on DATE NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'active'
        CHECK (status IN ('active', 'on_leave', 'terminated')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE UNIQUE INDEX ux_employees_email_ci
    ON hr.employees ((lower(email)));
CREATE INDEX idx_employees_department_status
    ON hr.employees (department_id, status);

CREATE TABLE hr.payroll_periods (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    period_start DATE NOT NULL,
    period_end DATE NOT NULL,
    payment_date DATE NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'draft'
        CHECK (status IN ('draft', 'approved', 'paid')),
    CHECK (period_end >= period_start),
    CHECK (payment_date >= period_end),
    UNIQUE (period_start, period_end)
);

CREATE TABLE hr.payroll_entries (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    employee_id BIGINT NOT NULL REFERENCES hr.employees(id) ON DELETE RESTRICT,
    payroll_period_id BIGINT NOT NULL REFERENCES hr.payroll_periods(id) ON DELETE RESTRICT,
    gross_pay NUMERIC(12, 2) NOT NULL CHECK (gross_pay >= 0),
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (employee_id, payroll_period_id)
);

CREATE INDEX idx_payroll_entries_employee_period
    ON hr.payroll_entries (employee_id, payroll_period_id);

CREATE TABLE hr.payroll_deductions (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    payroll_entry_id BIGINT NOT NULL
        REFERENCES hr.payroll_entries(id) ON DELETE CASCADE,
    deduction_type VARCHAR(60) NOT NULL,
    amount NUMERIC(12, 2) NOT NULL CHECK (amount >= 0),
    UNIQUE (payroll_entry_id, deduction_type)
);

COMMIT;

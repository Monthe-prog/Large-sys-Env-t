BEGIN;

INSERT INTO academic.students (
    registration_number, first_name, last_name, email, date_of_birth
)
SELECT
    'STU-' || lpad(number::text, 5, '0'),
    'Student',
    'Number' || number,
    'student' || number || '@example.test',
    DATE '2000-01-01' + (number % 1000)
FROM generate_series(1, 2500) AS generated(number);

INSERT INTO academic.courses (code, name, credit_units) VALUES
    ('CSC101', 'Introduction to Computing', 4),
    ('CSC204', 'Database Systems', 4),
    ('MAT101', 'Discrete Mathematics', 3);

INSERT INTO academic.enrollments (student_id, course_id, semester, academic_year)
SELECT students.id, courses.id, 'first', '2026/2027'
FROM academic.students AS students
CROSS JOIN academic.courses AS courses
WHERE students.id <= 200 AND courses.code = 'CSC204';

INSERT INTO academic.grades (enrollment_id, score)
SELECT id, 75.00
FROM academic.enrollments
WHERE student_id <= 100;

INSERT INTO finance.fee_types (code, name, description) VALUES
    ('TUITION', 'Tuition', 'Semester tuition charge'),
    ('LAB', 'Laboratory', 'Laboratory usage charge');

INSERT INTO finance.invoices (student_id, invoice_number, issued_on, due_on)
SELECT
    id,
    'INV-2026-' || lpad(id::text, 5, '0'),
    DATE '2026-09-01',
    DATE '2026-09-30'
FROM academic.students
WHERE id <= 250;

INSERT INTO finance.invoice_items (
    invoice_id, fee_type_id, description, quantity, unit_amount
)
SELECT invoices.id, fee_types.id, '2026/2027 tuition', 1, 250000.00
FROM finance.invoices AS invoices
CROSS JOIN finance.fee_types AS fee_types
WHERE fee_types.code = 'TUITION';

INSERT INTO finance.payments (invoice_id, reference, amount, payment_method)
SELECT id, 'PAY-' || lpad(id::text, 5, '0'), 100000.00, 'mobile_money'
FROM finance.invoices
WHERE id <= 100;

INSERT INTO hr.departments (code, name) VALUES
    ('ACADEMIC', 'Academic Affairs'),
    ('FINANCE', 'Finance'),
    ('HR', 'Human Resources');

INSERT INTO hr.employees (
    employee_number, department_id, first_name, last_name, email, hired_on
)
SELECT
    'EMP-' || lpad(number::text, 5, '0'),
    ((number - 1) % 3) + 1,
    'Employee',
    'Number' || number,
    'employee' || number || '@example.test',
    DATE '2018-01-01' + (number % 2000)
FROM generate_series(1, 1500) AS generated(number);

INSERT INTO hr.payroll_periods (period_start, period_end, payment_date)
VALUES (DATE '2026-07-01', DATE '2026-07-31', DATE '2026-08-01');

INSERT INTO hr.payroll_entries (employee_id, payroll_period_id, gross_pay)
SELECT employees.id, periods.id, 350000.00
FROM hr.employees AS employees
CROSS JOIN hr.payroll_periods AS periods
WHERE employees.id <= 300;

INSERT INTO hr.payroll_deductions (payroll_entry_id, deduction_type, amount)
SELECT id, 'Income tax', 35000.00
FROM hr.payroll_entries;

COMMIT;

ANALYZE academic.students;
ANALYZE finance.invoices;
ANALYZE hr.employees;

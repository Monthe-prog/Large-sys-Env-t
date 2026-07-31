from pathlib import Path
import re
import unittest


DATABASE_DIR = Path(__file__).resolve().parents[1]
REPOSITORY_DIR = DATABASE_DIR.parent
SCHEMA_SQL = (DATABASE_DIR / "init" / "001_schema.sql").read_text(encoding="utf-8")
SEED_SQL = (DATABASE_DIR / "init" / "002_seed.sql").read_text(encoding="utf-8")
ERD_DIR = REPOSITORY_DIR / "docs" / "erd"
COMPOSE_FILE = (REPOSITORY_DIR / "docker-compose.yml").read_text(encoding="utf-8")
SCRIPT_DIR = REPOSITORY_DIR / "scripts" / "database"


class DatabaseSchemaTests(unittest.TestCase):
    def test_all_module_schemas_exist(self):
        for schema in ("academic", "finance", "hr"):
            self.assertRegex(SCHEMA_SQL, rf"CREATE SCHEMA\s+{schema}\s*;")

    def test_expected_normalized_tables_exist(self):
        expected_tables = {
            "academic": {"students", "courses", "enrollments", "grades"},
            "finance": {"fee_types", "invoices", "invoice_items", "payments"},
            "hr": {
                "departments",
                "employees",
                "payroll_periods",
                "payroll_entries",
                "payroll_deductions",
            },
        }

        for schema, tables in expected_tables.items():
            for table in tables:
                self.assertIn(f"CREATE TABLE {schema}.{table}", SCHEMA_SQL)

    def test_foreign_keys_connect_related_entities(self):
        references = re.findall(r"REFERENCES\s+([a-z_]+\.[a-z_]+)\s*\(", SCHEMA_SQL)
        self.assertGreaterEqual(len(references), 10)
        self.assertIn("academic.students", references)
        self.assertIn("finance.invoices", references)
        self.assertIn("hr.employees", references)

    def test_explicit_indexes_cover_frequently_searched_tables(self):
        index_tables = set(
            re.findall(
                r"CREATE\s+(?:UNIQUE\s+)?INDEX\s+[a-z0-9_]+\s+ON\s+([a-z_]+\.[a-z_]+)",
                SCHEMA_SQL,
                flags=re.IGNORECASE,
            )
        )
        self.assertIn("academic.students", index_tables)
        self.assertIn("finance.invoices", index_tables)
        self.assertIn("hr.employees", index_tables)

    def test_seed_data_covers_every_module(self):
        for schema in ("academic", "finance", "hr"):
            self.assertIn(f"INSERT INTO {schema}.", SEED_SQL)

    def test_compose_starts_postgres_with_initialization_scripts(self):
        self.assertIn("database:", COMPOSE_FILE)
        self.assertIn("postgres:17-alpine", COMPOSE_FILE)
        self.assertIn("./database/init:/docker-entrypoint-initdb.d:ro", COMPOSE_FILE)
        self.assertIn("postgres-data:/var/lib/postgresql/data", COMPOSE_FILE)

    def test_backup_and_restore_commands_are_scripted(self):
        backup = (SCRIPT_DIR / "backup.ps1").read_text(encoding="utf-8")
        restore = (SCRIPT_DIR / "restore.ps1").read_text(encoding="utf-8")
        demonstration = (SCRIPT_DIR / "demo-backup-restore.ps1").read_text(
            encoding="utf-8"
        )

        self.assertIn("pg_dump", backup)
        self.assertIn("pg_restore", restore)
        self.assertIn("DELETE FROM academic.students", demonstration)
        self.assertIn("afterRestore", demonstration)

    def test_each_module_has_an_erd_with_matching_tables(self):
        module_tables = {
            "academic": ("STUDENTS", "COURSES", "ENROLLMENTS", "GRADES"),
            "finance": ("FEE_TYPES", "INVOICES", "INVOICE_ITEMS", "PAYMENTS"),
            "hr": (
                "DEPARTMENTS",
                "EMPLOYEES",
                "PAYROLL_PERIODS",
                "PAYROLL_ENTRIES",
                "PAYROLL_DEDUCTIONS",
            ),
        }

        for module, tables in module_tables.items():
            erd = (ERD_DIR / f"{module}.md").read_text(encoding="utf-8")
            self.assertIn("erDiagram", erd)
            for table in tables:
                self.assertIn(table, erd)


if __name__ == "__main__":
    unittest.main()

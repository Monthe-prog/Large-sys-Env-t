# Branching convention

All changes must be made on a short-lived branch and merged into `main` through
a pull request. Do not commit feature work directly to `main`.

## Naming rule

- `feature/<short-description>` for new work
- `fix/<short-description>` for bug fixes
- `docs/<short-description>` for documentation-only changes

Examples: `feature/week-1-authentication`, `feature/week-2-database`,
`feature/week-3-api-gateway`, and `fix/login-validation`.

## Team workflow

1. Pull the latest `main`.
2. Create a correctly named branch.
3. Make and test a focused change.
4. Push the branch and open a pull request into `main`.
5. Ask at least one other group member to review it before merging.

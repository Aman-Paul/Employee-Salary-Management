# Performance Notes

## Seed Script

The seed script is designed for repeated engineer use:

- Reads `data/first_names.txt` and `data/last_names.txt` once.
- Generates full names by combining first and last names.
- Uses one transaction for the full replacement seed.
- Uses a prepared insert statement.
- Resets IDs for deterministic local data.

On this machine, `npm run seed` inserted 10,000 employees in `38ms`.

## Querying

The schema adds indexes for:

- country filtering
- country plus job-title insights
- name lookup

The employee list endpoint is paginated and caps page size at 100 to keep the UI responsive with a 10,000 employee dataset.


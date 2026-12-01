# Tebiby Project Guidelines & Performance Profile

## Performance profile
- Tier: M/L (decided 2026-11-29)
- Expected users (6 months): >10,000 (Hospitals, medical centers & clinics)
- Biggest growing tables: appointments, queue_tickets, medical_records, prescriptions (>500k rows/year)
- Freshness needs: Mostly static content (with selective live sync for queue tracking)
- Infra budget: Current stack (MySQL + local/database cache, no external paid services)
- Always use the `speed-engineer` skill when touching DB queries/schema, lists, data fetching, images or loading states.

# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users
Primary: job candidates (Turkey-focused, Turkish and English speakers) building a career profile, uploading CVs, getting CV analysis, practicing interviews and following a roadmap toward career goals.
Secondary: employers/companies that post jobs, review applicants and candidates through a company workspace.

## Product Purpose
CareerPath helps candidates grow their careers and get hired: structured profile (experience, education, certificates, projects, CVs), AI-assisted CV analysis, interview practice, skills and roadmap guidance, and a job marketplace connecting them with companies. Success is a candidate with a stronger CV and profile who applies to relevant jobs.

## Positioning
Career growth guidance combined with privacy-first data handling: CV and profile files live in private per-user storage, deletions are soft with documented retention, and account closure follows a retention policy. A job board alone does not offer the guidance; a CV checker alone does not offer the marketplace or the data care.

## Operating Context
React web app (apps/web) with an ASP.NET Core 8 API (apps/api), Supabase auth/storage/database, Gemini for CV analysis (server-side key only). Deployed via Render. Users move between onboarding, profile management, CV analysis and job browsing; employers use a separate company workspace.

## Capabilities and Constraints
- Bilingual: all UI and legal pages in Turkish and English.
- Strict data privacy: private per-user file storage, soft delete (docs/SOFT_DELETE.md), CV data transfer documented in docs/CV_VERI_AKTARIMI.md.
- CV analysis capped at 2 per candidate per day (Turkey time), enforced in API and database; UI shows remaining quota and never shows fake sample scores.
- Uploads: PDF/DOCX CVs; JPG/PNG profile photos up to 20 MB, stored at most 3 MB.
- Git flow: main stable, develop ongoing, feature/<name> branches.

## Brand Commitments
Name: CareerPath. No further voice or identity commitments confirmed.

## Evidence on Hand
Real app code under apps/web/src/features (auth, cv, dashboard, interview, legal, marketplace, onboarding, profile, resources, roadmap, skills). No testimonials, press or benchmarks recorded; do not fabricate them.

## Product Principles
- Candidate first: every screen serves the job seeker's next step.
- Privacy is visible: explain what happens to data and files plainly.
- Honest results: show real analysis and real quotas, never placeholder scores.
- Equal Turkish and English experience.
- Employers are served without compromising candidate control of their data.

# Vowly Admin Workspace
- Replace the radio-tab dashboard and duplicated launch checklist with a server-rendered, deep-linkable workspace. Lead with real operational metrics and a short list of recent projects; group navigation by work, not table names.
- Give login, activity overview, panel controls and the project editor their own warm-paper / graphite design system. Mobile uses a collapsible navigation and retains full editor functionality. Keep existing APIs/auth, guarded mutations and live preview.
- Fetch domain-specific records only for the section that renders them. No schema or public design changes.
- Red/green a loopback browser journey through sign-in, section links, project search, visual preview, settings, catalog, sign-out, and anonymous redirects. Validate the build, suite and prod rollout without logging into production.

# Passwordless testing with the existing admin design

- /admin defaults to one-click demo entry. /admin?mode=protected retains the real login.
- /admin/demo uses the revisions from the existing AdminWorkspace. Only built-in fictional records and namespaced browser storage. No privileged session, database, outbound messaging, integrations, or payment calls.
- Exercise local invitations and editor, client plans, editable catalog/promo/content/email, simulated integrations, analytics and audit log. Provide explicit reset and honest local-only wording.
- Verify protected redirects and real login, demo edits/reload/reset, isolated browser contexts, zero live API calls, mobile layout and guest regression before deployment.

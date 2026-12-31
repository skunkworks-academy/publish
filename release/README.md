# Microsoft catalogue preview

The authoritative endpoint is `GET https://api.skunkworksacademy.com/api/release`, owned by the Academy Portal Azure Function. The static site uses the existing delegated Microsoft sign-in configuration. Production identity configuration must be verified against the actual Entra application and central SSO contract; do not guess redirect URIs or application identifiers.

The response must have `publicationEnabled: false`, a request reference, version, and the four configured Microsoft course results. Record titles and publication flags must originate from actual Dataverse reads; unknown values remain null. A verified result is not an entitlement or proof of public catalogue visibility. Absent, unpublished, duplicate and conflicting records require separate review.

The legacy standalone `server.mjs` is intentionally retired (GET 410, mutation methods 405). Do not deploy it or configure Dataverse credentials against it. The canonical function requires the existing publisher role and dedicated least-privilege read-only cross-tenant Dataverse application user, with its credential secured in Key Vault. No publication, sample data or schema changes are authorised by this preview.

Run `node release/test.mjs` and `python3 scripts/validate_site.py` locally. Live authenticated preview and course-level publication approval are separate release gates.

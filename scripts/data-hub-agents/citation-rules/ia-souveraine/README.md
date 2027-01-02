# Sovereign AI offline replay

The page test checks all 30 IDs, both editorial URLs, both displayed figures
and every non-null numeric field. The Commission sites test reuses the
published connector and counts factories and antennas separately. The
prepared timeline, penalties and catalogue connectors run through `scan`
against pinned captures.

Each source extract is a contiguous byte slice with its own SHA-256 and an
archive pin in `index.ts`. For the PDF sources, the slice comes from the
unmodified output of `pdftotext -layout - -` on the uncompressed archived
PDF. Replay always regenerates that output and checks the slice. CI installs
`poppler-utils` before running the Bun suite. Install Poppler locally to run
these tests. The ANSSI extract covers the complete
qualified-services table on pages 79 and 80. It counts one service per
distinct decision ID and uses the qualification start date for the 2026
subtotal.

The Commission passage supports 2 December 2027 for the published high-risk
AI date. The same capture gives regulated products in Annex I a separate
transition deadline of 2 August 2028.

The archived Bpifrance capture has a same-site `?lang=fra` redirect. Replay
requires that exact destination and the original cited URL in the metadata.
Article 99 and the Alice Recoque budget preserve exact EUR tokens with spaces
or HTML nonbreaking spaces and divide by 1,000,000 for the editorial millions.
The Alice Recoque press release verifies the budget and calls it Europe's
newest exascale system. The passage leaves the displayed claim of second place unconfirmed. The Choose France total adds the four project
amounts in tenths of a billion EUR.

The page rules run through the repository's existing Bun test step. Adding
them to the shared citation list also requires updating the fixed count in
`citations.test.ts`. The shared citation verifier currently has pricing-only
editorial checks and a fixture directory allowlist. Production registration of
the prepared connectors requires the shared registry and the sovereign
`figure` field in the frozen editorial inputs. These changes are outside
this preparatory branch.

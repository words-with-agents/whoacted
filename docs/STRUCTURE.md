# Whoacted documentation

A developer needs to show who changed a draft on a shared account. The README shows three writers. The guide explains what to store and what each reader may see. Each example starts in a separate npm project and prints a result.

Site total: at most 697 words of prose and tables

| Page | Kind | Title | Budget | Holds |
| --- | --- | --- | ---: | --- |
| `README.md` | entry | whoacted | 190 | Install the package, identify three writers and compare which session IDs the account holder and an anonymous reader see. Link to the guide, specification and agent instructions. Keep contributor commands separate. |
| `guide-extract.md` | guide | Record a change and protect the session | 435 | Walk through one change and two readers. Cover server responsibilities, reader access, all five functions, link handling and agent handoffs. |

For the guide, measure the contents of `main` in `docs/index.html` as `guide-extract.md`. Count the definition list and footer as prose. Keep the four anchors `#record`, `#privacy`, `#api` and `#agents`.

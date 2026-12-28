# Free limits and cost

Checked again on **28 December 2026** on the providers' own pages. Check once more before any later release.

| Limit | Free | Expected after one year | Source |
|---|---|---|---|
| Firestore reads | 50,000 a day | about 12,100 | https://firebase.google.com/docs/firestore/quotas |
| Firestore writes | 20,000 a day | about 160 | same |
| Firestore deletes | 20,000 a day | under 200 | same |
| Firestore storage | 1 GiB | about 70 MB | same |
| Firestore data out | 10 GiB a month | under 1 GiB | same |
| Free databases | one per project | one | same |
| Document size | 1 MiB | under 300 KB | same |
| GitHub Pages site | 1 GB | about 2 MB | https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits |
| GitHub Pages traffic | 100 GB a month, soft | under 1 GB | same |
| Sign-in users | 50,000 a month | 1 | https://firebase.google.com/pricing, read on 28 December 2026 for the design, not read again |
| GitHub Actions | free for public repositories | a few runs | https://docs.github.com, read for the design, not read again |

- **No payment method, no charge.** On Spark, Google refuses further use instead of charging. If a screen asks for a card, stop.
- **At a limit** Jarvis keeps working on each device, keeps what is unsent, and says so on the home screen. Quotas reset around midnight Pacific time (12:30 or 13:30 in India). Google's pages differ on whether a Spark project may pause for longer.
- **A restore** writes every record once and reads it back. Up to about 20,000 records fit into one day; a larger one continues the next day.
- Settings shows the number of records and the estimated reads.

These figures are estimates, not measurements.

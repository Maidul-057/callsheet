# Callsheet

A football prediction site. Follow your teams, predict their matches before kick-off, see expert calls after you lock yours, and compare points with experts and friends.

## Stack
- Next.js (App Router), plain JavaScript
- MongoDB Atlas (database `callsheet`)
- API-Football (v3.football.api-sports.io) for fixtures, results, H2H, line-ups, injuries and win %
- Web Push for reminders and line-up alerts

## Environment variables
| Name | What it is |
| --- | --- |
| `MONGODB_URI` | MongoDB connection string |
| `MONGODB_DB` | Database name (`callsheet`) |
| `API_FOOTBALL_KEY` | API-Football key |
| `AUTH_SECRET` | Secret for login cookies |
| `CRON_SECRET` | Protects `/api/cron` |
| `NEXT_PUBLIC_VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_EMAIL` | Web Push keys |

## Points
- Exact score: +3
- Correct result: +1
- Upset pick (the result the data model rates least likely) that comes true: points x2

## Cron
`/api/cron?key=CRON_SECRET` settles finished matches and sends reminders and line-up alerts. Call it every 10-15 minutes (for example from cron-job.org). Vercel also calls it once a day.

## Run locally
```
npm install
npm run dev
```

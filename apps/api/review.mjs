import { open, review, roles } from './store.mjs'
const db = open()
const [action, id, ...reason] = process.argv.slice(2)
if (action === 'list') {
  const rows = db
    .prepare(
      "SELECT c.*,m.handle FROM claims c JOIN members m ON c.member=m.id WHERE status IN ('pending','approved') ORDER BY created",
    )
    .all()
  console.log(
    JSON.stringify(
      rows.map((c) => ({ ...c, credit: roles.get(c.role) })),
      null,
      2,
    ),
  )
} else {
  console.log(review(db, id, action, reason.join(' ')))
}
db.close()

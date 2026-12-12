import { getPayload } from 'payload'
import config from './payload.config'
const db = await getPayload({ config })
async function first(
  collection: string,
  key: string,
  value: string,
  data: Record<string, unknown>,
) {
  const existing = await db.find({
    collection,
    overrideAccess: true,
    where: { [key]: { equals: value } },
    limit: 1,
  })
  return (
    existing.docs[0] ||
    (await db.create({
      collection,
      overrideAccess: true,
      data: { ...data, [key]: value },
    }))
  )
}
try {
  const author = await first('authors', 'slug', 'amerisatsu', {
    name: 'Amerisatsu Editorial',
  })
  const category = await first('categories', 'slug', 'field-notes', {
    name: 'Field notes',
  })
  const stories = [
    [
      'where-to-start-with-mighty-morphin',
      'Which Mighty Morphin #1 should you read?',
      'The title on the cover only tells half the story. Check the year and the series name before choosing an issue.',
      'Reading guide',
      'series',
      'pr-mighty-morphin',
      'Mighty Morphin Power Rangers',
      [
        'Start with the 2016 Mighty Morphin Power Rangers run if you want to follow Tommy as he finds his place on the team. Issue zero comes before the first numbered issue.',
        'In 2020 the story split across two books. Mighty Morphin follows the team on Earth. Power Rangers follows Jason, Zack and Trini as the Omega Rangers. Read the opening issues of both to see the split from each side.',
        'When the original title returns at issue 100, the numbering jumps. You haven’t lost a stack of issues between 55 and 100. The parallel runs fill that stretch.',
      ],
    ],
    [
      'food-fight-pudgy-pig',
      'Why Pudgy Pig belongs at a food festival',
      'Food Fight puts the Rangers in a room full of the one thing their opponent can’t resist.',
      'Episode review',
      'entry',
      's01e02',
      'Food Fight',
      [
        'A food festival gives Rita a target and gives the Rangers a clue. Pudgy Pig can swallow their weapons, but his appetite makes him predictable.',
        'Watch how the team changes tactics once they spot the food he avoids. The solution comes from the same table that made the festival a tempting target.',
      ],
    ],
  ] as const
  for (const [
    slug,
    title,
    dek,
    format,
    kind,
    key,
    name,
    paragraphs,
  ] of stories) {
    const ref = await first('archive-links', 'key', key, { kind, name })
    const body = {
      root: {
        type: 'root',
        version: 1,
        direction: 'ltr',
        format: '',
        indent: 0,
        children: paragraphs.map((text) => ({
          type: 'paragraph',
          format: '',
          version: 1,
          direction: 'ltr',
          indent: 0,
          children: [
            {
              type: 'text',
              text,
              version: 1,
              format: 0,
              mode: 'normal',
              detail: 0,
              style: '',
            },
          ],
        })),
      },
    }
    await first('posts', 'slug', slug, {
      title,
      dek,
      format,
      authors: [author.id],
      categories: [category.id],
      references: [ref.id],
      body,
      _status: 'published',
      publishedAt: new Date().toISOString(),
    })
  }
  console.log(
    'Published',
    (await db.find({ collection: 'posts', overrideAccess: false })).totalDocs,
  )
} finally {
  await db.destroy()
}
process.exit(0)

import {
  buildConfig,
  type Access,
  type Where,
  type CollectionConfig,
  type Field,
} from 'payload'
import { sqliteAdapter } from '@payloadcms/db-sqlite'
import { lexicalEditor } from '@payloadcms/richtext-lexical'
const role = (u: unknown) => (u as { role?: string } | null)?.role || ''
import path from 'node:path'
const secret = process.env.PAYLOAD_SECRET
if (!secret) throw Error('Provide PAYLOAD_SECRET for the editorial workspace')
const editor: Access = ({ req }) => ['admin', 'editor'].includes(role(req.user))
const admin: Access = ({ req }) => role(req.user) === 'admin'
const staff: Access = ({ req }) => !!req.user
const slug: Field = {
  name: 'slug',
  type: 'text',
  unique: true,
  index: true,
  required: true,
  validate: (v: string | null | undefined) =>
    (!!v && /^[a-z0-9]+(-[a-z0-9]+)*$/.test(v)) ||
    'Use lowercase words separated by hyphens.',
}
const library = {
  read: () => true,
  create: editor,
  update: editor,
  delete: admin,
}
const media: CollectionConfig = {
  slug: 'media',
  access: library,
  upload: {
    staticDir: path.resolve('uploads'),
    mimeTypes: ['image/jpeg', 'image/png', 'image/webp', 'image/avif'],
  },
  fields: [
    { name: 'alt', type: 'text', required: true },
    { name: 'credit', type: 'text', required: true },
    { name: 'rights', type: 'text', required: true },
    { name: 'sourceURL', type: 'text' },
  ],
}
const posts: CollectionConfig = {
  slug: 'posts',
  admin: {
    useAsTitle: 'title',
    defaultColumns: ['title', 'format', '_status', 'publishedAt', 'updatedAt'],
  },
  versions: { drafts: { autosave: { interval: 2000 } }, maxPerDoc: 50 },
  access: {
    read: ({ req }) =>
      req.user
        ? true
        : ({
            and: [
              { _status: { equals: 'published' } },
              { publishedAt: { less_than_equal: new Date().toISOString() } },
            ],
          } as Where),
    create: staff,
    update: ({ req }) =>
      role(req.user) === 'writer'
        ? ({
            and: [
              { owner: { equals: req.user!.id } },
              { _status: { equals: 'draft' } },
            ],
          } as Where)
        : ['admin', 'editor'].includes(role(req.user)),
    delete: admin,
    readVersions: staff,
  },
  hooks: {
    beforeChange: [
      ({ data, req, originalDoc, operation }) => {
        if (operation === 'create') data.owner = req.user?.id
        if (
          role(req.user) === 'writer' &&
          (data._status === 'published' || originalDoc?._status === 'published')
        )
          throw Error('An editor must publish or revise a live story.')
        if (
          data._status === 'published' &&
          !data.publishedAt &&
          !originalDoc?.publishedAt
        )
          data.publishedAt = new Date().toISOString()
        return data
      },
    ],
  },
  fields: [
    { name: 'title', type: 'text', required: true, maxLength: 150 },
    slug,
    {
      name: 'owner',
      type: 'relationship',
      relationTo: 'staff',
      admin: { hidden: true },
      access: { update: () => false, read: ({ req }) => !!req.user },
    },
    {
      type: 'tabs',
      tabs: [
        {
          label: 'Story',
          fields: [
            { name: 'dek', type: 'textarea', required: true, maxLength: 360 },
            {
              name: 'format',
              type: 'select',
              required: true,
              options: [
                'News',
                'Feature',
                'Interview',
                'Episode review',
                'Reading guide',
                'Comic review',
                'Collector guide',
                'Opinion',
              ],
            },
            {
              name: 'authors',
              type: 'relationship',
              relationTo: 'authors',
              hasMany: true,
              required: true,
            },
            { name: 'hero', type: 'upload', relationTo: 'media' },
            {
              name: 'body',
              type: 'richText',
              editor: lexicalEditor(),
              required: true,
            },
            {
              name: 'extras',
              type: 'blocks',
              blocks: [
                {
                  slug: 'gallery',
                  fields: [
                    {
                      name: 'photos',
                      type: 'upload',
                      relationTo: 'media',
                      hasMany: true,
                      required: true,
                    },
                  ],
                },
                {
                  slug: 'pullQuote',
                  fields: [
                    { name: 'quote', type: 'textarea', required: true },
                    { name: 'attribution', type: 'text', required: true },
                  ],
                },
                {
                  slug: 'verdict',
                  fields: [
                    {
                      name: 'score',
                      type: 'number',
                      min: 0,
                      max: 10,
                      required: true,
                    },
                    { name: 'rationale', type: 'textarea', required: true },
                  ],
                },
                {
                  slug: 'spoiler',
                  fields: [
                    { name: 'warning', type: 'text', required: true },
                    { name: 'reveal', type: 'textarea', required: true },
                  ],
                },
              ],
            },
          ],
        },
        {
          label: 'Archive',
          fields: [
            {
              name: 'categories',
              type: 'relationship',
              relationTo: 'categories',
              hasMany: true,
            },
            { name: 'tags', type: 'text', hasMany: true },
            {
              name: 'references',
              type: 'relationship',
              relationTo: 'archive-links',
              hasMany: true,
            },
            {
              name: 'relatedPosts',
              type: 'relationship',
              relationTo: 'posts',
              hasMany: true,
            },
            {
              name: 'sources',
              type: 'array',
              fields: [
                { name: 'label', type: 'text', required: true },
                {
                  name: 'url',
                  type: 'text',
                  required: true,
                  validate: (v: string | null | undefined) =>
                    (!!v && /^https:\/\//.test(v)) || 'Enter an HTTPS link.',
                },
              ],
            },
          ],
        },
        {
          label: 'Publishing',
          fields: [
            {
              name: 'publishedAt',
              type: 'date',
              index: true,
              admin: {
                description:
                  'Future dates keep published posts hidden until this time.',
                date: { pickerAppearance: 'dayAndTime' },
              },
            },
            { name: 'featured', type: 'checkbox', index: true },
            { name: 'discussionLocked', type: 'checkbox' },
            {
              name: 'corrections',
              type: 'array',
              fields: [
                { name: 'date', type: 'date', required: true },
                { name: 'note', type: 'textarea', required: true },
              ],
            },
            {
              name: 'editorNotes',
              type: 'textarea',
              access: { read: ({ req }) => !!req.user },
            },
            {
              name: 'seo',
              type: 'group',
              fields: [
                { name: 'title', type: 'text', maxLength: 70 },
                { name: 'description', type: 'textarea', maxLength: 180 },
                { name: 'socialImage', type: 'upload', relationTo: 'media' },
                { name: 'noIndex', type: 'checkbox' },
              ],
            },
          ],
        },
      ],
    },
  ],
}
export default buildConfig({
  secret,
  editor: lexicalEditor(),
  admin: {
    user: 'staff',
    importMap: {
      baseDir: process.cwd(),
      importMapFile: path.resolve('app/admin/importMap.js'),
    },
  },
  db: sqliteAdapter({
    client: { url: process.env.PAYLOAD_DB || 'file:journal.sqlite' },
    push: process.env.NODE_ENV !== 'production',
  }),
  collections: [
    {
      slug: 'staff',
      auth: true,
      access: { create: admin, delete: admin, read: admin, update: admin },
      fields: [
        {
          name: 'role',
          type: 'select',
          options: ['admin', 'editor', 'writer'],
          required: true,
          defaultValue: 'writer',
          access: { update: ({ req }) => role(req.user) === 'admin' },
        },
      ],
      hooks: {
        beforeChange: [
          async ({ data, operation, req }) => {
            if (
              operation === 'create' &&
              !(
                await req.payload.count({
                  collection: 'staff',
                  req,
                  overrideAccess: true,
                })
              ).totalDocs
            )
              data.role = 'admin'
            return data
          },
        ],
      },
    },
    media,
    {
      slug: 'authors',
      access: library,
      admin: { useAsTitle: 'name' },
      fields: [
        { name: 'name', type: 'text', required: true },
        slug,
        { name: 'bio', type: 'textarea' },
        { name: 'portrait', type: 'upload', relationTo: 'media' },
      ],
    },
    {
      slug: 'categories',
      access: library,
      admin: { useAsTitle: 'name' },
      fields: [
        { name: 'name', type: 'text', required: true },
        slug,
        { name: 'parent', type: 'relationship', relationTo: 'categories' },
      ],
    },
    {
      slug: 'archive-links',
      access: library,
      admin: { useAsTitle: 'name' },
      fields: [
        { name: 'name', type: 'text', required: true },
        {
          name: 'kind',
          type: 'select',
          options: ['series', 'season', 'entry', 'actor', 'comic', 'toy'],
          required: true,
        },
        { name: 'key', type: 'text', required: true, index: true },
      ],
    },
    posts,
  ],
})

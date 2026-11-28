export const profile = {
  name: 'Uthman Adebola',
  role: 'Software engineer · curious by nature',
  headline: 'Curiosity, in progress.',
  shortBio: 'I like understanding things. And building them.',
  biography: 'I care about thoughtful interfaces, dependable systems, and the quiet craft of making something feel simple after the hard thinking is done.',
  location: 'Somewhere with good coffee',
  email: 'hello@example.com',
  availability: 'Open to thoughtful collaborations',
  education: [{ qualification: 'Your course or learning path', institution: 'Add your institution', year: 'YOUR STORY' }],
  interests: ['Thoughtful interfaces', 'Dependable systems', 'Creative experiments'],
  socialLinks: [{ label: 'GitHub', url: '' }, { label: 'LinkedIn', url: '' }],
}

// Projects are managed exclusively through the portfolio API.
// Keeping this empty prevents draft/sample content from appearing when the API is unavailable.
export const projects = []

export const articles = [
  {
    id: 'making-room-to-notice',
    slug: 'making-room-to-notice',
    title: 'Making room to notice',
    excerpt: 'A few thoughts on designing software that leaves people a little breathing room.',
    date: '2026-03-18',
    readTime: '4 min read',
    tags: ['Design', 'Process'],
    body: [
      'Good tools do not need to fill every quiet moment. Sometimes the most useful thing an interface can do is make the next step clear, then get out of the way.',
      'This note is a placeholder for a real reflection. It is a reminder to write about the details behind a decision: what felt noisy, what was removed, and what became easier to understand.',
      'The best version of a portfolio should sound like its owner. Replace these sample paragraphs with your own voice before publishing.',
    ],
  },
  {
    id: 'the-smallest-useful-thing',
    slug: 'the-smallest-useful-thing',
    title: 'The smallest useful thing',
    excerpt: 'Starting with the smallest complete slice can make a big idea easier to learn from.',
    date: '2025-11-04',
    readTime: '3 min read',
    tags: ['Engineering', 'Learning'],
    body: [
      'A prototype is most helpful when it answers a real question. Before adding another feature, it can be worth asking which uncertainty the next change will help resolve.',
      'This sample entry stands in for an article about building in small, complete slices. Replace it with a note from your own practice.',
    ],
  },
  {
    id: 'notes-from-a-side-project',
    slug: 'notes-from-a-side-project',
    title: 'Notes from a side project',
    excerpt: 'What an unfinished project can teach you about the questions you keep returning to.',
    date: '2025-06-12',
    readTime: '5 min read',
    tags: ['Reflection', 'Making'],
    body: [
      'A side project does not need to become a product to be useful. It can be a place to follow a question, learn a tool, or make a small thing that brings an idea into focus.',
      'This is sample journal content. Add a real story, a useful detail, and the lesson you want a future reader to take with them.',
    ],
  },
]

export const explorations = [
  {
    number: '01',
    title: 'Interfaces for slowing down',
    type: 'Ongoing question',
    description: 'What does a digital space feel like when it is designed to make room, not take it?',
    art: 'orbit',
  },
  {
    number: '02',
    title: 'A tiny desk observatory',
    type: 'Weekend experiment',
    description: 'A small sensor, a few dots on a screen, and an excuse to look closer at the weather.',
    art: 'weather',
  },
  {
    number: '03',
    title: 'Notes from the margins',
    type: 'Reading list',
    description: 'Fragments from books, conversations and the unexpected connections between them.',
    art: 'notes',
  },
]

export function normalizeCollection(payload) {
  if (Array.isArray(payload)) return payload
  if (Array.isArray(payload?.content)) return payload.content
  if (Array.isArray(payload?.items)) return payload.items
  if (Array.isArray(payload?.data)) return payload.data
  return []
}

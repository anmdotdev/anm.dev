import { describe, expect, test } from 'bun:test'

import { createComment, deleteComment, getComments } from 'lib/db/comments'
import { addLikes, addView, getReactions, toggleDislike } from 'lib/db/reactions'

// `tests/setup.ts` points the database at memory, so nothing here touches real data.
const AUTHOR = 'author-id'
const VISITOR = 'visitor-id'

const createTestComment = (slug: string, parentId?: number) =>
  createComment({
    authorEmail: 'private@example.com',
    authorName: 'Ada',
    content: 'Hello',
    fingerprint: AUTHOR,
    parentId,
    slug,
  })

describe('comments', () => {
  test('never expose the email or the id that authorizes deletion', async () => {
    const created = await createTestComment('privacy')
    const serialized = JSON.stringify([created, await getComments('privacy', VISITOR)])

    expect(serialized).not.toContain('private@example.com')
    expect(serialized).not.toContain(AUTHOR)
  })

  test('are flagged as owned only for their author', async () => {
    await createTestComment('ownership')

    const [forAuthor] = await getComments('ownership', AUTHOR)
    const [forVisitor] = await getComments('ownership', VISITOR)
    const [forAnonymous] = await getComments('ownership')
    expect(forAuthor.is_owner).toBe(true)
    expect(forVisitor.is_owner).toBe(false)
    expect(forAnonymous.is_owner).toBe(false)
  })

  test('can only be deleted by their author, on their own post, along with replies', async () => {
    const parent = await createTestComment('deletion')
    await createTestComment('deletion', parent.id)

    expect(await deleteComment('deletion', parent.id, VISITOR)).toBe(false)
    expect(await deleteComment('other-post', parent.id, AUTHOR)).toBe(false)
    expect(await getComments('deletion')).toHaveLength(2)

    expect(await deleteComment('deletion', parent.id, AUTHOR)).toBe(true)
    expect(await getComments('deletion')).toHaveLength(0)
  })

  test('keep threads one level deep', async () => {
    const parent = await createTestComment('threads')
    const reply = await createTestComment('threads', parent.id)
    const nestedReply = await createTestComment('threads', reply.id)

    expect(nestedReply.parent_id).toBe(parent.id)
  })
})

test('reactions are counted per post and dislikes toggle per visitor', async () => {
  await addView('reactions')
  await addLikes('reactions', VISITOR, 3)
  await toggleDislike('reactions', VISITOR)
  expect(await getReactions('reactions', VISITOR)).toEqual({
    dislikes: 1,
    likes: 3,
    userDisliked: true,
    views: 1,
  })
  expect((await getReactions('reactions', AUTHOR)).userDisliked).toBe(false)

  await toggleDislike('reactions', VISITOR)
  expect((await getReactions('reactions', VISITOR)).dislikes).toBe(0)
})

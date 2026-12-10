type RelatedPost = {
  slug: string
  tags: readonly string[]
  category: string
}

const normalize = (value: string) => value.trim().toLowerCase()

export function getRelatedPosts<T extends RelatedPost>(
  post: RelatedPost,
  posts: readonly T[],
  limit = 2
): T[] {
  const tags = new Set(post.tags.map(normalize))

  return posts
    .filter((item) => item.slug !== post.slug)
    .map((item, index) => {
      const sharedTags = [...new Set(item.tags.map(normalize))]
        .filter((tag) => tags.has(tag)).length
      const sameCategory = normalize(item.category) === normalize(post.category)
      return { item, index, score: sharedTags * 2 + Number(sameCategory) }
    })
    .sort((a, b) => b.score - a.score || a.index - b.index)
    .slice(0, Math.max(0, Math.floor(limit)))
    .map(({ item }) => item)
}

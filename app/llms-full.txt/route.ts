import { getBlogPosts } from 'lib/blog/posts'
import { JOURNEY_ACHIEVEMENTS, JOURNEY_ENTRIES } from 'lib/journey'
import { EXPERIENCE_YEARS_LABEL } from 'lib/profile'
import { isOpenSourceProject, PROJECTS } from 'lib/projects'

export const revalidate = 300

export const GET = () => {
  const posts = getBlogPosts()

  const blogContent = posts
    .map(
      (post) => `### ${post.title}

- URL: https://anm.dev/blog/${post.slug}
- Date: ${post.date}
- Tags: ${post.tags.join(', ')}
- Reading Time: ${post.readingTime}
- Summary: ${post.summary}

${post.plainText}

---`,
    )
    .join('\n\n')

  const journeyContent = JOURNEY_ENTRIES.map(
    (entry) =>
      `- **${entry.role}** at ${entry.company} (${entry.startDate} – ${entry.endDate}) — ${entry.location}${entry.description ? `\n  ${entry.description}` : ''}`,
  ).join('\n')

  const achievementsContent = JOURNEY_ACHIEVEMENTS.map(
    (a) => `- **${a.title}** (${a.date}): ${a.description}`,
  ).join('\n')

  const projectsContent = PROJECTS.map(
    (p) =>
      `- **${p.name}**: ${p.description} — ${isOpenSourceProject(p) ? `GitHub: ${p.githubOrgName}/${p.githubRepoName}` : `Website: ${p.siteUrl}`} — Tags: ${p.tags.map((t) => t.label).join(', ')}`,
  ).join('\n')

  const content = `# anm.dev — Full Site Content

> This is the complete content of anm.dev, the personal website and blog of Anmol Mahatpurkar.

## About

Anmol Mahatpurkar is a software engineer based in Mumbai, India, with ${EXPERIENCE_YEARS_LABEL} of experience. He specializes in React, TypeScript, design systems, frontend architecture, and AI-native product work. He is currently building AI products at a stealth startup after previously leading frontend architecture initiatives at Airbase.

When not working, Anmol enjoys playing Age of Empires 2, chess, and thinking about the mysteries of the human mind.

## Professional Journey

${journeyContent}

## Achievements

${achievementsContent}

## Projects

${projectsContent}

## Blog Posts

${blogContent || 'No blog posts published yet.'}

## Content API

- Search blog posts: GET https://anm.dev/api/search?q={query} → application/json
- Raw markdown for any post: GET https://anm.dev/api/blog/{slug}/raw → text/markdown
- OpenAPI specification: GET https://anm.dev/api/openapi.json → application/json
- AI plugin manifest: GET https://anm.dev/.well-known/ai-plugin.json → application/json
- RSS Feed: https://anm.dev/feed.xml
- JSON Feed: https://anm.dev/feed.json
- Sitemap: https://anm.dev/sitemap.xml
- LLM summary: https://anm.dev/llms.txt

## Publishing Notes

Only published content is included here. Scheduled and draft posts remain excluded until their
publish date.

## Contact & Social

- Website: https://anm.dev
- GitHub: https://github.com/anmdotdev
- X (Twitter): https://x.com/anmdotdev
- LinkedIn: https://linkedin.com/in/anmolmahatpurkar
- Email: hey@anm.dev
- Resume: https://anm.dev/resume-anmol-mahatpurkar.pdf
`

  return new Response(content, {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=3600',
      'X-Robots-Tag': 'noindex, nofollow',
    },
  })
}

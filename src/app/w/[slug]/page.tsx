import { PublicWrappedClient } from './public-wrapped-client'

/**
 * /w/[slug] — public shareable URL.
 *
 * Server component shell. The API handles secrecy (sealed countdown, password
 * gating, draft 404), so we just hand the slug to the client component which
 * drives all viewer states.
 */
export default async function PublicWrappedPage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  return <PublicWrappedClient slug={slug} />
}

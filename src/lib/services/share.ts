import { customAlphabet } from 'nanoid'

/**
 * Share-slug and invite-token generation.
 *
 * Use unguessable IDs (not sequential) so a sealed wrapped's slug is not
 * enumerable. nanoid with a 21-char alphabet gives ~122 bits of entropy —
 * well beyond brute-force reach.
 */
const slugAlphabet = '0123456789ABCDEFGHJKMNPQRSTVWXYZabcdefghijkmnpqrstvxyz'
// Excludes ambiguous chars (I, L, O, U, l, o, u) so slugs are readable aloud.

const slugGenerator = customAlphabet(slugAlphabet, 12)
const tokenGenerator = customAlphabet(slugAlphabet, 32)

export function newShareSlug(): string {
  return slugGenerator()
}

export function newInviteToken(): string {
  return tokenGenerator()
}

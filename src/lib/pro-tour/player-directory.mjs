import data from "./player-directory.json" with { type: "json" };

/** @typedef {{id:string, name:string, aliases:string[], portrait?:string, photoCredit?:{author:string,source:string,license:string}}} ProPlayer */

/** @type {ProPlayer[]} */
const directory = data.players;
const lookupKey = (/** @type {string} */ name) => name.trim().normalize("NFC");

/** @type {Map<string, ProPlayer>} */
const byAlias = new Map();
for (const player of directory) {
  for (const alias of [player.name, ...player.aliases]) {
    const key = lookupKey(alias);
    const previous = byAlias.get(key);
    if (previous && previous.id !== player.id) {
      throw new Error(`Pro Tour player alias is ambiguous: ${key}`);
    }
    byAlias.set(key, player);
  }
}

/** @type {Record<string, ProPlayer>} */
export const proPlayers = Object.fromEntries(
  directory.map(player => [player.name, player])
);

/** @param {string | null | undefined} rawName */
export function proPlayer(rawName) {
  return typeof rawName === "string" ? byAlias.get(lookupKey(rawName)) : undefined;
}

/** @param {string} rawName */
export function proPlayerName(rawName) {
  // Unknown names stay visible and are never guessed or removed. Extend the
  // reviewed directory when a new identity enters the fixture/ranking inputs.
  return proPlayer(rawName)?.name ?? rawName;
}

/** @param {readonly [string | null, string | null]} names
 * @returns {readonly [string | null, string | null]}
 */
export function proMatchNames(names) {
  const [a, b] = names;
  return [a === null ? null : proPlayerName(a), b === null ? null : proPlayerName(b)];
}

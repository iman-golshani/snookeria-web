import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import directory from "../src/lib/pro-tour/player-directory.json" with { type: "json" };
import events from "../src/lib/pro-tour/season-events.json" with { type: "json" };
import rankings from "../src/lib/pro-tour/season-rankings.json" with { type: "json" };
import { proMatchNames, proPlayer, proPlayerName, proPlayers } from "../src/lib/pro-tour/player-directory.mjs";

test("the documented 128 main-tour identities have unique IDs and Persian display names", () => {
  const identities = Object.values(proPlayers);
  const knownIds = new Set(identities.map(({id}) => id));
  assert.equal(knownIds.size, identities.length);
  assert.equal(identities.length, directory.players.length);
  assert.equal(directory.rosterIds.length, 128);
  assert.equal(new Set(directory.rosterIds).size, 128);
  for (const id of directory.rosterIds) assert.ok(knownIds.has(id), id);
  for (const [label, player] of Object.entries(proPlayers)) {
    assert.equal(label, player.name);
    assert.ok(/[\p{Script=Arabic}]/u.test(label), label);
    assert.doesNotMatch(label, /\p{Script=Latin}/u);
    assert.match(player.id, /^[a-z0-9]+(?:-[a-z0-9]+)*$/);
    for (const alias of player.aliases) assert.equal(proPlayer(alias)?.id, player.id, alias);
  }
});

test("all raw calendar, ranking and UK archive/fixture names are explicitly covered", () => {
  const rawArchive = readFileSync(new URL("../src/components/discover/ukChampionshipArchive.ts", import.meta.url), "utf8");
  const rawFixtures = readFileSync(new URL("../src/components/discover/tournamentSnapshot.ts", import.meta.url), "utf8");
  const names = new Set([
    ...events.flatMap(event => (event.rounds ?? []).flatMap(round => round.matches.flatMap(match => match.names))),
    ...rankings.world.map(row => row.name),
    ...rankings.oneYear.map(row => row.name),
    ...Array.from(rawArchive.matchAll(/\["([^"]+)","([^"]+)"\]/g), hit => [hit[1], hit[2]]).flat(),
    ...Array.from(rawFixtures.matchAll(/name:"([^"]+)"/g), hit => hit[1]),
  ]);
  assert.ok(names.size > 180);
  for (const name of names) {
    if (name === null) continue;
    assert.ok(proPlayer(name), name);
    assert.doesNotMatch(proPlayerName(name), /\p{Script=Latin}/u);
  }
});

test("aliases normalize by explicit identity without guessing or changing the sides", () => {
  assert.deepEqual(proMatchNames(["Ka Wai Cheung", null]), ["چئونگ کا وای", null]);
  assert.deepEqual(proMatchNames([null, "Onyee Ng"]), [null, "انگ اون‌یی"]);
  assert.equal(proPlayer("Martin O’Donnell")?.id, proPlayer("Martin O'Donnell")?.id);
  assert.equal(proPlayer("Chen Ruifu")?.id, proPlayer("Ruifu Chen")?.id);
  assert.notEqual(proPlayer("Judd Trump")?.id, proPlayer("Mark J Williams")?.id);
  assert.equal(proPlayerName("Unknown Future Player"), "Unknown Future Player");
  assert.equal(proPlayer("Unknown Future Player"), undefined);
});

test("portrait metadata is tied to identity, with source and license", () => {
  const photos = Object.values(proPlayers).filter(player => player.portrait);
  assert.ok(photos.length >= 33);
  for (const {id, portrait, photoCredit} of photos) {
    assert.match(portrait, /^\/player-photos\/[a-z0-9-]+\.webp$/);
    assert.ok(photoCredit.author, id);
    assert.match(photoCredit.license, /^(CC0-1\.0|CC-BY-4\.0|CC-BY-SA-(?:3|4)\.0)$/, id);
    assert.match(photoCredit.source, /^https:\/\/commons\.wikimedia\.org\/wiki\/File:/);
  }
  assert.equal(proPlayer("Judd Trump")?.portrait, "/player-photos/judd-trump.webp");
  assert.equal(proPlayer("وو یی‌زه")?.portrait, "/player-photos/wu-yize.webp");
  for (const [id, author, license, sourceFile] of [
    ["zhao-xintong", "BennyOnTheLoose", "CC-BY-4.0", "Zhao_Xintong_2025.jpg"],
    ["mark-selby", "Aranka81", "CC-BY-SA-4.0", "Mark_Selby_2020.jpg"],
    ["barry-hawkins", "Andrej146", "CC0-1.0", "Barry_Hawkins_2025_(cropped).jpg"],
    ["chris-wakelin", "Andrej146", "CC0-1.0", "Chris_Wakelin_2026_(2).jpg"],
    ["xiao-guodong", "DerHexer", "CC-BY-SA-4.0", "Xiao_Guodong_at_Snooker_German_Masters_(DerHexer)_2015-02-04_04_(cropped).jpg"],
    ["ali-carter", "DerHexer", "CC-BY-SA-4.0", "Ali_Carter_at_Snooker_German_Masters_(DerHexer)_2013-02-03_12_(cropped).jpg"],
    ["zhou-yuelong", "Andrej146", "CC0-1.0", "Zhou_Yuelong_at_2025_German_Masters.jpg"],
    ["jiang-jun", "Andrej146", "CC0-1.0", "Jiang_Jun_2025_(cropped).jpg"],
    ["artemijs-zizins", "Andrej146", "CC0-1.0", "Artemijs_Žižins_(cropped).jpg"],
    ["sahil-nayyar", "SteeveMal", "CC0-1.0", "Sahil_Nayyar1.jpg"],
    ["jack-lisowski", "Bill da Flute", "CC-BY-SA-3.0", "Jack_Lisowski_PHC_2016.jpg"],
    ["stephen-maguire", "DerHexer (photo), Spike (crop/color)", "CC-BY-SA-4.0", "Stephen_Maguire_at_Snooker_German_Masters_2015-02-04_03.jpg"],
    ["jak-jones", "Bill da Flute", "CC-BY-SA-3.0", "Jak_Jones_PHC_2016-3.jpg"],
    ["xu-si", "Bill da Flute", "CC-BY-SA-3.0", "Xu_Si_PHC_2017-7.jpg"],
    ["luca-brecel", "Bill da Flute", "CC-BY-SA-3.0", "Luca_Brecel_EuM_2022-1.jpg"],
    ["alfie-burden", "Bill da Flute", "CC-BY-SA-3.0", "Alfie_Burden_PHC_2016.jpg"],
    ["ng-on-yee", "Bill da Flute", "CC-BY-SA-3.0", "Ng_On_Yee_PHC_2017-7.jpg"],
    ["matthew-stevens", "Bill da Flute", "CC-BY-SA-3.0", "Matthew_Stevens_PHC_2016-1.jpg"],
    ["mitchell-mann", "Bill da Flute", "CC-BY-SA-3.0", "Mitchell_Mann_PHC_2016-1.jpg"],
    ["robert-milkins", "DerHexer", "CC-BY-SA-4.0", "Robert_Milkins_at_Snooker_German_Masters_(DerHexer)_2013-01-31_02_(cropped).jpg"],
    ["joe-oconnor", "Bill da Flute", "CC-BY-SA-3.0", "Joe_OConnor_PHC_2017-2.jpg"],
  ]) {
    const photo = photos.find(player => player.id === id);
    assert.ok(photo, id);
    assert.equal(photo.portrait, `/player-photos/${id}.webp`);
    assert.deepEqual(photo.photoCredit, {
      author, license, source: `https://commons.wikimedia.org/wiki/File:${sourceFile}`,
    });
  }
});

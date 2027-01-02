#!/usr/bin/env python3
"""Refresh only the A3 Onslaught inputs missing from the existing Hero Guide data."""
import argparse
from collections import Counter, defaultdict
from fractions import Fraction
import hashlib
import json
from pathlib import Path
import re
import sys

SITE = Path(__file__).resolve().parents[1]
sys.dont_write_bytecode = True


def read(path):
    return json.loads(path.read_bytes())


def sha(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def require(value, message):
    if not value:
        raise ValueError(message)


def run_inputs(config):
    """Only the additional game values used by the six-wave tests."""
    units = config["units"]
    glob = config["globalValues"]
    gear = {}
    for key in ("I_Crit_M001", "I_Booster_Crit_M001", "R_Crit_TheArdentBlade",
                "R_Crit_MawClawsOfThyrax"):
        item = config["items"][key]
        require(len(item["levels"]) == 10, f"Check rank 10 for {key}")
        gear[key] = {k: item[k] for k in ("name", "allowedUnits", "allowedFactions", "itemType") if k in item}
        gear[key].update(item["levels"][-1]["stats"])
    slots = {key: {k: hero[k] for k in ("itemSlots", "FactionId")}
             for key, hero in units["lineup"].items()
             if "ActOfFaith" in hero.get("traits", []) or "BarbedOvipositor" in hero.get("passiveAbilities", [])}
    require("tyranParasite" in slots, "Check the Ripper Swarm critical hit test")
    bodies = {key: {k: units["summons"][key][k] for k in
                    ("weapons", "traits", "nrOfMembers", "passiveAbilities") if k in units["summons"][key]}
              for key in ("orksOrkBoys", "tauSmnDroneShield", "necroSmnSwarm", "orksGrotTank",
                          "genesSmnAberrant", "votanSmnEcog")}
    return dict(gear=gear, slots=slots, units=bodies,
                stats={k: glob[k] for k in ("actOfFaithExtraCritChance", "actOfFaithExtraCritDmgPct", "fireDmgPct")},
                rules={k: units["abilities"][k]["constants"] for k in
                       ("ScarabSummon", "ReanimationProtocols", "FireOfAbsolution", "Ramshackle", "Hypermorph")},
                ramshackle=units["abilities"]["Ramshackle"]["variables"]["dmgReduction"][-1])


def generate(site, db, sprites):
    sys.path.insert(0, str(db / "scripts"))
    import build

    reference = read(site / "src/data/heroes/reference.json")
    relics = read(site / "src/data/heroes/relics.json")
    manifest = read(db / "data/raw/manifest.json")
    version = manifest["app_version"]
    source = db / f"research/live-{version}/source/embedded-gameconfig.json"
    digest = sha(source)
    require(digest == relics["game_config_sha256"], "Refresh Hero Guide relics first")
    cfg = read(source)
    stamp = cfg["fullConfigHash"]
    require(stamp == reference["snapshot"]["config_full_hash"] == manifest["config_full_hash"],
            "LocalDatabase and Hero Guide snapshots differ")
    for key in ("scripts/build.py", "data/processed/catalog.json"):
        require(sha(db / key) == reference["source_hashes"][key], f"Unexpected {key}")
    catalog = read(db / "data/processed/catalog.json")
    art = db / "data/raw/visuals.json"
    require(sha(art) == catalog["snapshot"]["snapshot_files"]["visuals.json"], "Visuals mismatch")
    visual = read(art)
    config = cfg["clientGameConfig"]
    units = config["units"]
    npc = units["npc"]
    ons = config["battles"]["onslaught"]
    tier = next(t for t in ons["tiers"] if t["visualId"] == "mythic_3")
    require(tier["isChallenge"], "Expected the A3 challenge")
    waves = [{k: row[k] for k in ("round", "waveId", "weight", "enemies")}
             for row in ons["tierWaves"] if int(row["tier"]) == tier["tier"]]
    sums = Counter()
    freq = defaultdict(Fraction)
    for w in waves:
        sums[w["round"]] += w["weight"]
    for w in waves:
        for code in w["enemies"]:
            freq[code] += Fraction(w["weight"], sums[w["round"]])
    # NPC suffixes are one-based. This also checks references to one-row NPCs.
    refs = [(k, int(n)) for k, n in re.findall(r'"(\w+):(\d+)"', json.dumps(config["battles"])) if k in npc]
    require(all(1 <= n <= len(npc[k]["stats"]) for k, n in refs)
            and any(n == len(npc[k]["stats"]) == 1 for k, n in refs), "Verify NPC indexing")
    definitions = {a["id"]: a for a in catalog["abilities"]}
    profiles = {k: {"PiercingRatio": v["PiercingRatio"]} for k, v in units["damageProfiles"].items()}
    enemies, output = [], {}
    for code, expected in sorted(freq.items(), key=lambda item: -item[1]):
        uid, suffix = code.split(":")
        raw = npc[uid]
        stats = raw["stats"][int(suffix)-1]
        key = raw.get("visualId", uid)
        sprite = visual[key]["portraits"]["round_portrait"]["reference"]["subAssetName"]
        dest = Path("images/horde/onslaught") / (uid + ".png")
        original = (sprites / (sprite + ".png")) if sprites else (site / "public" / dest)
        require(original.is_file(), f"Missing original round portrait {sprite}")
        output[Path("public") / dest] = original.read_bytes()
        mult = units["heroProgressionSteps"][stats["ProgressionIndex"]]["abilityStatMultiplierPct"]
        level = stats["AbilityLevel"]
        abilities = []
        for kind in ["active", "passive"]:
            for aid in raw.get(kind + "Abilities", []):
                definition = definitions[aid]
                require(definition["raw"] == units["abilities"][aid], f"Stale {aid}")
                values = build.ability_values(definition["raw"], level, mult)
                description = build.render(definition["resolved_template"], {"UnitName": raw["name"], **values}, {})
                abilities.append(dict(name=definition["name"], level=level, kind=kind, description=description))
        weapons = [dict(kind="ranged" if w.get("Range", 1)>1 else "melee", hits=w["hits"],
                        type=w["DamageProfile"], range=w.get("Range", 1),
                        pierce=profiles[w["DamageProfile"]]["PiercingRatio"]) for w in raw["weapons"]]
        enemies.append(dict(code=code, name=raw["name"], variant=int(suffix), row_index=int(suffix)-1,
                            rank_label={17: "D3", 18: "A1", 19: "A2", 20: "A3"}[stats["Rank"]],
                            health=stats["Health"], armor=stats["FixedArmor"], damage=stats["Damage"],
                            traits=raw["traits"], abilities=abilities, weapons=weapons, move=raw["Movement"],
                            stat_row={k: stats[k] for k in ("BlockChance", "BlockDamage") if k in stats},
                            expected=float(expected), share=float(expected/sum(freq.values())),
                            rounds=sorted({w["round"] for w in waves if code in w["enemies"]}),
                            portrait="/"+dest.as_posix(), sprite=sprite,
                            image_sha256=hashlib.sha256(output[Path("public") / dest]).hexdigest()))
    # The Guide already owns hero stats, ranks, damage ranges, traits and relic descriptions.
    # Import constants only. E.g. a level's damage range does not say how many hits to use.
    keys = {"damageProfile", "damageProfile_2", "damageProfile_3", "nrOfHits", "nrOfHits_2", "nrOfHits_3",
            "unitId", "extraHit", "hitsReduction", "maxNrOfHits", "cooldownTurns", "initialCooldownTurns"}
    ids = {a["id"] for h in reference["heroes"] for a in h["abilities"]} | {r["ability_id"] for r in relics["relics"]}
    constants = {k: {name: n for name,n in (units["abilities"][k].get("constants") or {}).items() if name in keys}
                 for k in sorted(ids)}
    # These rules are fixed across levels and are absent from the scaled ability values.
    for aid, names in {
        "TaintedNarthecium": ["chance"], "Narthecium": ["chance"],
        "RitesOfRestoration": ["nrOfHeroes", "nrOfSummons"],
        "RitesOfMorkai": ["nrOfRounds"], "BloodChalice": ["healthPct"],
        "EcogSupport": ["maxSummons"],
        "PredictiveGuidance": ["extraHits"], "BeaconOfRage": ["nrOfAttacks"],
        "ModifiedExoarmour": ["extraDmgPct", "movement"],
        "ExplosiveMaladies": ["affectedDamageProfile"],
        "DefenderOfTheGreaterGood": ["chance"], "AstartesBanner": ["extraHits"],
        "PsychicFortress": ["blockChance"], "LordOfTheHost": ["healthPct"],
        "Doom": ["range"], "FuryFromTheDelve": ["hpPct"],
        "MasterOfTheTutelaries": ["unitId_2", "maxSummons"],
        "InfernalPacts": ["affectedDamageProfile"],
        "Possession": ["unitId_2"], "Incursion": ["maxSummons"],
        "ResurrectionOrb": ["maxSummons"], "DeathFromAbove": ["unitToSpawn"],
        "SupremeCommander": ["nrOfSummons", "unitId_2"],
        "CultDemagogue": ["unitId_2"], "AggressiveOnslaught": ["nrOfSummons"],
        "MV71SniperDroneSquad": ["maxSummons"], "SquigHound": ["maxSummons"],
        "Lakrimae": ["nrOfUnits"], "CosmicHorror": ["unitToSpawn"],
        "SynapticLinchpin": ["nrOfSummons"], "SpiritualLeader": ["unitId_2"],
        "SendInTheNextWave": ["nrOfSummons"],
    }.items():
        for name in names:
            constants[aid][name] = units["abilities"][aid]["constants"][name]
    for item in relics["relics"]:
        original = config["items"][item["id"]]
        require(set(original["allowedUnits"]) == set(item["hero_ids"]), f"Check {item['name']} eligibility")
        for uid in original["allowedUnits"]:
            hero = units["lineup"][uid]
            require(original["itemType"] in [hero["itemSlots"][i] for i in hero["itemSlotsRelic"]], uid)
    ecog = constants["EcogSupport"]["unitId"]
    require("Mechanic" in units["summons"][ecog]["traits"], "Review the E-COG repair action")
    # Hero abilities and relics own each summon’s HP, damage and armour.
    # Only import the weapon, traits and innate abilities from its unit record.
    tiers = read(site / "src/data/horde/tiers.json")
    summoners = {h["unitId"] for h in tiers["heroes"] if h.get("role") == "Summons"}
    producers = {a["id"] for h in reference["heroes"] if h["unit_id"] in summoners
                 for a in h["abilities"]} | {"Lakrimae", "PhasalSubjugator", "TheArdentBlade"}
    bodies = {uid for k in producers for field, uid in constants[k].items()
              if field in ("unitId", "unitId_2", "unitToSpawn")}
    max_step = units["heroProgressionSteps"][-1]
    require(max_step["stars"] == 14 and max_step["maxXpLevel"] == 60, "Review summon scaling")
    summons = {}
    for uid in sorted(bodies | {ecog}):
        unit = units["summons"][uid]
        info = {k: unit[k] for k in ("name", "weapons", "traits")}
        require(info["weapons"] or "Decoy" in info["traits"], f"Check summon weapon for {uid}")
        info["abilities"] = {}
        for aid in unit.get("activeAbilities", []) + unit.get("passiveAbilities", []):
            rule = units["abilities"][aid]
            info["abilities"][aid] = dict(constants=rule.get("constants") or {},
                values=build.ability_values(rule, max_step["maxXpLevel"], max_step["abilityStatMultiplierPct"]))
        summons[uid] = info
    require(len(bodies) == 21, "Review the Summons role roster and its decoy")
    glob = config["globalValues"]
    effects = {key: glob["unitEffectVariables"][key] for key in
               ("pinnedDmgReductionPct", "stunnedDmgReductionPct", "markerlightDmgBonusPct")}
    data = dict(version=version, configHash=stamp, tier=tier["tier"], enemies=enemies, waves=waves,
                sums=dict(sums),mean=float(sum(freq.values())),constants=constants,summons=summons,run=run_inputs(config),
                combat=dict(profiles=profiles,trait=glob["traitVariables"],terrifying=glob["terrifyingBonus"],
                            effects=effects))
    output[Path("src/data/horde/onslaught.json")] = (json.dumps(data, ensure_ascii=False, indent=2)+"\n").encode()
    return output


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--local-database", type=Path, default=SITE.parent / "LocalDatabase")
    parser.add_argument("--sprites", type=Path, help="Original round portrait folder. Omit to retain the imported art.")
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args()
    output = generate(SITE, args.local_database.resolve(), args.sprites)
    for rel, content in output.items():
        dest = SITE / rel
        if dest.is_file() and dest.read_bytes() == content:
            continue
        require(not args.check, f"Stale or missing {rel}")
        dest.parent.mkdir(parents=True, exist_ok=True)
        dest.write_bytes(content)
    print("Verified A3 Onslaught and", len(output)-1, "enemy portraits.")


if __name__ == "__main__":
    main()

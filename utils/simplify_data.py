#!/usr/bin/env python3
"""
Builds a clean snapshot of the Open Food Facts CSV export -> public/data/data.csv (or .json).

Source  : https://world.openfoodfacts.org/data  (en.openfoodfacts.org.products.csv[.gz])
License : Open Database License (ODbL) — attribution + share-alike.

Expected layout (paths are resolved from the script location, not from the cwd):
    <project>/utils/simplify_data.py
    <project>/data/en.openfoodfacts.org.products.csv      <- input (outside public/:
                                                             Vite would copy it into the build)
    <project>/public/data/data.csv + data.meta.json       <- output (served by Vite)
    <project>/public/openmoji/*.svg                       <- icons referenced by openmoji_file

Usage:
    python3 utils/simplify_data.py                            # default input and output
    python3 utils/simplify_data.py -o public/data/data.json   # JSON output (meta included)
    python3 utils/simplify_data.py other_export.csv.gz        # other input file
    python3 utils/simplify_data.py --limit 3000               # sample of 3000 products (default: no limit)
    python3 utils/simplify_data.py export.csv.gz --limit 3000 --country en:france --exclude "Baby foods"

How it works:
  1. Streams the export (never fully loaded in memory).
  2. Filters: country, name present, required nutrients present and consistent,
     known PNNS group, excluded groups.
  3. Deduplicates by barcode and by (name, brand).
  4. Picks an OpenMoji icon for each food (openmoji_file column, see ICON_RULES).
  5. Without --limit: every valid product is kept.
     With --limit N: balanced sampling, same quota per level-1 PNNS group,
     keeping the most scanned products of each group (unique_scans_n).
"""

import argparse
import csv
import gzip
import heapq
import html
import json
import re
import sys
import unicodedata
from datetime import datetime, timezone
from pathlib import Path

# --- CSV fields used ---------------------------------------------------------

# Required nutrients: key in the output -> CSV column (values per 100 g)
REQUIRED_NUTRIENTS = {
    "kcal": "energy-kcal_100g",
    "protein": "proteins_100g",
    "fat": "fat_100g",
    "carbs": "carbohydrates_100g",
    "sugars": "sugars_100g",
    "sodium": "sodium_100g",  # in g per 100 g in the OFF export
}
# Optional nutrients: kept when present, otherwise null
OPTIONAL_NUTRIENTS = {
    "fiber": "fiber_100g",
    "saturatedFat": "saturated-fat_100g",
}

COL_CODE = "code"
COL_NAME = "product_name"
COL_BRANDS = "brands"
COL_COUNTRIES = "countries_tags"
COL_PNNS1 = "pnns_groups_1"
COL_PNNS2 = "pnns_groups_2"
COL_NUTRISCORE = "nutriscore_grade"
COL_SCANS = "unique_scans_n"

UNKNOWN_GROUPS = {"", "unknown"}
# Known typos in the PNNS subgroups
PNNS2_FIXES = {"Pizza pies and quiche": "Pizza pies and quiches"}
VALID_NUTRISCORES = {"a", "b", "c", "d", "e"}


# Project root = parent of utils/ (resolved from the script, not from the cwd)
PROJECT_DIR = Path(__file__).resolve().parent.parent
DEFAULT_SOURCE = PROJECT_DIR / "data" / "en.openfoodfacts.org.products.csv"
DEFAULT_OUTPUT = PROJECT_DIR / "public" / "data" / "data.csv"
ICONS_DIR = PROJECT_DIR / "public" / "openmoji"


# --- OpenMoji icon of each food ----------------------------------------------
# For each PNNS subgroup: rules (words of the name -> icon), tried in order,
# then a default icon. Words are lowercase, without accents (the names are mostly
# French); a final "s" or "x" (plural) is accepted. Searching only within the
# subgroup avoids false positives ("chips saveur poulet" is not chicken).
# Files: public/openmoji/<codepoint>.svg (https://openmoji.org).
ICON_RULES = {
    "Alcoholic beverages": ([
        ("biere|beer|ipa|lager|stout|pils", "1F37A.svg"),
        ("champagne|cremant|mousseux|prosecco|cava|cidre", "1F37E.svg"),
        ("cocktail|mojito|punch|spritz|sangria", "1F379.svg"),
        ("rhum|rum|whisky|whiskey|vodka|gin|cognac|armagnac|calvados|liqueur|pastis|tequila|eau de vie", "1F943.svg"),
    ], "1F377.svg"),
    "Artificially sweetened beverages": ([], "1F964.svg"),
    "Sweetened beverages": ([], "1F964.svg"),
    "Unsweetened beverages": ([], "1F964.svg"),
    "Fruit juices": ([], "1F9C3.svg"),
    "Fruit nectars": ([], "1F9C3.svg"),
    "Plant-based milk substitutes": ([], "1F95B.svg"),
    "Teas and herbal teas and coffees": ([
        ("cafe|coffee|expresso|espresso|cappuccino|latte|moka", "2615.svg"),
    ], "1F375.svg"),
    "Waters and flavored waters": ([], "1FAD7.svg"),
    "Bread": ([
        ("croissant|brioche|viennoiserie", "1F950.svg"),
        ("pita|tortilla|wrap|naan|galette|pain plat", "1FAD3.svg"),
        ("bretzel|pretzel", "1F968.svg"),
    ], "1F35E.svg"),
    "Breakfast cereals": ([], "1F963.svg"),
    "Cereals": ([
        ("pate feuilletee|pate brisee|pate sablee|pate a pizza", "1F950.svg"),
        ("pate|spaghetti|tagliatelle|penne|fusilli|macaroni|lasagne|coquillette|nouille|pasta|linguine|farfalle", "1F35D.svg"),
        ("mais|corn|polenta", "1F33D.svg"),
        ("semoule|quinoa|boulgour|couscous|flocon|avoine", "1F963.svg"),
        ("farine|pain", "1F35E.svg"),
    ], "1F35A.svg"),
    "Legumes": ([
        ("pois chiche", "1FAD8.svg"),
        ("petit pois|pois casse|pois", "1FADB.svg"),
    ], "1FAD8.svg"),
    "Potatoes": ([
        ("frite|fries|potatoes", "1F35F.svg"),
    ], "1F954.svg"),
    "One-dish meals": ([
        ("curry|tikka|massala|masala|korma", "1F35B.svg"),
        ("nouille|ramen|noodle|pho|udon|soba", "1F35C.svg"),
        ("sushi|maki|california", "1F363.svg"),
        ("burger", "1F354.svg"),
        ("hot dog|hot-dog", "1F32D.svg"),
        ("burrito|fajita|tacos|wrap|enchilada", "1F32F.svg"),
        ("lasagne|spaghetti|pate|bolognaise|carbonara|ravioli|gnocchi|tortellini|cannelloni|macaroni", "1F35D.svg"),
        ("riz|paella|risotto", "1F35A.svg"),
        ("salade|taboule", "1F957.svg"),
    ], "1F372.svg"),
    "Pizza pies and quiches": ([], "1F355.svg"),
    "Sandwiches": ([
        ("burger", "1F354.svg"),
        ("hot dog|hot-dog", "1F32D.svg"),
        ("wrap|burrito", "1F32F.svg"),
    ], "1F96A.svg"),
    "Dressings and sauces": ([
        ("tomate|ketchup", "1F345.svg"),
        ("olive", "1FAD2.svg"),
    ], "1F96B.svg"),
    "Fats": ([
        ("olive", "1FAD2.svg"),
        ("huile|oil", "1FAD7.svg"),
    ], "1F9C8.svg"),
    "Eggs": ([], "1F95A.svg"),
    "Fish and seafood": ([
        ("crevette|gambas|scampi|shrimp|langoustine|homard|ecrevisse", "1F364.svg"),
        ("surimi", "1F365.svg"),
    ], "1F363.svg"),
    "Meat": ([
        ("poulet|dinde|volaille|chicken|canard|pintade|caille|aiguillette", "1F357.svg"),
        ("steak|boeuf|entrecote|bavette|veau|faux filet|rumsteck|onglet|hache", "1F969.svg"),
    ], "1F356.svg"),
    "Offals": ([], "1F356.svg"),
    "Processed meat": ([
        ("bacon|lardon|jambon|poitrine|bresaola|coppa", "1F953.svg"),
        ("saucisse|knack|chipolata|merguez|francfort|strasbourg|hot dog", "1F32D.svg"),
        ("poulet|dinde|volaille|chicken", "1F357.svg"),
    ], "1F356.svg"),
    "Dried fruits": ([
        ("coco", "1F965.svg"),
        ("abricot|peche|datte|figue|pruneau", "1F351.svg"),
        ("banane", "1F34C.svg"),
    ], "1F347.svg"),
    "Fruits": ([
        ("pomme|apple", "1F34E.svg"),
        ("poire|pear", "1F350.svg"),
        ("banane|banana", "1F34C.svg"),
        ("orange|clementine|mandarine|pamplemousse", "1F34A.svg"),
        ("citron|lemon", "1F34B.svg"),
        ("fraise|strawberr", "1F353.svg"),
        ("raisin|grape", "1F347.svg"),
        ("peche|abricot|nectarine|brugnon|mangue|prune", "1F351.svg"),
        ("kiwi", "1F95D.svg"),
        ("myrtille|cassis|framboise|mure|fruits rouge|groseille|cerise", "1FAD0.svg"),
        ("coco|ananas", "1F965.svg"),
    ], "1F34E.svg"),
    "Soups": ([], "1F372.svg"),
    "Vegetables": ([
        ("pomme de terre", "1F954.svg"),
        ("tomate", "1F345.svg"),
        ("aubergine", "1F346.svg"),
        ("carotte", "1F955.svg"),
        ("concombre|cornichon|courgette", "1F952.svg"),
        ("brocoli|chou fleur|chou-fleur", "1F966.svg"),
        ("poivron|piment", "1FAD1.svg"),
        ("champignon|cepe|girolle", "1F344-200D-1F7EB.svg"),
        ("mais", "1F33D.svg"),
        ("olive", "1FAD2.svg"),
        ("haricot vert|petit pois|pois|haricot", "1FADB.svg"),
        ("salade|epinard|chou|laitue|mache|roquette|blette|poireau", "1F96C.svg"),
    ], "1F966.svg"),
    "Cheese": ([], "1F9C0.svg"),
    "Dairy desserts": ([], "1F36E.svg"),
    "Ice cream": ([], "1F368.svg"),
    "Milk and yogurt": ([
        ("yaourt|yogourt|yoghourt|yogurt|skyr|fromage blanc|petit suisse|faisselle", "1F963.svg"),
    ], "1F95B.svg"),
    "Appetizers": ([
        ("chips", "1F35F.svg"),
        ("cacahuete|arachide", "1F95C.svg"),
        ("olive", "1FAD2.svg"),
    ], "1F968.svg"),
    "Nuts": ([
        ("chataigne|marron", "1F330.svg"),
        ("coco", "1F965.svg"),
    ], "1F95C.svg"),
    "Salty and fatty products": ([
        ("olive", "1FAD2.svg"),
        ("bretzel|pretzel|cracker|biscuit aperitif", "1F968.svg"),
        ("cacahuete|arachide", "1F95C.svg"),
    ], "1F35F.svg"),
    "Biscuits and cakes": ([
        ("cupcake|muffin", "1F9C1.svg"),
        ("gateau|cake|brownie|madeleine|financier|quatre quart|genoise|fondant|tarte|crepe", "1F370.svg"),
    ], "1F36A.svg"),
    "Chocolate products": ([], "1F36B.svg"),
    "Pastries": ([
        ("tarte|eclair|gateau|flan|mille feuille|paris brest", "1F370.svg"),
    ], "1F950.svg"),
    "Sweets": ([
        ("chocolat", "1F36B.svg"),
        ("confiture|miel|pate a tartiner|compote|creme de marron", "1F96B.svg"),
    ], "1F36C.svg"),
}
# When the subgroup is not in ICON_RULES
DEFAULT_ICON = "1F372.svg"


def compile_icon_rules(rules):
    """Turns the words of each rule into a regex (whole word, plural accepted)."""
    return {
        subgroup: ([(re.compile(r"\b(?:" + words + r")(?:s|x)?\b"), icon) for words, icon in kw], default)
        for subgroup, (kw, default) in rules.items()
    }


ICON_PATTERNS = compile_icon_rules(ICON_RULES)


def normalize(text):
    """Lowercase, no accents, dashes/apostrophes -> spaces (for word matching)."""
    text = unicodedata.normalize("NFKD", text.casefold())
    text = "".join(c for c in text if not unicodedata.combining(c))
    return re.sub(r"[-'’_]", " ", text)


def pick_icon(name, subgroup):
    """OpenMoji file of a food: first rule of its subgroup that matches the name."""
    rules, default = ICON_PATTERNS.get(subgroup, ([], DEFAULT_ICON))
    n = normalize(name)
    for pattern, icon in rules:
        if pattern.search(n):
            return icon
    return default


def check_icons():
    """Checks that every referenced icon exists in public/openmoji."""
    used = {DEFAULT_ICON} | {icon for kw, d in ICON_RULES.values() for icon in [d, *(i for _, i in kw)]}
    if missing := sorted(i for i in used if not (ICONS_DIR / i).is_file()):
        sys.exit(f"Icons missing from {ICONS_DIR}: {missing}")


def parse_args():
    p = argparse.ArgumentParser(description="Clean Open Food Facts snapshot -> public/data/data.csv")
    p.add_argument("source", nargs="?", default=str(DEFAULT_SOURCE),
                    help=f"OFF export, .csv or .csv.gz (default: {DEFAULT_SOURCE})")
    p.add_argument("-o", "--output", default=str(DEFAULT_OUTPUT),
                    help=f"Output .csv (+ .meta.json next to it) or .json (default: {DEFAULT_OUTPUT})")
    p.add_argument("--country", default="en:france", help="Country tag to keep (default: en:france, empty = all)")
    p.add_argument("--limit", type=int, default=0,
                    help="Total number of products (default: 0 = no limit)")
    p.add_argument("--exclude", action="append", default=["Baby foods"],
                    help="Level-1 PNNS group to exclude (repeatable, default: 'Baby foods')")
    p.add_argument("--require-fiber", action="store_true", help="Also require fiber")
    return p.parse_args()


def to_float(value):
    """Converts a cell to float, or None when empty / invalid."""
    value = value.strip()
    if not value:
        return None
    try:
        f = float(value)
    except ValueError:
        return None
    if f != f or f in (float("inf"), float("-inf")):  # NaN / infinity
        return None
    return f


def is_consistent(n):
    """Rejects physically impossible values (per 100 g)."""
    if any(v < 0 for v in n.values() if v is not None):
        return False
    if n["kcal"] > 900:  # even pure oil is ~900 kcal / 100 g
        return False
    if n["protein"] + n["fat"] + n["carbs"] > 105:  # rounding tolerance
        return False
    if n["sugars"] > n["carbs"] + 0.5:
        return False
    if n["sodium"] > 40:  # 40 g of sodium / 100 g ~ pure salt
        return False
    if n.get("fiber") is not None and n["fiber"] > 100:
        return False
    if n.get("saturatedFat") is not None and n["saturatedFat"] > n["fat"] + 0.5:
        return False
    return True


def open_source(path):
    if path.endswith(".gz"):
        return gzip.open(path, "rt", encoding="utf-8", errors="replace", newline="")
    return open(path, "rt", encoding="utf-8", errors="replace", newline="")


def main():
    args = parse_args()
    check_icons()
    excluded = set(args.exclude)
    if not Path(args.source).is_file():
        sys.exit(f"Input file not found: {args.source}")
    Path(args.output).parent.mkdir(parents=True, exist_ok=True)

    # One min-heap per level-1 PNNS group: keeps the most scanned products.
    # Keeps more than the final quota so that deduplication can happen afterwards.
    unlimited = args.limit <= 0
    per_group_keep = None if unlimited else args.limit
    heaps = {}
    counter = 0  # tie-breaker in the heap (avoids comparing dicts)
    stats = {"lines": 0, "country": 0, "valid": 0, "rejected_incoherent": 0}

    with open_source(args.source) as f:
        header = f.readline().rstrip("\r\n").split("\t")
        idx = {name: i for i, name in enumerate(header)}
        needed = [COL_CODE, COL_NAME, COL_BRANDS, COL_COUNTRIES, COL_PNNS1, COL_PNNS2,
                  COL_NUTRISCORE, COL_SCANS, *REQUIRED_NUTRIENTS.values(), *OPTIONAL_NUTRIENTS.values()]
        if missing:= [c for c in needed if c not in idx]:
            sys.exit(f"Columns missing from the export: {missing}")

        for line in f:
            stats["lines"] += 1
            if stats["lines"] % 500_000 == 0:
                print(f"  {stats['lines']:,} lines read, {stats['valid']:,} valid", file=sys.stderr)

            # Fast pre-filter before splitting the line
            if args.country and args.country not in line:
                continue
            cols = line.rstrip("\r\n").replace("\x00", "").split("\t")
            if len(cols) != len(header):
                continue  # broken line
            get = lambda c: cols[idx[c]]

            if args.country and args.country not in get(COL_COUNTRIES).split(","):
                continue
            stats["country"] += 1

            name = html.unescape(get(COL_NAME)).strip()  # the CSV contains HTML entities (&quot;)
            pnns1 = get(COL_PNNS1).strip()
            pnns2 = PNNS2_FIXES.get(get(COL_PNNS2).strip(), get(COL_PNNS2).strip())
            if not name or pnns1 in UNKNOWN_GROUPS or pnns2 in UNKNOWN_GROUPS or pnns1 in excluded:
                continue

            nutrients = {k: to_float(get(c)) for k, c in REQUIRED_NUTRIENTS.items()}
            if any(v is None for v in nutrients.values()):
                continue
            for k, c in OPTIONAL_NUTRIENTS.items():
                nutrients[k] = to_float(get(c))
            if args.require_fiber and nutrients["fiber"] is None:
                continue
            if not is_consistent(nutrients):
                stats["rejected_incoherent"] += 1
                continue

            stats["valid"] += 1
            nutriscore = get(COL_NUTRISCORE).strip().lower()
            food = {
                "id": get(COL_CODE).strip(),
                "name": name,
                "brand": html.unescape(get(COL_BRANDS).split(",")[0]).strip() or None,
                "group": pnns1,
                "subgroup": pnns2,
                "nutriscore": nutriscore if nutriscore in VALID_NUTRISCORES else None,
                "per100g": {k: (round(v, 3) if v is not None else None) for k, v in nutrients.items()},
                "openmoji_file": pick_icon(name, pnns2),
            }
            scans = to_float(get(COL_SCANS)) or 0.0

            heap = heaps.setdefault(pnns1, [])
            counter += 1
            item = (scans, counter, food)
            if per_group_keep is None or len(heap) < per_group_keep:
                heapq.heappush(heap, item)
            elif scans > heap[0][0]:
                heapq.heapreplace(heap, item)

    # Deduplication + balanced quota per group
    groups = sorted(heaps)
    quota = float("inf") if unlimited else args.limit // max(len(groups), 1)
    seen_ids, seen_names = set(), set()
    foods, leftovers = [], []
    for g in groups:
        ranked = sorted(heaps[g], key=lambda t: (-t[0], t[1]))
        taken = 0
        for scans, _, food in ranked:
            key = (food["name"].casefold(), (food["brand"] or "").casefold())
            if food["id"] in seen_ids or key in seen_names:
                continue
            seen_ids.add(food["id"]); seen_names.add(key)
            if taken < quota:
                foods.append(food); taken += 1
            else:
                leftovers.append((scans, food))
    # Remaining slots (small groups, division remainder) go to the most scanned
    if not unlimited:
        leftovers.sort(key=lambda t: -t[0])
        foods += [f for _, f in leftovers[: max(args.limit - len(foods), 0)]]
    foods.sort(key=lambda f: (f["group"], f["subgroup"], f["name"].casefold()))

    out = {
        "meta": {
            "source": "Open Food Facts — https://world.openfoodfacts.org/data",
            "license": "ODbL 1.0 (https://opendatacommons.org/licenses/odbl/1-0/)",
            "generatedAt": datetime.now(timezone.utc).isoformat(timespec="seconds"),
            "units": {"kcal": "kcal/100g", "default": "g/100g"},
            "filters": {
                "country": args.country or None,
                "requiredNutrients": list(REQUIRED_NUTRIENTS),
                "requireFiber": args.require_fiber,
                "excludedGroups": sorted(excluded),
                "limit": None if unlimited else args.limit,
                "sampling": "none (all valid products)" if unlimited
                            else "equal quota per group, most scanned products (unique_scans_n)",
            },
            "stats": {**stats, "kept": len(foods)},
        },
        "foods": foods,
    }
    if args.output.lower().endswith(".json"):
        with open(args.output, "w", encoding="utf-8") as f:
            json.dump(out, f, ensure_ascii=False, indent=1)
    else:
        # CSV: one row per product, nutrients flattened into columns (values per 100 g).
        nutrient_keys = [*REQUIRED_NUTRIENTS, *OPTIONAL_NUTRIENTS]
        fields = ["id", "name", "brand", "group", "subgroup", "nutriscore",
                  *[f"{k}_100g" for k in nutrient_keys]]
        fields.insert(len(fields) - 1, "openmoji_file")  # second-to-last column
        with open(args.output, "w", encoding="utf-8", newline="") as f:
            w = csv.writer(f)  # comma + quotes when needed (names containing commas)
            w.writerow(fields)
            for food in foods:
                row = [food["id"], food["name"], food["brand"] or "", food["group"],
                       food["subgroup"], food["nutriscore"] or "",
                       *["" if food["per100g"][k] is None else food["per100g"][k]
                         for k in nutrient_keys]]
                row.insert(len(row) - 1, food["openmoji_file"])  # same position as in fields
                w.writerow(row)
        # A CSV cannot hold the metadata: it is written next to it.
        meta_path = Path(args.output).with_suffix(".meta.json")
        with open(meta_path, "w", encoding="utf-8") as f:
            json.dump(out["meta"], f, ensure_ascii=False, indent=1)

    print(json.dumps(out["meta"]["stats"], indent=1), file=sys.stderr)
    by_group = {}
    for food in foods:
        by_group[food["group"]] = by_group.get(food["group"], 0) + 1
    print("Per group:", json.dumps(by_group, ensure_ascii=False, indent=1), file=sys.stderr)


if __name__ == "__main__":
    main()
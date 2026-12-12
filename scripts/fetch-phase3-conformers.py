"""Build the local classroom conformer cache from PubChem PUG REST."""
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from urllib.parse import urlencode
from urllib.request import urlopen
import json

CIDS = [
    962, 297, 222, 280, 783, 947, 977, 6324, 6325, 6326, 702, 887, 180, 176, 241, 1140,
    8857, 1030, 7843, 8003, 8078, 925, 11031, 6351, 8058, 8900, 356, 1110, 867, 5793,
    5984, 5988, 439357, 750, 5950, 6287, 6106, 6306, 6057, 5951, 6267, 6137, 6140,
    6059, 6058, 6322, 33032, 5960, 5961, 6269, 145742, 6274, 6038, 6055, 753, 177,
    284, 107735, 311, 971, 1176, 2519, 1983, 2244, 3672, 8468, 1183, 1060, 1088, 222285, 1130,
]
ROOT = Path(__file__).resolve().parents[1] / "assets" / "scientific-data"
ELEMENTS = {row["number"]: row["symbol"] for row in json.loads((ROOT / "elements.json").read_text(encoding="utf-8"))}
BASE = "https://pubchem.ncbi.nlm.nih.gov/rest/pug/compound/cid/"


def read(url):
    with urlopen(url, timeout=30) as response:
        return json.load(response)


def segment(ids):
    root = BASE + ",".join(map(str, ids))
    titles = {p["CID"]: p["Title"] for p in read(root + "/property/Title/JSON")["PropertyTable"]["Properties"] if p.get("Title")}
    compounds = read(root + "/record/JSON?" + urlencode({"record_type": "3d"})).get("PC_Compounds", [])
    values = []
    for entry in compounds:
        cid = entry["id"]["id"]["cid"]
        atom_data = entry["atoms"]
        record = entry.get("coords", [{}])[0]
        conformer = record.get("conformers", [{}])[0]
        if not conformer.get("z") or not 1 <= len(atom_data["aid"]) <= 48:
            continue
        slots = {aid: i for i, aid in enumerate(atom_data["aid"])}
        atoms = [{"symbol": ELEMENTS[z]} for z in atom_data["element"]]
        axes = [conformer[axis] for axis in "xyz"]
        center = [sum(axis) / len(axis) for axis in axes]
        for j, aid in enumerate(record["aid"]):
            atoms[slots[aid]]["point"] = [round(axis[j] - center[k], 5) for k, axis in enumerate(axes)]
        if any("point" not in atom for atom in atoms):
            continue
        raw = entry.get("bonds", {})
        bonds = [dict(a=slots[a], b=slots[b], order=o) for a, b, o in zip(raw.get("aid1", []), raw.get("aid2", []), raw.get("order", []))]
        if any(b["order"] not in {1, 2, 3} for b in bonds):
            continue
        if cid in titles:
            values.append(dict(cid=cid, name=titles[cid], atoms=atoms, bonds=bonds))
    return values


if __name__ == "__main__":
    batches = [CIDS[i:i+12] for i in range(0, len(CIDS), 12)]
    with ThreadPoolExecutor(max_workers=3) as executor:
        structures = [value for batch in executor.map(segment, batches) for value in batch]
    if len(structures) < 50:
        raise SystemExit(f"Only {len(structures)} validated conformers. Existing cache retained.")
    path = ROOT / "pubchem-conformers.json"
    path.write_text(json.dumps(structures, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")
    print(f"Saved {len(structures)} identified 3D conformers", flush=True)

"""Build local preview data from an OpenUI-Instant gallery directory."""
import json
import re
import shutil
import sys
from collections import Counter
from pathlib import Path

source = Path(sys.argv[1])
out = Path(__file__).resolve().parents[1] / "dist/assets/components"
(out / "thumbs").mkdir(parents=True, exist_ok=True)
images = json.loads((out / "images/sources.json").read_text())
catalog = {}
groups = {"ui": {}, "financial": {}}
for item in json.loads((source / "catalog.json").read_text())["aime"]:
    key = item["id"]
    if key == "ui-state":  # Nonvisual state binding
        continue
    group = key.split("-")[0]
    if group == "instant":
        thumb = key
        anchor = item["url"].split("#")[1]
    else:
        thumb = "aime-" + key
        anchor = ""
        scene = (source / "scenes" / (thumb + ".html")).read_text()
        for url, filename in images.items():
            scene = scene.replace(url, "./assets/components/images/" + filename)
        # Share identical renderer scripts and CSS across all scenes in this family.
        groups[group][key] = re.split(r"(<(?:script|style)\b.*?>.*?</(?:script|style)>)", scene, flags=re.S)
    shutil.copyfile(source / "thumbs" / (thumb + ".webp"), out / "thumbs" / (key + ".webp"))
    catalog[key] = [item["en"].split(" · ")[0], item["zh"], item["category"], anchor]
for group, scenes in groups.items():
    counts = Counter(part for parts in scenes.values() for part in parts)
    shared = {part: i for i, part in enumerate(p for p in counts if counts[p] > 1)}
    data = {key: [shared.get(part, part) for part in parts] for key, parts in scenes.items()}
    (out / (group + ".json")).write_text(json.dumps([list(shared), data], ensure_ascii=False))
instant = (source / "scenes/instant-v631.html").read_text()
(out / "instant.html").write_text(instant.replace("  * @author \n", "  * @author\n"))
(out / "openui.js").write_text("export const openUI = " + json.dumps(catalog, ensure_ascii=False, indent=2) + ";\n")

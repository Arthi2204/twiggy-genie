
import json
import urllib.request
import urllib.parse
import time
from pathlib import Path

BASE = Path(__file__).resolve().parent

with open(BASE / "dishes.json", encoding="utf-8") as f:
    dishes = json.load(f)

used_urls = set()
preview = []
matched = 0
unmatched = 0

allowed_licenses = {"by", "by-sa", "cc0", "pdm"}

for index, dish in enumerate(dishes, start=1):
    dish_id = dish["id"]
    name = dish["name"]

    params = {
        "q": name,
        "page_size": 20,
        "mature": "false"
    }

    url = "https://api.openverse.org/v1/images/?" + urllib.parse.urlencode(params)

    try:
        req = urllib.request.Request(
            url,
            headers={"User-Agent": "TwiggyGenie/1.0"}
        )

        with urllib.request.urlopen(req, timeout=30) as response:
            data = json.loads(response.read())

        results = data.get("results", [])
        selected = None

        for item in results:
            image_url = item.get("url", "")
            license_name = item.get("license", "").lower()
            title = (item.get("title") or "").lower()

            if (
                image_url
                and image_url not in used_urls
                and license_name in allowed_licenses
                and name.lower().split()[0] in title
            ):
                selected = item
                break

        if selected:
            used_urls.add(selected["url"])
            matched += 1

            preview.append({
                "dish_id": dish_id,
                "dish_name": name,
                "image_url": selected["url"],
                "title": selected.get("title"),
                "license": selected.get("license"),
                "creator": selected.get("creator"),
                "source": selected.get("foreign_landing_url")
            })
        else:
            unmatched += 1
            preview.append({
                "dish_id": dish_id,
                "dish_name": name,
                "image_url": None,
                "status": "NO VERIFIED MATCH"
            })

    except Exception as e:
        unmatched += 1
        preview.append({
            "dish_id": dish_id,
            "dish_name": name,
            "image_url": None,
            "status": "ERROR: " + str(e)
        })

    if index % 25 == 0:
        print(index, "/", len(dishes), "completed")
        time.sleep(1)

output_file = BASE / "dish_images_preview.json"
output_file.write_text(
    json.dumps(preview, indent=2, ensure_ascii=False),
    encoding="utf-8"
)

print("\nIMAGE SEARCH COMPLETED")
print("Total dishes:", len(dishes))
print("Unique image matches:", matched)
print("No match:", unmatched)
print("Database NOT changed.")
print("Preview file:", output_file.name)

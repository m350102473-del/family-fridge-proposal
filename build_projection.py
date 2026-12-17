"""Bundle the slides and their assets, keeping the live product iframe online."""

from base64 import b64encode
from pathlib import Path
import re


ROOT = Path(__file__).resolve().parent


def data_url(mime, payload):
    return "data:" + mime + ";base64," + b64encode(payload).decode("ascii")


def build():
    page = (ROOT / "index.html").read_text()
    css = (ROOT / "style.css").read_text()
    page = page.replace('<link rel="stylesheet" href="style.css">', f"<style>\n{css}\n</style>")

    script_tag = re.compile(r'^  <script src="([^"]+)" defer></script>\n', re.MULTILINE)
    scripts = []
    for path in script_tag.findall(page):
        script = (ROOT / path).read_text()
        if path == "assets/three.min.js":
            license_text = (ROOT / "assets/THREE-LICENSE.txt").read_text()
            script = f"/*!\n{license_text}\n*/\n" + script
        script = script.replace("</script", r"<\/script")
        scripts.append(f"<script>\n{script}\n</script>")
    page = script_tag.sub("", page).replace("</body>", "\n".join(scripts) + "\n</body>")
    page = re.sub(r'"(assets/[^"\n]+\.webp)"',
                  lambda m: '"' + data_url("image/webp", (ROOT / m[1]).read_bytes()) + '"', page)

    (ROOT / "家庭冰箱投屏版.html").write_text(page)


if __name__ == "__main__":
    build()

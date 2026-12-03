"""Package the portal's HTML, styles and behavior as one release."""
from pathlib import Path
import shutil
import json
from content import load_catalog

source = Path("public")
output = Path("dist")
output.mkdir(exist_ok=True)
page = (source / "index.html").read_text()
style = (source / "studio.css").read_text()
script = (source / "studio.js").read_text()
style_tag = '<link rel="stylesheet" href="studio.css">'
script_tag = '<script defer src="studio.js"></script>'
assert page.count(style_tag) == page.count(script_tag) == 1
catalog = load_catalog("content/portal.json", source / "art")
payload = json.dumps(catalog, ensure_ascii=False).replace("<", r"\u003c")
page = page.replace("</head>", f'<script id="portal-data" type="application/json">{payload}</script></head>')
page = page.replace(style_tag, f"<style>\n{style}\n</style>")
page = page.replace(script_tag, "").replace("</body>", f"<script>\n{script}\n</script>\n</body>")
(output / "index.html").write_text(page)
shutil.copytree(source / "art", output / "art", dirs_exist_ok=True)
# Standalone design preview; does not replace the active portal.
if (source / 'preview').is_dir():
    shutil.copytree(source / 'preview', output / 'preview', dirs_exist_ok=True)

# Browser demo and server use the same finance calculation engine.
finance_dir = output / 'preview' / 'finance'
if finance_dir.is_dir():
    shutil.copyfile('tgcloud/lib/finance-core.js', finance_dir / 'finance-core.js')

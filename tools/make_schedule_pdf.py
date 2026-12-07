"""Generate site/assets/infofest-2026-schedule.pdf from SITE.schedule in site/assets/js/data.js.

Uses Chrome/Edge headless print-to-PDF so the schedule PDF matches the site's
arcade Stage Map design (colors, pixel frames, room columns, time slots, breaks).
"""
from __future__ import annotations

import html
import json
import os
import subprocess
import sys
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA_JS = ROOT / "site" / "assets" / "js" / "data.js"
OUT_PDF = ROOT / "site" / "assets" / "infofest-2026-schedule.pdf"
LOGO_IMG = (ROOT / "site" / "assets" / "img" / "logo-if-160.webp").as_uri()

BROWSERS = [
    Path(r"C:\Program Files\Google\Chrome\Application\chrome.exe"),
    Path(r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"),
]


def load_site_data() -> dict:
    script = (
        f"import {{ SITE }} from {json.dumps(DATA_JS.as_uri())};"
        "console.log(JSON.stringify({"
        "name: SITE.name,"
        "dateLabel: SITE.dateLabel,"
        "host: SITE.host,"
        "university: SITE.university,"
        "site: SITE.site,"
        "events: SITE.events.map(e => ({ id: e.id, color: e.color, kind: e.kind })),"
        "schedule: SITE.schedule"
        "}));"
    )
    # node prints UTF-8; without the encoding Windows reads it as cp1252 and the dashes turn into "â€“"
    raw = subprocess.check_output(["node", "--input-type=module", "-e", script], encoding="utf-8")
    return json.loads(raw)


def esc(val: object) -> str:
    return html.escape("" if val is None else str(val), quote=True)


def render_day_table(day: dict, events_by_id: dict[str, dict]) -> str:
    columns = day["columns"]
    slots = day["slots"]
    total_cols = sum(c.get("span", 1) for c in columns)
    covered = [[False] * total_cols for _ in range(len(slots))]

    break_by_row: dict[int, dict] = {}
    for br in day.get("breaks", []):
        r0 = br["row"]
        span = br.get("span", 1)
        break_by_row[r0] = br
        for r in range(r0, r0 + span):
            covered[r] = [True] * total_cols

    block_at: dict[tuple[int, int], dict] = {}
    for bl in day.get("blocks", []):
        r0, c0 = bl["row"], bl["col"]
        rspan = bl.get("span", 1)
        cspan = bl.get("cspan", 1)
        block_at[(r0, c0)] = bl
        for r in range(r0, r0 + rspan):
            for c in range(c0, c0 + cspan):
                covered[r][c] = True

    head_cols = "".join(
        f'<th scope="col" class="mx-room"'
        + (f' colspan="{c["span"]}"' if c.get("span", 1) > 1 else "")
        + f'>{esc(c["label"])}</th>'
        for c in columns
    )

    rows_html = []
    for r, slot in enumerate(slots):
        if r in break_by_row:
            br = break_by_row[r]
            rspan = br.get("span", 1)
            rspan_attr = f' rowspan="{rspan}"' if rspan > 1 else ""
            rows_html.append(
                f'<tr class="mx-break-row">'
                f'<th scope="row" class="mx-time">{esc(slot)}</th>'
                f'<td class="mx-break" colspan="{total_cols}"{rspan_attr}>'
                f'<span>{esc(br["title"])}</span></td></tr>'
            )
            continue

        cells = []
        c = 0
        while c < total_cols:
            bl = block_at.get((r, c))
            if bl:
                ev = events_by_id.get(bl.get("tag", ""))
                color = (ev or {}).get("color") or bl.get("color") or "#7d67ad"
                top_type = bl.get("type") or (ev or {}).get("kind") or ""
                rspan = bl.get("span", 1)
                cspan = bl.get("cspan", 1)
                rspan_attr = f' rowspan="{rspan}"' if rspan > 1 else ""
                cspan_attr = f' colspan="{cspan}"' if cspan > 1 else ""
                inner = (
                    (f'<span class="tag">{esc(top_type)}</span>' if top_type else "")
                    + f'<b>{esc(bl["title"])}</b>'
                )
                cells.append(
                    f'<td class="mx-ev"{rspan_attr}{cspan_attr} style="--c:{esc(color)}">{inner}</td>'
                )
                c += cspan
            elif not covered[r][c]:
                cells.append('<td class="mx-empty"></td>')
                c += 1
            else:
                c += 1
        rows_html.append(f'<tr><th scope="row" class="mx-time">{esc(slot)}</th>{"".join(cells)}</tr>')

    return f"""
      <div class="sched-top">
        <span>{esc(day["world"])}</span>
        <span>{esc(day["label"])} · {esc(day["date"])}</span>
      </div>
      <table class="mx-table">
        <thead>
          <tr>
            <th scope="col" class="mx-time mx-corner">
              <span class="mx-ax-x">Room &rarr;</span>
              <span class="mx-ax-y">&darr; Time</span>
            </th>
            {head_cols}
          </tr>
        </thead>
        <tbody>{"".join(rows_html)}</tbody>
      </table>"""


def build_html(data: dict) -> str:
    events_by_id = {e["id"]: e for e in data["events"]}
    pages = []
    for idx, day in enumerate(data["schedule"]):
        accent = "#ff3da6" if idx == 0 else "#35c8f0"
        pages.append(
            f"""
    <section class="page" style="--c:{accent}">
      <header class="hdr">
        <div class="hdr-left">
          <img class="hdr-logo" src="{LOGO_IMG}" alt="">
          <div>
            <p class="hdr-kicker">{esc(data["host"])} &middot; {esc(data["university"])}</p>
            <h1 class="hdr-title">{esc(data["name"])} &mdash; Stage Map</h1>
          </div>
        </div>
        <div class="hdr-right">
          <span class="hdr-pill">{esc(day["label"])} &middot; {esc(day["date"])}</span>
          <span class="hdr-url">{esc(data["site"].replace("https://", ""))}</span>
        </div>
      </header>
      <div class="frame sched-card">
        {render_day_table(day, events_by_id)}
      </div>
      <footer class="ftr">
        <span>Schedule timings and rooms are subject to updates on event WhatsApp groups.</span>
        <span>Page {idx + 1} of {len(data["schedule"])}</span>
      </footer>
    </section>"""
        )

    return f"""<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>{esc(data["name"])} Schedule</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Press+Start+2P&family=Rajdhani:wght@600;700&family=Space+Grotesk:wght@500;700&display=swap" rel="stylesheet">
<style>
  @page {{ size: A4 landscape; margin: 0; }}
  :root {{
    --bg: #170630;
    --deep: #0c0220;
    --ink: #12041f;
    --hot: #ff3da6;
    --cyan-hi: #35c8f0;
    --yellow: #F5E611;
    --white: #F5F2F7;
    --mute: #bfb0da;
    --edge: #4a2d78;
    --px: 'Press Start 2P', ui-monospace, 'Courier New', monospace;
    --head: 'Rajdhani', 'Space Grotesk', system-ui, sans-serif;
    --ui: 'Space Grotesk', system-ui, sans-serif;
  }}
  * {{ box-sizing: border-box; margin: 0; padding: 0; }}
  html, body {{
    background: var(--bg);
    color: var(--white);
    font-family: var(--ui);
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }}
  .page {{
    width: 297mm;
    height: 210mm;
    padding: 8mm 10mm 6mm;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    background:
      radial-gradient(85% 55% at 50% -10%, rgba(55, 27, 86, .95), transparent 70%),
      radial-gradient(60% 45% at 92% 85%, rgba(202, 31, 131, .16), transparent 70%),
      var(--bg);
    page-break-after: always;
    overflow: hidden;
  }}
  .page:last-child {{ page-break-after: auto; }}

  .hdr {{
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 4.5mm;
  }}
  .hdr-left {{ display: flex; align-items: center; gap: 10px; }}
  .hdr-logo {{ width: 32px; height: 40px; object-fit: contain; }}
  .hdr-kicker {{
    font: 700 8.5px/1.2 var(--ui);
    letter-spacing: .16em;
    text-transform: uppercase;
    color: var(--mute);
  }}
  .hdr-title {{
    margin-top: 3px;
    font: 400 15px/1.2 var(--px);
    text-transform: uppercase;
    color: var(--yellow);
    text-shadow: 2px 2px 0 rgba(0, 0, 0, .6);
  }}
  .hdr-right {{ text-align: right; display: grid; gap: 4px; justify-items: end; }}
  .hdr-pill {{
    display: inline-block;
    padding: 5px 9px 4px;
    font: 400 8.5px/1 var(--px);
    text-transform: uppercase;
    color: var(--ink);
    background: var(--c);
  }}
  .hdr-url {{
    font: 700 10px/1 var(--ui);
    letter-spacing: .14em;
    text-transform: uppercase;
    color: var(--cyan-hi);
  }}

  .frame {{
    position: relative;
    flex: 1;
    display: flex;
    flex-direction: column;
    background: linear-gradient(180deg, rgba(47, 20, 82, .94), rgba(20, 6, 44, .97));
    border: 2.5px solid var(--white);
    box-shadow: -5px 5px 0 0 color-mix(in srgb, var(--c) 58%, #12041f);
    overflow: hidden;
  }}
  .sched-top {{
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 7px 12px 6px;
    font: 400 8px/1.2 var(--px);
    text-transform: uppercase;
    color: var(--ink);
    background: var(--c);
  }}
  .mx-table {{
    width: 100%;
    flex: 1;
    border-collapse: collapse;
    table-layout: fixed;
    text-align: center;
  }}
  .mx-time {{
    width: 94px;
    padding: 3px 6px;
    text-align: left;
    white-space: nowrap;
    font: 700 9px/1.15 var(--ui);
    font-variant-numeric: tabular-nums;
    color: var(--yellow);
    background: #12041f;
    border-right: 2px solid var(--edge);
    border-bottom: 1px solid rgba(74, 45, 120, .45);
  }}
  .mx-corner {{
    padding: 4px 6px;
    background: #0c0220;
    border-bottom: 2px solid var(--edge);
  }}
  .mx-ax-x, .mx-ax-y {{
    display: block;
    font: 400 5.5px/1.3 var(--px);
    text-transform: uppercase;
  }}
  .mx-ax-x {{ text-align: right; color: var(--white); }}
  .mx-ax-y {{ margin-top: 2px; text-align: left; color: var(--yellow); }}
  .mx-room {{
    padding: 6px 3px 5px;
    font: 400 6.5px/1.25 var(--px);
    text-transform: uppercase;
    color: var(--white);
    background: #140529;
    border-right: 1px solid rgba(74, 45, 120, .5);
    border-bottom: 2px solid var(--c);
  }}
  .mx-empty {{
    background: rgba(12, 2, 32, .35);
    border-right: 1px solid rgba(74, 45, 120, .28);
    border-bottom: 1px solid rgba(74, 45, 120, .32);
  }}
  .mx-ev {{
    padding: 3px 3px;
    vertical-align: middle;
    background: color-mix(in srgb, var(--c, #7d67ad) 22%, #16072c);
    border-right: 1px solid color-mix(in srgb, var(--c, #7d67ad) 42%, rgba(74, 45, 120, .5));
    border-bottom: 1px solid color-mix(in srgb, var(--c, #7d67ad) 42%, rgba(74, 45, 120, .5));
    box-shadow: inset 0 2.5px 0 var(--c, #7d67ad);
  }}
  .mx-ev .tag {{
    display: inline-block;
    max-width: 100%;
    margin-bottom: 3px;
    padding: 2px 4px 1.5px;
    font: 400 5px/1.3 var(--px);
    text-transform: uppercase;
    color: var(--ink);
    background: var(--c);
  }}
  .mx-ev b {{
    display: block;
    font: 700 10.5px/1.1 var(--head);
    letter-spacing: .02em;
    text-transform: uppercase;
    color: var(--white);
  }}
  .mx-break {{
    padding: 4px 10px;
    text-align: center;
    background: rgba(245, 230, 17, .16);
    border-top: 1.5px solid var(--yellow);
    border-bottom: 1.5px solid var(--yellow);
  }}
  .mx-break span {{
    font: 400 7.5px/1.2 var(--px);
    letter-spacing: .08em;
    text-transform: uppercase;
    color: var(--yellow);
  }}
  .ftr {{
    margin-top: 3mm;
    display: flex;
    justify-content: space-between;
    font: 500 8.5px/1 var(--ui);
    color: var(--mute);
  }}
</style>
</head>
<body>
{"".join(pages)}
</body>
</html>"""


def main() -> int:
    browser = next((b for b in BROWSERS if b.exists()), None)
    if not browser:
        print("Neither Chrome nor Edge found", file=sys.stderr)
        return 1

    data = load_site_data()
    html_str = build_html(data)

    with tempfile.TemporaryDirectory() as tmp:
        html_path = Path(tmp) / "schedule.html"
        html_path.write_text(html_str, encoding="utf-8")
        user_data = Path(tmp) / "profile"
        cmd = [
            str(browser),
            "--headless=new",
            "--disable-gpu",
            "--no-first-run",
            "--no-default-browser-check",
            f"--user-data-dir={user_data}",
            "--no-pdf-header-footer",
            "--virtual-time-budget=4000",
            f"--print-to-pdf={OUT_PDF}",
            html_path.as_uri(),
        ]
        subprocess.run(cmd, check=True)

    size_kb = OUT_PDF.stat().st_size / 1024
    print(f"Wrote {OUT_PDF} ({size_kb:.1f} KB)")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

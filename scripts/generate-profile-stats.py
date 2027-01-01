"""Refresh the trailing 365 UTC days using GitHub's contribution calendar."""
import json
import os
from datetime import datetime, timedelta, timezone
from pathlib import Path
from urllib.request import Request, urlopen
from xml.etree import ElementTree

OUT = Path(__file__).resolve().parents[1] / "assets/generated"
COLORS = ["#1B2030", "#30294D", "#514477", "#7864AD", "#B39AEF"]


def fetch(now):
    start = (now - timedelta(days=364)).replace(hour=0, minute=0, second=0)
    query = """query($from: DateTime!, $to: DateTime!) {
      user(login:"rakhaftn") { contributionsCollection(from:$from,to:$to) {
        contributionCalendar { weeks { contributionDays { date contributionCount } } }
      } }
    }"""
    body = {"query": query, "variables": {"from": start.isoformat(), "to": now.isoformat()}}
    request = Request("https://api.github.com/graphql", json.dumps(body).encode(), {
        "Authorization": "Bearer " + os.environ["GITHUB_TOKEN"],
        "Content-Type": "application/json", "User-Agent": "rakhaftn-profile"})
    with urlopen(request, timeout=30) as response:
        result = json.load(response)
    if result.get("errors"):
        raise RuntimeError("Incomplete GitHub response")
    weeks = result["data"]["user"]["contributionsCollection"]["contributionCalendar"]["weeks"]
    return [day for week in weeks for day in week["contributionDays"]]


def streaks(counts):
    current = longest = 0
    for count in counts:
        current = current + 1 if count else 0
        longest = max(current, longest)
    return current, longest


def label(x, y, value, size=17, color="#D8DCE5"):
    return f'<text x="{x}" y="{y}" font-size="{size}" fill="{color}">{value}</text>'


def panel(height, title, content):
    return f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 {height}">
<title>{title}</title>
<rect x="2" y="2" width="896" height="{height-4}" fill="#101522" stroke="#A99B7C"/>
<path d="M5 20V5H20 M880 5H895V20 M5 {height-20}v15h15 M880 {height-5}h15v-15" stroke="#C6AC73" fill="none"/>
<g font-family="Georgia, serif" text-anchor="middle">{content}</g></svg>
"""


def render(days, end):
    dates = [end - timedelta(days=i) for i in reversed(range(365))]
    counts = [d["contributionCount"] for d in days]
    if [d["date"] for d in days] != list(map(str, dates)) or any(
            type(n) is not int or n < 0 for n in counts):
        raise ValueError("Invalid or incomplete calendar")
    values = [sum(counts), *streaks(counts)]
    names = ["Contributions", "Current streak", "Longest streak"]
    stats = '<path stroke="#A99B7C" d="M300 40v68 M600 40v68 M350 26h90l10 -6 10 6h90" fill="none"/>'
    for x, n, name in zip([150, 450, 750], values, names):
        stats += label(x, 75, n, 51, "#C6AC73") + label(x, 107, name, 29)
    stats += label(450, 145, f"365 days through {end} · streaks in days · UTC", 22)
    chart = ""
    offset = (dates[0].weekday() + 1) % 7
    for i, (date, count) in enumerate(zip(dates, counts)):
        week, row = divmod(i + offset, 7)
        x, y = 60 + week * 15.5, 42 + row * 16
        if date.day == 1:
            chart += label(min(x+10, 870), 30, date.strftime("%b"))
        color = COLORS[sum(count >= t for t in (1, 3, 6, 10))]
        chart += f'<rect x="{x}" y="{y}" width="13" height="13" rx="2" fill="{color}"><title>{date}: {count}</title></rect>\n'
    for y, name in zip([70, 102, 134], ["Mon", "Wed", "Fri"]):
        chart += label(31, y, name)
    for i, name in enumerate(["0", "1–2", "3–5", "6–9", "10+"]):
        x = 550 + i * 68
        chart += f'<rect x="{x}" y="170" width="13" height="13" fill="{COLORS[i]}"/>'
        chart += label(x+36, 183, name)
    chart += label(150, 183, "Contributions per day")
    return {"stats.svg": panel(164, " · ".join(f"{k}: {v}" for k, v in zip(names, values)), stats),
            "contributions.svg": panel(202, f"Daily contributions through {end}", chart)}


if __name__ == "__main__":
    now = datetime.now(timezone.utc).replace(microsecond=0)
    assets = render(fetch(now), now.date())
    for svg in assets.values():
        ElementTree.fromstring(svg)
    for name, svg in assets.items():
        (OUT / name).write_text(svg, encoding="utf-8")

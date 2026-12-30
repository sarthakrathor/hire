"""Read the public ISRO recruitment index and report application windows."""
import json
import sys
from datetime import datetime
from html.parser import HTMLParser
from urllib.parse import urljoin, urlsplit
from urllib.request import urlopen
from zoneinfo import ZoneInfo

INDEX = "https://www.isro.gov.in/ViewAllOpportunities.html"


class Table(HTMLParser):
    def __init__(self):
        super().__init__()
        self.rows = []
        self.cells = []
        self.parts = None
        self.link = None

    def handle_starttag(self, tag, attrs):
        if tag == "tr":
            self.cells = []
            self.link = None
        elif tag == "td":
            self.parts = []
        elif tag == "a" and self.parts is not None:
            href = dict(attrs).get("href")
            if href:
                url = urljoin(INDEX, href)
                parsed = urlsplit(url)
                if parsed.scheme == "https" and parsed.hostname == "www.isro.gov.in":
                    self.link = url

    def handle_data(self, data):
        if self.parts is not None:
            self.parts.append(data)

    def handle_endtag(self, tag):
        if tag == "td" and self.parts is not None:
            self.cells.append(" ".join(" ".join(self.parts).split()))
            self.parts = None
        elif tag == "tr" and len(self.cells) >= 5:
            self.rows.append((self.cells, self.link))


def scan(html, today):
    table = Table()
    table.feed(html)
    active = []
    skipped = 0
    for cells, link in table.rows:
        location, title, number, start, end = cells[:5]
        try:
            opening = datetime.strptime(start, "%B %d, %Y").date()
            closing = datetime.strptime(end, "%B %d, %Y").date()
        except ValueError:
            skipped += 1
            continue
        if opening <= today <= closing:
            active.append(dict(location=location, title=title, number=number,
                               deadline=closing.isoformat(), details=link or INDEX))
    if len(table.rows) == skipped:
        raise ValueError("No dated recruitment rows recognized")
    return dict(active=active, rows=len(table.rows), unparsed=skipped)


if __name__ == "__main__":
    with urlopen(INDEX, timeout=25) as response:
        html = response.read().decode("utf-8", errors="replace")
    report = scan(html, datetime.now(ZoneInfo("Asia/Kolkata")).date())
    json.dump(report, sys.stdout, indent=2)
    print()

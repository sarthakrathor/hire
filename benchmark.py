"""Single-pass public recruitment page benchmark. Never log response bodies."""
import os
import re
import ssl
import time
from concurrent.futures import ThreadPoolExecutor
from html.parser import HTMLParser
from urllib.error import HTTPError, URLError
from urllib.request import urlopen

# Each organization has one representative entry point, not full coverage.
SOURCES = {
    "ISRO": "www.isro.gov.in/ViewAllOpportunities.html",
    "DRDO RAC": "rac.gov.in/",
    "C-DAC": "www.cdac.in/index.aspx?id=current_jobs",
    "NIC": "recruitment.nic.in/",
    "NIELIT": "www.nielit.gov.in/form?center=&formName=Recruitments",
    "DIC": "dic.gov.in/careers/",
    "MeitY": "www.meity.gov.in/offerings/vacancies",
    "CSIR": "www.csir.res.in/en/career-opportunities/recruitment?page=0",
    "IIT Delhi": "ird.iitd.ac.in/current-openings",
    "IIT Bombay": "www.iitb.ac.in/career/apply/staff",
    "BEL": "bel-india.in/job-notifications/?page_num=1",
    "BHEL": "careers.bhel.in/index.jsp",
    "ONGC": "ongcindia.com/web/eng/career/recruitment-notice",
    "NTPC": "ntpc.co.in/node/266",
    "GAIL": "www.gailonline.com/CRApplyingGail.html",
    "SBI": "sbi.bank.in/web/careers/current-openings",
    "RBI": "opportunities.rbi.org.in/Scripts/Vacancies.aspx",
    "SEBI": "www.sebi.gov.in/sebiweb/other/careers.jsp",
    "NABARD": "www.nabard.org/careers-notices1.aspx?cid=693&id=26",
    "IBPS": "www.ibps.in/",
}


class Page(HTMLParser):
    def __init__(self):
        super().__init__()
        self.hidden = False
        self.parts = []
        self.links = set()

    def handle_starttag(self, tag, attrs):
        if tag in ("script", "style"):
            self.hidden = True
        if tag == "a":
            href = dict(attrs).get("href") or ""
            if href and not href.startswith(("#", "javascript:")):
                self.links.add(href)

    def handle_endtag(self, tag):
        if tag in ("script", "style"):
            self.hidden = False

    def handle_data(self, data):
        if not self.hidden:
            self.parts.append(data)

    def classify(self):
        text = " ".join(" ".join(self.parts).lower().split())
        if re.search("access denied|request blocked|human visitor|page not found|manual testing|access is restricted", text):
            return "Block or error page"
        if len(text) < 200:
            return "Thin page / JS"
        if re.search(r"advt|advertisement|vacanc|recruitment|job openings|posted \d", text) and self.links:
            return "Recruitment signals"
        return "Inspect manually"


def probe(item):
    name, path = item
    start = time.monotonic()
    status, size, links, pdfs = "-", "-", "-", "-"
    try:
        with urlopen("https://" + path, timeout=15) as response:
            status = response.status
            body = response.read(2_000_001)
            size = len(body)
            page = Page()
            page.feed(body.decode("utf-8", errors="replace"))
            links = len(page.links)
            pdfs = sum(".pdf" in url.lower() for url in page.links)
            result = "Over 2 MB" if size > 2_000_000 else page.classify()
    except HTTPError as error:
        status, result = error.code, "HTTP error"
    except URLError as error:
        result = "TLS failure" if isinstance(error.reason, ssl.SSLError) else type(error.reason).__name__
    except (OSError, ValueError) as error:
        result = type(error).__name__
    return f"| {name} | {status} | {time.monotonic()-start:.2f} | {size} | {links} | {pdfs} | {result} |"


if __name__ == "__main__":
    lines = ["| Source | HTTP | Seconds | Bytes | Links | PDFs | Preliminary signal |",
             "|---|---|---|---|---|---|---|"]
    with ThreadPoolExecutor(max_workers=5) as pool:
        lines.extend(pool.map(probe, SOURCES.items()))
    report = "\n".join(lines)
    print(report)
    if "GITHUB_STEP_SUMMARY" in os.environ:
        with open(os.environ["GITHUB_STEP_SUMMARY"], "a", encoding="utf-8") as output:
            print(report, file=output)

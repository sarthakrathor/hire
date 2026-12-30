"""Replay the Phase 2 cohort. Reference dates are used only for scoring."""
import json
import re
import subprocess
import time
from datetime import datetime
from pathlib import Path
from urllib.parse import urljoin
from urllib.request import urlopen

from bs4 import BeautifulSoup
from playwright.sync_api import sync_playwright


def date_iso(value):
    if not value:
        return None
    for fmt in ("%d/%m/%Y", "%d %b %Y", "%d %B %Y", "%B %d, %Y", "%d.%m.%Y"):
        try:
            return datetime.strptime(value, fmt).date().isoformat()
        except ValueError:
            continue


def match(pattern, text):
    found = re.search(pattern, text, re.I)
    return found.group(1).strip() if found else None


def cohort():
    for line in Path("docs/phase-2.md").read_text().splitlines():
        if not line.startswith("| ") or "](" not in line:
            continue
        _, source, item, cutoff, _ = line.split("|")
        label = match(r"\[([^]]+)", item)
        url = match(r"\]\((https://[^)]+)", item)
        reference = date_iso(match(r"(\d+/\d+/\d+|\d+ Jan \d+)", cutoff))
        yield dict(source=source.strip(), reference_label=label, source_url=url,
                   reference_deadline=reference, deadline=None, title=None,
                   application_url=None, notice_url=None, qualification=None,
                   experience=None, pay=None, age_limit=None, vacancies=None,
                   evidence=[], errors=[])


def fetch(url):
    with urlopen(url, timeout=12) as response:
        return response.read(12_000_000)


def pdf(record):
    data = fetch(record["notice_url"])
    if not data.startswith(b"%PDF"):
        raise ValueError("Expected PDF")
    text = subprocess.run(["pdftotext", "-layout", "-", "-"], input=data,
                          stdout=subprocess.PIPE, check=True, timeout=20).stdout.decode()
    if len(text.strip()) < 150 or record["source"] == "IIT Delhi":
        image = subprocess.run(["pdftoppm", "-singlefile", "-scale-to", "2400", "-png", "-"],
                               input=data, capture_output=True, check=True, timeout=25)
        text = subprocess.run(["tesseract", "stdin", "stdout", "--psm", "6"], input=image.stdout,
                              capture_output=True, check=True, timeout=35).stdout.decode()
        record["ocr_first_page"] = True
    return text


def inspect_text(record, text):
    lines = [" ".join(line.split()) for line in text.splitlines() if line.strip()]
    pattern = r"project (?:scientist|assistant|associate|attendant|engineer|consultant|manager)|research (?:fellow|associate|scholar)|jrf|srf|security assistant|director|qualification|salary|stipend|consolidated|experience|years? of age|application.*(?:by|before|date)|2027|(?:rs\.?|₹)\s*\d"
    record["evidence"] = [line[:185] for line in lines if re.search(pattern, line, re.I)][:10]
    if record["source"] == "IIT Delhi":
        # Keep the role table separate from general application instructions.
        if re.search(r"advertisement is hereby withdrawn|treated as cancelled", text, re.I):
            record["withdrawn"] = True
            record["evidence"] = ["Withdrawal found in attached notice"]
            return
        start = next((i for i, line in enumerate(lines) if re.search(
            r"post\s*\(s|qualifications|pay[- ]slab|fellowship /", line, re.I)), 10)
        excerpt = lines[max(0, start-1):start+19]
        record["evidence"] = excerpt
        for line in excerpt:
            role = match(r"\b((?:(?:sr|jr|senior|junior)\.?\s+)?(?:project\s+)?(?:research manager|project coordinator|scientist|research fellow|research associate|project assistant|project attendant|project engineer|project consultant|project manager|project associate|project scientist|JRF|SRF))\b", line)
            if role and re.search(r"\d", line):
                record["title"] = role
                record["vacancies"] = match(r"\(\s*(\d{1,2})\s*\)", line)
                break
    if record["source"] == "CSIR":
        flat = " ".join(lines)
        record["title"] = match(r"\b(Security Assistant|Directors?)\b", flat)
        dates = re.findall(r"\b(?:[0-3]?\d[./]01[./]2027|[0-3]?\d(?:st|nd|rd|th)? January,? 2027)", flat, re.I)
        unique = {date_iso(re.sub(r"(?<=\d)(st|nd|rd|th)|,", "", d)) for d in dates}
        primary = match(r"Last Date for receipt / submission of applications:\s*(\d\d\.\d\d\.\d{4})", flat)
        if primary:
            record["deadline"] = date_iso(primary)
            record["additional_dates"] = sorted(d for d in unique if d and d != record["deadline"])
        elif len(unique) == 1:
            record["deadline"] = unique.pop()


def render(page, records):
    url = records[0]["source_url"]
    if records[0]["source"] == "NIELIT":
        page.goto("https://www.nielit.gov.in/form?center=&formName=Recruitments", wait_until="domcontentloaded")
        row = page.locator("tr").filter(has_text="07/361/2026/NDL/FM").last
        text = row.inner_text()
        r = records[0]
        r["title"] = text.split("to be deployed")[0].lstrip("0123456789 \t\n")
        r["deadline"] = date_iso(re.findall(r"\d\d/\d\d/\d{4}", text)[-1])
        for link in row.locator("a").all():
            if "apply" in link.inner_text().lower():
                r["application_url"] = link.get_attribute("href")
            if link.inner_text().strip() == "Advertisement":
                r["notice_url"] = link.get_attribute("href")
        return
    page.goto(url, wait_until="domcontentloaded")
    page.locator("tbody tr").first.wait_for()
    lookup = {r["reference_label"].split()[-1]: r for r in records}
    for number in range(1, 6):
        if number > 1:
            page.get_by_text(str(number), exact=True).last.click()
            page.wait_for_function("old => document.querySelector('tbody').innerText !== old", arg=previous)
        previous = page.locator("tbody").first.inner_text()
        for row in page.locator("tbody tr").all():
            cells = row.locator("td").all_inner_texts()
            key = match(r"IRD[-/](\d+)", cells[0])
            if key not in lookup or "corrigendum" in row.inner_text().lower():
                continue
            r = lookup[key]
            r.update(project=cells[1], department=cells[2], advertisement=cells[0],
                     walk_in=cells[4], deadline=date_iso(match(r"(\d\d/\d\d/\d{4})", row.inner_text())))
            r["notice_url"] = urljoin(url, row.locator("a").first.get_attribute("href"))


def extract(r):
    source = r["source"]
    url = r["source_url"]
    if source == "IBPS":
        soup = BeautifulSoup(fetch(url), "html.parser")
        text = " ".join(soup.get_text(" ", strip=True).split())
        title = text.split("Important Events")[0].strip()
        half = len(title) // 2
        r["title"] = title[:half] if title[:half] == title[half+1:] else title[:340]
        close = match(r"Closure of registration of application\s*(\d\d/\d\d/\d{4})", text)
        if close:
            r["application_url"] = url
            r["deadline"] = date_iso(close)
            r["opens"] = date_iso(match(r"Commencement of online registration of application\s*(\d\d/\d\d/\d{4})", text))
            r["evidence"] = [match(r"(Closure of registration of application.{0,29})", text)]
    elif source == "RBI":
        soup = BeautifulSoup(fetch(url), "html.parser")
        text = " ".join(soup.get_text(" ", strip=True).split())
        r["title"] = match(r"(Engagement of Part.{1,170}?Kolkata)", text)
        r["deadline"] = date_iso(match(r"before 16:30 hours on ([A-Za-z]+ \d+, \d{4})", text))
        r["evidence"] = re.findall(r".{0,45}(?:MBBS|years. experience|16:30|per hour).{0,70}", text, re.I)[:6]
    else:
        if source == "CSIR":
            r["notice_url"] = url
        if r["notice_url"]:
            inspect_text(r, pdf(r))


def main():
    records = list(cohort())
    assert len(records) == 35
    with sync_playwright() as pw:
        browser = pw.chromium.launch(channel="chrome")
        for source in ("IIT Delhi", "NIELIT"):
            group = [r for r in records if r["source"] == source]
            page = browser.new_page()
            page.set_default_timeout(18000)
            try:
                render(page, group)
            except Exception as exc:
                print("Browser error", source, str(exc)[:180])
            page.close()
        browser.close()
    from concurrent.futures import ThreadPoolExecutor

    def process(r):
        try:
            extract(r)
        except Exception as exc:
            r["errors"].append(str(exc)[:100])
        snippet = " ".join(r["evidence"])
        if r.get("ocr_first_page"):
            r["pay_start_candidate"] = match(r"Rs[.,]?\s*(\d{1,3}(?:,\d{2})?,\d{3})", snippet)
        r["deadline_match"] = r["deadline"] == r["reference_deadline"]
        time.sleep(0.5)
        return r

    with ThreadPoolExecutor(max_workers=3) as pool:
        for record in pool.map(process, records):
            print("RECORD", json.dumps(record, ensure_ascii=False), flush=True)


if __name__ == "__main__":
    main()

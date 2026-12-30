"""Phase 2: collect public recruitment leads for manual deadline review."""
import asyncio
from datetime import datetime
import re
import time
from urllib.parse import urljoin
from zoneinfo import ZoneInfo

import httpx
from bs4 import BeautifulSoup
from playwright.async_api import async_playwright, TimeoutError as BrowserTimeout
from benchmark import SOURCES

RENDER = ("NIELIT", "MeitY", "IIT Delhi")
STATIC = ("C-DAC", "CSIR", "IIT Bombay", "ONGC", "NTPC", "RBI", "IBPS")
START = {
    "C-DAC": "Rolling Advertisements", "CSIR": "Advertisement No",
    "IIT Bombay": "New Job Openings", "ONGC": "Recruitment Notice-2026",
    "NTPC": "Jobs at NTPC", "RBI": "Dec ", "IBPS": "Recent updates",
}
SKIP = re.compile(r"result|shortlist|call letter|admit card|selected candidate|marksheet|interview schedule", re.I)


async def render(browser, url):
    page = await browser.new_page()
    try:
        response = await page.goto(url, wait_until="domcontentloaded", timeout=35000)
        try:
            await page.wait_for_function(
                r"() => document.body.innerText.includes('IITD-IRD-') || document.body.innerText.includes('End Date') || document.body.innerText.includes('Last Date')", timeout=16000)
        except BrowserTimeout:
            pass
        return response.status, page.url, await page.content()
    finally:
        await page.close()


async def collect(name, browser, client):
    start = time.monotonic()
    url = "https://" + SOURCES[name]
    if name in RENDER:
        status, url, html = await render(browser, url)
    else:
        response = await client.get(url)
        status, url, html = response.status_code, str(response.url), response.text
    soup = BeautifulSoup(html, "html.parser")
    for element in soup.select("script,style,header,footer,nav,noscript"):
        element.decompose()
    lines = list(soup.stripped_strings)
    marker = START.get(name)
    if marker:
        index = next((i for i, s in enumerate(lines) if marker.lower() in s.lower()), 0)
        lines = lines[max(0, index - 2):]
    output = [f"## {name} HTTP {status} in {time.monotonic()-start:.1f}s"]
    if name == "IIT Delhi":
        output.append("ROWS " + str(len(soup.select("tbody tr"))))
    seen = set()
    for link in soup.select("a[href]"):
        href = urljoin(url, link["href"])
        label = " ".join(link.stripped_strings)
        if href in seen or not href.startswith("https://") or SKIP.search(label):
            continue
        if not re.search(r"\.pdf|apply|advt|application|recruitment|vacanc|engagement|advertisement|project staff|rolling", label + " " + href, re.I):
            continue
        seen.add(href)
        output.append(f"LINK {label[:85]} {href[:240]}")
        if len(seen) >= 14:
            break
    text = " | ".join(" ".join(line.split()) for line in lines)
    output.append("TEXT " + text[:(12000 if name == "IIT Delhi" else 3800)])
    if name in ("IBPS", "RBI", "NTPC", "C-DAC"):
        candidates = sorted(link for link in seen if re.search(
            r"^https://(ibpsreg\.ibps\.in/|opportunities\.rbi\.org\.in/Scripts/bs_viewcontent.aspx|careers\.ntpc\.co\.in/|careers\.cdac\.in)", link))
        if name == "RBI":
            candidates = candidates[-3:]
        for target in candidates:
            try:
                detail = await client.get(target, timeout=6)
                body = BeautifulSoup(detail.text, "html.parser")
                words = " ".join(body.get_text(" ", strip=True).split())
                dates = re.findall(r".{0,65}(?:2027|[./-]27\b|2026).{0,30}", words)
                output.append(f"DETAIL {target} {detail.status_code} {words[:85]} {dates[:10]}")
            except httpx.HTTPError as error:
                output.append(f"DETAIL {target} {type(error).__name__}")
    if name == "CSIR":
        output.append("TAIL " + text[-1800:])
    return "\n".join(output)


async def main():
    print(datetime.now(ZoneInfo("Asia/Kolkata")))
    async with async_playwright() as pw, httpx.AsyncClient(follow_redirects=True, timeout=20) as client:
        browser = await pw.chromium.launch(channel="chrome")
        for group in (RENDER, STATIC[:4], STATIC[4:]):
            results = await asyncio.gather(*(collect(n, browser, client) for n in group), return_exceptions=True)
            for name, result in zip(group, results):
                if isinstance(result, Exception):
                    result = f"## {name} {type(result).__name__} {str(result)[:130]}"
                print(result, flush=True)
        await browser.close()


if __name__ == "__main__":
    asyncio.run(main())

from datetime import date
import unittest

from discover import scan

ROW = """<tr><td>Centre</td><td>Project Engineer</td><td>Example</td>
<td>January 01, 2026</td><td>January 10, 2026</td>
<td><a href="example.html">Details</a></td></tr>"""


class DiscoveryTest(unittest.TestCase):
    def test_window(self):
        report = scan(ROW, date(2026, 1, 10))
        self.assertEqual(report["active"][0]["details"], "https://www.isro.gov.in/example.html")
        self.assertFalse(scan(ROW, date(2026, 1, 11))["active"])
        self.assertFalse(scan(ROW, date(2025, 12, 31))["active"])

    def test_unknown_dates(self):
        report = scan(ROW + ROW.replace("January", "Unknown"), date(2026, 1, 1))
        self.assertEqual(report["unparsed"], 1)

    def test_missing_table(self):
        with self.assertRaises(ValueError):
            scan("<html>Unavailable</html>", date.today())

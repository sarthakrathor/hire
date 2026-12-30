# Phase 2C · structured extraction, 30 December 2026 IST

[35 records](../data/phase-2c.json) · [Python collector](../phase2c.py) · [Workflow](../.github/workflows/phase2c.yml)

## What was tested

The five sources represent all 35 dated items from [Phase 2](phase-2.md). The input provides stable links, labels and comparison dates. Each pass reads deadlines independently from current pages or PDF text. A missing deadline scores as a miss. The replay tests known records. It cannot measure discovery recall, form submission, or reliability on unseen ads.

| Source | Records | Initial exact dates | Revised exact dates | Detail source |
|---|---:|---:|---:|---|
| IIT Delhi | 21 | 21 | 21 | Five browser pages, linked first-page OCR |
| IBPS | 10 | 10 | 10 | Registration windows for individual employers |
| CSIR | 2 | 1 | 2 | PDF text |
| NIELIT | 1 | 1 | 1 | Rendered listing. Fileviewer returned HTML |
| RBI | 1 | 1 | 1 | Full HTML notice |
| Total | 35 | 34 (97.1%) | 35 (100%) | Calendar day only |

[Baseline](https://github.com/sarthakrathor/hire/actions/runs/52689333461) · [Revised run with bounded setup](https://github.com/sarthakrathor/hire/actions/runs/52690830870) · [Withdrawal and table check](https://github.com/sarthakrathor/hire/actions/runs/52691294960)

The baseline withheld CSIR 02/2026 because the PDF contains two cutoffs. Page 1 specifies 12 January at 18:00 as the main cutoff and 27 January at 18:00 for hard-copy receipt from specified distant areas. Both dates are retained. The revised rule was tuned on this sample. The RBI pattern uses the observed time and is specific to this notice.

## Review and limitations

- [IRD 317](https://ird.iitd.ac.in/api/uploadsProjectPositions/project_position_1797931027135_qo3v5wc-e086bcac.pdf) was withdrawn. Exclude it even though its date matched. Of the other 34 records, six were dated 30 December and 28 later. Three IIT entries are walk-ins. A date alone cannot establish online availability.
- IBPS yielded ten opening dates and ten registration links. Four have explicit 17:00 closings. The NIELIT listing includes six roles and one form. Several advertisements cover multiple designations. A single extracted title can be incomplete.
- Source text, OCR and review are different evidence levels. Top-level null values mean unavailable or unverified. Review fields are partial interpretations and should be checked against the linked documents before eligibility decisions. Salary ranges and HRA depend on post and conditions.
- Raw logs contain extracted fragments. The committed JSON reconciles the runs and adds review. Re-running the workflow reads live pages, so the historical sample may disappear. The job does not write to the repository.
- Standard public GitHub Linux runner, Python, Playwright, Poppler and Tesseract. No paid API calls, model inference services or stored Actions artifacts. No scheduled production polling.

## Field coverage in the committed snapshot

| Measure | Count |
|---|---:|
| Deadline agreement after revision | 35/35 |
| Clear deadline-linked registration or form URLs | 11/35 |
| Project name, department and walk-in flag | 21/21 IIT rows |
| IIT role candidates in final automated check | 13/21 |
| IIT starting pay candidates in final automated check | 13/21 |
| Advertisement title or role after cross-pass review | 33/35 |
| Pay information after review | 18/35 |
| Vacancy count after review | 19/35 |
| Qualification information after review | 17/35 |
| Experience information after review | 8/35 |
| Age limits after review | 2/35 |

These are presence counts including partial and tentative readings. Only the deadline day has a complete reference set. IBPS titles include two broad “various posts” descriptions. IRD 362 has no trustworthy title. The other title exclusion is the withdrawn advertisement. Keep the original PDF available, particularly for mixed roles, qualifications and allowances. The NIELIT viewer did not yield PDF bytes. IBPS forms did not supply full employer advertisements in this test.

The [unbounded-thread OCR attempt](https://github.com/sarthakrathor/hire/actions/runs/52690167708) processed only two IIT OCR pages successfully despite a green job. With OMP_THREAD_LIMIT=1 and bounded package setup, both subsequent jobs processed all 21. The JSON uses the baseline and bounded run for dates, and preserves final table candidates separately. The last pass detected the withdrawal automatically. A single known cancellation cannot establish recall on other notices.

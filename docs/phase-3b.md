# Phase 3B · recruitment source review, 30 December 2026

**0 of 20 cleared for unattended monitoring.** This is the intersection of documented authorization, supported access, reliable extraction in Mumbai and free capacity. Zero means insufficient evidence for activation. It is not a finding that every form of access is illegal. [Machine-readable registry](../data/source-registry.json)

## What was measured

One bounded run from the Hire Free database in Mumbai used pg_net to request only the 20 HTTPS robots files, once each with a 12-second timeout. User agent: HirePolicyCheck/1.0 (+https://github.com/sarthakrathor/hire). No scheduled polling, paid infrastructure or Edge invocations were added. The prior [cloud benchmark](cloud-feasibility.md) and [extraction](phase-2c.md) used different networks. These single checks establish neither ongoing uptime nor Edge Function access to vacancy pages.

Eight files had readable wildcard directives with no matching exclusion for the exact listed path. Four returned 403, three 404, one 503, two failed TLS, one timed out and one returned HTML despite 200. Robots results apply to the tested host only. Do not infer that a 403 here blocks a vacancy page or that a 404 grants permission. [Robots Exclusion Protocol](https://www.rfc-editor.org/rfc/rfc9309.html#section-1)

## Admission rule

[Supabase AUP §2.3](https://supabase.com/aup) addresses scraping without explicit authorization and violations of terms or robots directives, including storing or processing the resulting datasets. Assess automated access, data storage, public display, attribution, document copies and direct links separately. Public access and permission to reproduce content alone do not settle the complete workflow. This is a deployment decision for Hire, not a legal opinion. Record an applicable license, publisher permission or documented feed agreement before enabling a source. Review each linked host separately. Leave earlier benchmark data out of Supabase pending review.

## Source evidence

The first column links to the candidate listing, including unresolved legacy routes. The second links to the tested policy file. Links in the last column document policy leads, some explicitly limited to other hosts. A missing policy means none applicable was verified in this review.

| Source | Mumbai robots result | Scope and evidence |
|---|---|---|
| [ISRO](https://www.isro.gov.in/ViewAllOpportunities.html) | [http 404](https://www.isro.gov.in/robots.txt) | ISRO permits accurate attributed reuse of its own material, subject to stated conditions, and allows linking. Automated retrieval scope unresolved. [Policy](https://www.isro.gov.in/Website_Policy.html) |
| [DRDO RAC](https://rac.gov.in/) | [http 403](https://rac.gov.in/robots.txt) | DRDO parent portal requests permission for reproduction. RAC scope unverified. [Policy](https://drdo.gov.in/drdo/en/copyright-policy) |
| [C-DAC](https://www.cdac.in/index.aspx?id=current_jobs) | [timeout](https://www.cdac.in/robots.txt) | Portal requires prior reproduction permission and attribution. [Policy](https://www.cdac.in/index.aspx?id=legal_notice) |
| [NIC](https://recruitment.nic.in/) | [tls failure](https://recruitment.nic.in/robots.txt) | NIC portal requests permission for reproduction and permits linking. Recruitment subdomain scope uncertain. [Policy](https://www.nic.gov.in/website-policies/) |
| [NIELIT](https://www.nielit.gov.in/form?center=&formName=Recruitments) | [no matching disallow](https://www.nielit.gov.in/robots.txt) | Regional policy alone cannot establish HQ access and reuse rights. [Policy](https://www.nielit.gov.in/kolkata/content/website-policies-0) |
| [DIC](https://dic.gov.in/careers/) | [no matching disallow](https://dic.gov.in/robots.txt) | Different host and policy text references another product. No grant inferred. [Policy](https://careers.dic.gov.in/hyperlink-policy) |
| [MeitY](https://www.meity.gov.in/offerings/vacancies) | [http 403](https://www.meity.gov.in/robots.txt) | No confirmed vacancy feed grant on main portal. Separate scheme sites excluded. [Policy](https://www.meity.gov.in/policies) |
| [CSIR](https://www.csir.res.in/en/career-opportunities/recruitment?page=0) | [no matching disallow](https://www.csir.res.in/robots.txt) | Prior permission for reproduction and attribution specified. [Policy](https://www.csir.res.in/en/website-policies) |
| [IIT Delhi](https://ird.iitd.ac.in/current-openings) | [no matching disallow](https://ird.iitd.ac.in/robots.txt) | No IRD-specific automated access and reuse grant verified. |
| [IIT Bombay](https://www.iitb.ac.in/career/apply/staff) | [no matching disallow](https://www.iitb.ac.in/robots.txt) | Departmental site policies do not establish staff portal rights. |
| [BEL](https://bel-india.in/job-notifications/?page_num=1) | [tls failure](https://bel-india.in/robots.txt) | No production recruitment grant verified. Test domain excluded. |
| [BHEL](https://careers.bhel.in/index.jsp) | [http 403](https://careers.bhel.in/robots.txt) | Main-site permission limited to listed purposes including private study and research with attribution. Separate careers host. [Policy](https://www.bhel.com/terms-use) |
| [ONGC](https://ongcindia.com/web/eng/career/recruitment-notice) | [no matching disallow](https://ongcindia.com/robots.txt) | No affirmative recruitment automation grant verified. [Policy](https://ongcindia.com/web/eng/disclaimer/disclaimer) |
| [NTPC](https://ntpc.co.in/node/266) | [http 403](https://ntpc.co.in/robots.txt) | Limited media-use terms do not establish a general job aggregation grant. [Policy](https://www.ntpc.co.in/disclaimer) |
| [GAIL](https://www.gailonline.com/CRApplyingGail.html) | [http 404](https://www.gailonline.com/robots.txt) | Portal requires prior permission for reproduction. [Policy](https://www.gailonline.com/CopyrightPolicy.html) |
| [SBI](https://sbi.bank.in/web/careers/current-openings) | [no matching disallow](https://sbi.bank.in/robots.txt) | Previous careers route returned 404 from GitHub. Banking product terms excluded. |
| [RBI](https://opportunities.rbi.org.in/Scripts/Vacancies.aspx) | [html instead of rules](https://opportunities.rbi.org.in/robots.txt) | Main website distinguishes attributed copying and permission for internal links. Confirm scope for Opportunities. [Policy](https://rbi.org.in/scripts/Disclaimer.aspx) [RSS](https://rbi.org.in/Scripts/rss.aspx) |
| [SEBI](https://www.sebi.gov.in/sebiweb/other/careers.jsp) | [no matching disallow](https://www.sebi.gov.in/robots.txt) | Linking permitted by policy. Reproduction requires permission. RSS lists regulatory updates. [Policy](https://www.sebi.gov.in/website-policy.html) [RSS](https://www.sebi.gov.in/rss.html) |
| [NABARD](https://www.nabard.org/careers-notices1.aspx?cid=693&id=26) | [http 503](https://www.nabard.org/robots.txt) | No careers-specific grant verified. Terms for unrelated NABARD services excluded. |
| [IBPS](https://www.ibps.in/) | [http 404](https://www.ibps.in/robots.txt) | No explicit recruiting index grant verified. Each employer and registration domain has separate scope. |

RBI describes updates including notifications, speeches and tenders. SEBI lists press releases, circulars and rulings. Neither description establishes a complete recurring vacancy feed. No vacancy-specific public API with verified terms was established across this sample.

## Highest-value next checks

1. ISRO has comparatively clear reuse terms. Confirm permitted automated retrieval and centre-level exceptions.
2. IIT Delhi IRD and IBPS accounted for 31 of 35 dated rows in Phase 2. One IRD ad was withdrawn. Request structured data, revision events and links for both. IBPS employer registration links have distinct hosts.
3. NIELIT and CSIR have readable directives and previously yielded technical or specialist notices. Seek explicit HQ and lab coverage and conditions before testing.
4. For any cleared source, verify the actual deployment client and region against the allowed endpoint. Establish a permitted interval, then audit seven days against publisher listings, including amendments. Record availability, missed notices, stale entries, p95 discovery lag and measured usage. Do not count an empty template as success. Pause on changed terms or access errors.

## Cost boundary

The study used the existing Free project. Marginal paid services required: ₹0. No monthly billing statement was inspected. With one function per check, 20 sources every five minutes would require 178,560 invocations over 31 days. This excludes retries, detail processing, notifications and delivery. Actual permitted frequency remains unset. [Capacity assumptions](production-infrastructure.md) · [Supabase pricing](https://supabase.com/pricing)

## Draft permission request (unsent)

We are building Hire, a free personal recruitment discovery project that may later support other candidates. Do you provide an official recruitment feed or permit periodic checks of the specified public recruitment page from a Mumbai cloud service? We would store factual fields such as post, advertisement number, deadline and official URL, attribute your organization, and notify interested candidates of changes. Please specify permitted polling frequency, applicable domains, deep-link and public display conditions, retention rules and how to obtain withdrawals or corrections. We can link to the original documents without hosting copies.

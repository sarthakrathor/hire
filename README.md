# Hire

Discover Indian public-sector recruitment from official sources. Candidates apply directly through the recruiting organization.

## Cloud pilot

The first connector reads ISRO's central listing. It reports dated notices whose application window is open in India and links to official details. It does not check extensions published separately. A missing or unrecognized table is a failed check.

Run the discovery workflow from Actions or use a browser Codespace with Python 3.12:

```sh
python -m unittest
python discover.py
```

Use standard-library Python for the pilot. Keep spending limits at zero. Live checks depend on source availability from the runner. Scheduled monitoring, durable storage, alerts and deployment are future work.

## Next steps

1. Audit missed rows, amendments and official application links. Compare C-DAC, DIC, CSIR and IBPS from cloud runners.
2. Persist shared public notices with publication, discovery and last-checked times. Deduplicate revisions and retire expired notices.
3. Add manual browsing, separate private search profiles and opt-in notifications.

This repository is public. Keep resumes, personal settings, subscription lists and secrets in private storage outside Git and workflow logs.

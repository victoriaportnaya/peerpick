# PeerPick

[Open the elective finder](https://victoriaportnaya.github.io/peerpick/)

PeerPick is an independent, English-language planning tool. It runs as a static site on GitHub Pages with no build step. Open `index.html` locally or serve this directory with a static file server.

## Find courses

1. Choose **Personalize matches** and select interests. Under **Background**, mark the subjects you have studied and optionally add scores out of 100.
2. Use **Import courses** to load your own course JSON or an earlier PeerPick HTML snapshot. The importer reads text and does not execute code from the snapshot.
3. Open a course to check its suggested background against your syllabus. Compare up to three options or save a shortlist.
4. **Peer reviews** accepts voluntary review files from classmates. An export contains interests, background topics, course history, votes and a random identifier. Share it only with people you trust.

## Data and limitations

The public starter catalog uses the [2024](https://kse.ua/kse-media/wp-content/uploads/2024/07/Prikladna-matematika.pdf) and [2025](https://kse.ua/kse-media/wp-content/uploads/2025/03/Prikladna-matematika-1.pdf) KSE Applied Mathematics study plans. Titles are adapted for browsing. Short descriptions and suggested preparation are editorial. PP identifiers are specific to this project. Verify availability, requirements and credits in [KSE Hub](https://hub.kse.today/electives).

The app keeps profile and course data in browser session storage. Use **My profile → Clear my data** before leaving a shared machine. The public version has no access to private Hub credentials, student records or server-side votes. Authentication and live API access are separate from GitHub Pages.

## Example course file

```json
[{"discipline_code":"EXAMPLE1","title":"Example course","level":"BA","ects":4,"tags":["data","math"]}]
```

Deploy the root of the main branch to GitHub Pages. Only static, public files belong here.

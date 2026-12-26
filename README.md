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

The app keeps profile and course data in browser session storage. Use **My profile → Clear my data** before leaving a shared machine. The browser never receives Hub credentials. Authentication and academic imports require a separately configured server and student consent.

## Example course file

```json
[{"discipline_code":"EXAMPLE1","title":"Example course","level":"BA","ects":4,"tags":["data","math"]}]
```

Deploy the root of the main branch to GitHub Pages. Only static, public files belong here.

## Feedback and downloads

**Rate course** records overall quality, interest, difficulty, workload and usefulness on five-point scales. Only aggregates from at least three rating keys per course are displayed. Guest keys are random and kept in the local browser, so resetting storage can lose editing access and guest ratings do not prove enrollment. Private notes stay in the browser tab. Use **Peer reviews → Manage** to update or remove ratings.

**Export my data** creates a JSON or CSV file on the device. Files may include private notes and academic records. Exports omit session credentials, editing keys and files received from other students.

KSE Hub launches `https://victoriaportnaya.github.io/peerpick/` and returns sign-ins to `https://victoriaportnaya.github.io/peerpick/kse.html`. This page removes the query string, checks the sign-in state in the original tab and posts the one-time code to the PeerPick server at `peerpick-kse.ikucha.chatgpt.site`. That server checks the pending request and exchanges the code using PKCE S256. The Hub client secret, PKCE verifier and Hub tokens stay on the server. The app receives a single-use import ticket tied to the same tab. Never commit credentials or log callback URLs.

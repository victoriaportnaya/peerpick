# PeerPick

[Open the elective finder](https://peerpick.study/)

PeerPick is an independent planning tool for KSE students. The production site runs on Vercel with no build step. Open `index.html` locally or serve this directory with a static file server.

## Access to PeerPick

Sign in with KSE Hub and rate five distinct courses from completed terms. If KSE confirms fewer than five eligible courses, rate all of them. If none are eligible, recommendations open immediately. The server checks enrollment and term dates at sign-in. Missing permissions or failed imports do not count as a verified empty history.

Each submission needs all four scores. Students can also report typical weekly hours including class and independent study (0–168, up to one decimal) and whether they would choose the course again. Each question needs three distinct verified answers before the average hours or percentage answering yes appears. Blank answers are excluded independently. Clearing the hours or selecting Skip removes that answer on update. These fields do not affect ranking or unlock requirements. Individual answers are in the student's private JSON and CSV exports. You can choose up to three optional course tags. A tag appears in the summary once three distinct verified students choose it for the same course. Free-text notes stay in the tab. Earlier verified ratings count across sessions. Updating a course replaces its scores. Removing a rating below your required count locks the course finder until you meet the requirement again. Account, export, privacy and rating controls stay available.

The server checks the student’s stored verified ratings before returning averages, similar-student matches, the elective index or the catalog. The browser waits for confirmation before showing the course finder. Source files and static plan examples remain public on GitHub.

## Find courses

1. Choose **My profile** and select interests. Under **Background**, mark the subjects you have studied and optionally add scores out of 100.
2. Use **Import courses** to load your own course JSON or an earlier PeerPick HTML snapshot. The importer reads text and does not execute code from the snapshot.
3. Open a course to see student ratings, its syllabus when available and suggested preparation. **Filters** includes ECTS and courses with ratings. Use the bookmark to save a course or the comparison button to choose up to three. The server looks up one syllabus by course code and title after student sign-in. Document permissions still apply.
4. **Peer reviews** lets signed-in students review eligible courses, edit or delete their ratings and compare published averages. Older peer files stay in a separate private comparison. They cannot unlock a course or change its rank.

## My path

After sign-in and the required ratings, open **My path**. Enter a goal in English or Ukrainian or start with your existing interests. **Adjust plan** changes the estimated start year, duration and elective counts. When the remaining years have a substantial plan, automatic balancing targets 60 ECTS per year across three terms. Adjust the annual target or switch to manual counts. A sparse plan starts with the count budget of three electives per year, including existing electives and requests. You can turn on ECTS balancing manually. **Swap** replaces a suggestion. Changing the goal releases manual choices. Changes stay in the current Hub tab session. **Print / PDF** expands the timeline for a personal copy.

- History, current courses, requests and the optional **Study plan** are separate from suggestions. Progress counts courses from past terms among the records and suggestions displayed for the selected years. It cannot establish exam results or degree completion.
- The planner uses the Hub calendar when available and otherwise assumes a September academic year in Kyiv. It estimates four years for a bachelor's or PhD program and two for a master's. Adjust these for your degree. Records with missing dates or outside the selected period have a separate section.
- My path and the elective archive load the signed-in KSE catalog with no year, term or program restriction, following every page. **Elective archive** lets you search, filter by year and term, and pin a course to a draft slot. The draft uses applicable degree-level offerings and excludes prior courses and program requirements. An elective listed for a different program is flagged and gets lower priority. Listings can be incomplete if Hub omits their elective classification or the request is interrupted. Retry resumes at the first missing page.
- A live round stays tied to its academic year. Historical offerings can inform any suitable study year. Dates are evidence of previous listings only. Verify eligibility, credits, prerequisites and future availability in KSE Hub. Personal picks stay separate from the shared, sanitized catalog cache.
- The planner uses indexed syllabus requirements matched by course code and normalized title. Required topics constrain automatic placement. Recommended topics influence ranking. Where structured requirements are missing it estimates preparation from bilingual titles, catalog metadata and numbered sequences. The syllabus snapshot is refreshed offline, independently of the semantic index. Terms and requirements can change. It follows dependencies back from relevant courses and compares several drafts across the entire degree using a bounded beam search. It scores credit deviations by year and term, then checks alternate placements against prerequisite order. Fixed credits count once. Unknown terms count toward the annual total only. Requests and unknown credits do not increase ECTS. Past offerings retain their observed terms and are estimates for future years. This is a heuristic, so neither optimality nor graduation credits are guaranteed.
- Past courses and selected background can supply preparation immediately. Enrolled, planned and suggested courses can unlock later trimesters. Unknown dates cannot unlock another course within that year. Pending requests, related syllabus topics and embedding similarity alone never supply a prerequisite. Past enrollment does not verify a passing grade. Check official requirements in Hub.
- Open a suggestion to see the courses it builds on and what it prepares you for. Automatic choices avoid missing prerequisites, other-program-only offers and minor-specific capstones. A manual choice can override the suggested order and shows missing background. The planner never submits enrollment requests.
- **ML engineer** and **Хочу стати ML-інженеркою** use the same machine learning and software skills. Explicit additional interests like robotics still count.

### Skills for a profession

When you enter a career goal, the year buttons show where key subjects first appear. **See courses by skill** lists the evidence. A match in a past course title shows prior exposure. Enrollment, requests and future study plan records appear separately. Related syllabus mentions alone never establish mastery. An uncovered topic can reflect incomplete records.

The planner matches missing topics to up to three distinct courses, using goal fit, course topics, preparation and program listings. Options outside the draft stay visible even with no remaining slots. They add no credits or registrations. Past offerings and public plans give examples only. A planned or pre-enrolled status alone never uses an elective slot. The planner counts electives identified by course type or separate election evidence and prioritizes required-course labels.

Use **By study year** in Discover or Saved to group results. The year filter appears when the list includes different years. Reviews are grouped by academic year, newest first.

## Automatic matching after KSE Hub sign-in

Choose **Login with KSE Hub**. My courses, Program, Elective round and Timetable are preselected and can be unchecked. By default the Timetable permission reads only the academic calendar. Importing a week of classes requires a separate opt-in. Once your rating requirement is met, matching runs automatically in the current tab. The round supplied by KSE takes priority over the public list. A closed round is labeled as a preview. When the round is missing, the app identifies the fallback catalog and offers to update permissions.

Enrolled courses are evidence of subject exposure, without a claim that they were passed. Planned and pre-enrolled courses never count as preparation. Existing courses, plans, requests and waiting lists are excluded from new suggestions. Course titles and codes help identify related areas. The interest buttons change the ranking immediately. Scores are an ordering aid and do not estimate a student's grade or enrollment eligibility.

- Chosen interests add up to 40 points, subject history up to 24, and suggested background up to 20.
- Public averages adjust results by up to 16 points in either direction. Interest and usefulness each account for 40% of the adjustment. Difficulty and workload each account for 10% based on how closely they match the student’s preferred levels. The default is balanced. Choosing **Any** neutralizes a dimension. Missing averages have zero effect.

### Match courses to a goal

Type a study or career goal in English or Ukrainian on Discover and press Enter. Try “I want to become a quant” or “Хочу стати квантом”. Use “without programming” or “без програмування” to exclude recognized programming topics and listed coding requirements. A missing topic does not guarantee a course has no programming. Check the syllabus. Use the language switch to change the goal panel and its explanations. The rest of the site stays in English.

The browser identifies career phrases, subject terms, course codes and words in course titles. It combines stored multilingual MiniLM vectors for 42 paths and 69 topics and compares the result with available syllabus vectors. It does not send a prompt to a model or call a chatbot. The browser corrects unambiguous one-edit errors in known terms and shows the correction. Unknown words can still match course titles. Topic suggestions describe possible applications of the skills.

Direct matches appear first. If none are available, PeerPick labels related courses separately. When neither is available in a signed-in selection, it labels the usual suggestions and offers a full-catalog search. The goal score includes up to 100 points of relevance and 35% of the usual personal score. Prompts such as “an easy course” and “менше навантаження” use forecasts where possible. Within a subject, the preference can move the score by up to 15 points. Show all courses also includes lower-ranked results, keeping explicit exclusions. Existing Hub eligibility filters still apply. Clear goal restores the usual ranking. The prompt is kept in this tab's session storage, omitted from exports and shared interests, and removed on clear or sign-out.

### Reading course forecasts

Each forecast estimates the chance of rating a specific criterion 4 or 5 out of 5. High difficulty and workload indicate a demanding course. These experimental estimates are rounded to five percentage points, bounded to 5–95%, and have not been calibrated against future ratings. The average star rating stays separate.

The server estimates each event from three or more verified reviews, adding one positive and one negative observation for smoothing. When three or more similar students contribute, their weighted rate also informs the estimate. The browser blends that prior (weight four) with up to eight of your most similar previously rated courses, weighted by topic overlap and syllabus similarity. When a course lacks a published summary, PeerPick shows insufficient data and omits the forecast. Turning off learning from past ratings removes personal examples. Discover uses semantic similarity. My path uses explicit topics, skills, prerequisite order, calendar terms and fixed degree requirements. A published offering in the planned year takes priority over archived patterns.

To regenerate only the public goal vectors, use Python with numpy, onnxruntime 1.23.2 and tokenizers 0.21.4. Put the pinned MiniLM tokenizer and quantized ONNX model together in a local directory, then run `python tools/build-goals.py /path/to/model`. No private course data is needed.

### Interests from favorite courses

**Learn from favorite courses** is enabled by default on sign-in. PeerPick uses verified past courses rated 4 or 5 for interest. A 5 carries more weight. This adds up to 32 points for related content even when public ratings are unavailable. Selected interests and the anonymous peer component remain separate.

**Review interests** shows the evidence for your favorites and how many courses in your round have indexed syllabi. The current index was produced offline with multilingual MiniLM from 199 linked Hub materials and three earlier syllabi. It uses 384-dimensional embeddings of the course overview, sections sampled across the document and the title. Documents vary by term. New or changed materials need a new index build. The live app does not read your Google Drive.

The signed-in tab compares an elective with each favorite and a weighted average of your favorites. Cosine similarity to the best matching favorite contributes 65% of the comparison and the combined profile contributes 35%. Weak matches are filtered. The semantic and topic components share one 32-point limit. Labels, descriptions, reference topics and title-based comparisons get lower semantic weight. These scores help order courses. They do not predict grades.

The protected API returns vectors for your imported courses. Your inferred profile stays in this tab. Vectors are omitted from exports and saved course copies. Pasting text overrides vector matching for that course. Muting a topic also removes affected courses from vector comparisons. Other active topics can still match.

Hide individual topics or turn the feature off from **Review interests**. Lowering an interest rating below 4 or removing it drops the course from your inferred profile. Automatic interests are recalculated in the current tab after login and rating changes. Syllabus additions to favorites expire with the sign-in.

### Similar students

After Hub sign-in, **Similar students** uses verified reviews to personalize **Recommended for you**. A favorite means 4 or 5 for interest. With topic matching enabled, selected interests also go to the server for comparison. If you have opted in to help others, PeerPick can bring back shared interests at sign-in when this tab has none. Only topics are restored. Academic grades, manual histories and private notes stay out of this comparison.

A reviewer receives extra weight for overlapping interests and even more for favorite courses in common. The strongest agreement combines both. The target course itself cannot be a shared favorite. Your own ratings do not reinforce your recommendations. Only courses with at least three distinct matching contributors get an adjustment. Weak matches are blended toward the public mean. Similar reviewers can account for up to 80% of the rating component. That component still uses all four dimensions and stays within ±16 points. The public average, sort by rating and comparisons stay independent of personalization.

Use **Peer reviews → Matching settings** to opt into helping others or turn it off. Opting in adds course-specific, keyed comparison tags to verified reviews, including earlier ones. Changing or removing a favorite updates those tags. Turning sharing off removes the tags while keeping your reviews. No names, lists of reviewers or individual ratings are returned to peers.

Signing out removes the automatic context. Explicitly saved courses, comparisons, notes, interests and background retained by the student remain in this tab. This app cannot register anyone for classes.

Run `node tests/matching.mjs` to verify ranking and sign-out with synthetic records.

## Data and limitations

The public starter catalog uses the [2024](https://kse.ua/kse-media/wp-content/uploads/2024/07/Prikladna-matematika.pdf) and [2025](https://kse.ua/kse-media/wp-content/uploads/2025/03/Prikladna-matematika-1.pdf) KSE Applied Mathematics study plans. Titles are adapted for browsing. Short descriptions and suggested preparation are editorial. PP identifiers are specific to this project. Verify availability, requirements and credits in [KSE Hub](https://hub.kse.today/electives).

The app keeps profile and course data in browser session storage. Use **My profile → Clear my data** before leaving a shared machine. The browser never receives Hub credentials. Authentication and academic imports require a separately configured server and student consent.

## Example course file

```json
[{"discipline_code":"EXAMPLE1","title":"Example course","level":"BA","ects":4,"tags":["data","math"]}]
```

## Publishing

Vercel hosts the production interface at `https://peerpick.study/` in project `peerpick`. Changes on GitHub do not automatically update Vercel. To package the public files, run this command from the repository root after testing the commit.

```sh
git archive --format=zip -o ../peerpick.zip HEAD -- index.html kse.html icon.svg style.css ':(top,glob)*.js'
```

Inspect the archive before uploading it as a new production deployment of the existing project. Keep student records, credentials and the API outside this archive. Test login from the custom domain. KSE Hub and the API expect the exact production origin.

GitHub Pages serves only `/docs` from `main` at the previous GitHub address. Its redirect pages open the HTTPS home page without forwarding query strings or fragments. Keep the custom domain on Vercel and leave the GitHub Pages custom domain empty.

## Feedback and downloads

After a new Hub sign-in, PeerPick offers unrated courses with confirmed enrollment and a matching, finished term in the student’s KSE calendar. The term must have ended before today in Kyiv. This checks participation, not a passing grade. Missing term dates, plans, cancelled enrollments, local imports and the catalog cannot grant review permission. Skip individual courses or dismiss the prompt. Open **Peer reviews** to resume, edit or remove a rating.

Each review has four scores from 1 to 5 for interest, difficulty, workload and usefulness. The summary is the mean of interest and usefulness. Only course summaries from at least three different verified students are shared. The server checks an expiring permission bound to a single sign-in and course, and uses a separate pseudonym per student and course to enforce one rating. Replacing a rating updates the same record. Earlier unverified submissions stay out of all averages. Private notes stay in the tab.

**Export my data** creates a JSON or CSV file on the device. Files may include private notes and academic records. Exports omit session credentials, course permissions, editing keys and files received from other students.

KSE Hub launches `https://peerpick.study/` and returns sign-ins to `https://peerpick.study/kse.html`. This page removes the query string, checks the sign-in state in the original tab and posts the one-time code to the PeerPick server at `peerpick-kse.ikucha.chatgpt.site`. That server checks the pending request and exchanges the code using PKCE S256. The Hub client secret, PKCE verifier and Hub tokens stay on the server. The app receives a single-use import ticket tied to the same tab. Never commit credentials or log callback URLs.

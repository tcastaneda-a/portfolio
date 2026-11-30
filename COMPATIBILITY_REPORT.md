# Cross-Platform Website Compatibility Audit

Audit target: [https://thomas-castaneda.com/](https://thomas-castaneda.com/)

Audit date: 2026-11-30

Scope: read-only audit of the deployed website. No website source files were modified, deleted, renamed, rewritten, or pushed.

## A. Executive summary

The deployed website is functional in the available Chromium browser at all seven requested viewport sizes. The page had no unwanted horizontal page overflow, the main video retained a 16:9 aspect ratio, the thumbnail strip scrolled horizontally on mobile, and clicking a thumbnail changed the selected item in the existing YouTube player.

The audit found several warnings and deployment mismatches:

- Firefox and WebKit could not be tested because the local environment has no Node/npm or Playwright installation/browser binaries. The integrated browser used for this audit is Chromium-based.
- The live deployment is behind the current workspace state. Production still uses YouTube playlist parameters, `mqdefault` thumbnails, and 13 playlist thumbnails, and does not contain the newer Theatre & Film links. The audio activation overlay is absent as expected because it was removed from the current website state.
- YouTube generated console/network warnings and aborted telemetry/player requests. These are third-party service restrictions or telemetry failures, not first-party JavaScript exceptions.
- The live page requests autoplay and muted playback correctly, but actual autoplay success and audio state cannot be fully verified from the parent page because the YouTube iframe is cross-origin and browser autoplay policy is environment-dependent.

Overall assessment: **PASS WITH WARNINGS for Chromium desktop and emulated mobile layouts; NOT TESTED for Firefox, WebKit, and physical devices.**

## B. Browser compatibility matrix

`PASS WITH WARNINGS` means the layout and available functional checks passed, with the YouTube/third-party and cross-browser limitations described above.

| Browser | 1920×1080 | 1440×900 | 1280×800 | 1024×768 | 768×1024 | 390×844 | 375×667 |
|---|---|---|---|---|---|---|---|
| Chromium (integrated browser) | PASS WITH WARNINGS | PASS WITH WARNINGS | PASS WITH WARNINGS | PASS WITH WARNINGS | PASS WITH WARNINGS | PASS WITH WARNINGS | PASS WITH WARNINGS |
| Firefox | NOT TESTED | NOT TESTED | NOT TESTED | NOT TESTED | NOT TESTED | NOT TESTED | NOT TESTED |
| WebKit | NOT TESTED | NOT TESTED | NOT TESTED | NOT TESTED | NOT TESTED | NOT TESTED | NOT TESTED |

Screenshots captured during the Chromium run:

- [Desktop 1920×1080](compatibility-screenshots/chromium-desktop-1920x1080.png)
- [Laptop 1440×900](compatibility-screenshots/chromium-laptop-1440x900.png)
- [Small laptop 1280×800](compatibility-screenshots/chromium-small-laptop-1280x800.png)
- [Tablet landscape 1024×768](compatibility-screenshots/chromium-tablet-landscape-1024x768.png)
- [Tablet portrait 768×1024](compatibility-screenshots/chromium-tablet-portrait-768x1024.png)
- [Mobile 390×844](compatibility-screenshots/chromium-mobile-390x844.png)
- [Small mobile 375×667](compatibility-screenshots/chromium-small-mobile-375x667.png)

## C. Functional test results

| Feature | Result | Notes |
|---|---|---|
| Main navigation and internal anchors | PASS WITH WARNINGS | The deployed home page has no conventional main navigation menu. The footer `#top` link is present. Legal-page navigation was checked separately. |
| External social and streaming links | PASS WITH WARNINGS | Instagram, Facebook, YouTube, Spotify, Apple Music, YouTube Music, and Bandcamp URLs were present with expected external-link attributes where applicable. Destinations were inspected from the live DOM; no forms or personal data were submitted. |
| Theatre & Film links | FAIL against current requested state | Production currently shows plain text for `Die Zauberflöte` and `Emily in Paris`, and does not show `Matchless Beauty XIV` as a linked entry. The newer workspace edits are not deployed. |
| Email/contact links | PASS | `mailto:t.castaneda@me.com` and `tel:+46700735016` were present. The live phone display text is `+46700735016` without visual spacing. |
| YouTube player loading | PASS WITH WARNINGS | The privacy-enhanced `youtube-nocookie.com` iframe loaded with the expected player dimensions. YouTube emitted third-party warnings and aborted telemetry/player requests. |
| Initial autoplay request | PASS WITH WARNINGS | The live iframe URL includes `autoplay=1`, `mute=1`, `playsinline=1`, and `controls=1`. Actual playback is subject to browser policy and could not be confirmed through the cross-origin iframe API from the parent page. |
| Initial muted state | PASS WITH WARNINGS | The iframe request and deployed script call `mute()` on ready. Native YouTube state cannot be directly read from the parent page. |
| Custom thumbnail navigation | PASS | The live page rendered 13 thumbnail buttons. Clicking the second thumbnail selected it and the player changed to the corresponding video inside the same iframe/player. |
| Audio activation overlay | NOT APPLICABLE | No `video-sound-overlay` element or `unMute()` handler exists in the deployed page. The overlay was removed from the current website state, so no overlay interaction is expected. |
| Volume/mute preservation between videos | NOT VERIFIED | The deployed script uses `playVideoAt(index)` on the same YouTube player and does not call `mute()` in the thumbnail click handler, which is compatible with preservation. Direct volume-state verification is blocked by the cross-origin iframe and unavailable player instrumentation. |
| Horizontal thumbnail scrolling on mobile | PASS | At 390×844 and 375×667, the strip had horizontal overflow inside its own viewport. Programmatic scroll moved from `scrollLeft=0` to approximately `486`, and the page itself remained exactly viewport width. |
| Newsletter form | PASS WITH WARNINGS | The form points to the external Mailchimp endpoint and includes a required email field plus honeypot field. No submission was made. Mailchimp processing and confirmation flow were not tested. |
| Footer links | PASS | Privacy, Impressum, Credits, and the return-to-top link were present. |
| Legal pages | PASS | Privacy, Impressum, and Credits loaded successfully in separate browser pages. |
| Images and media assets | PASS WITH WARNINGS | Loaded thumbnail images reported valid dimensions when available. Lazy-loaded thumbnails were not all complete during the first immediate DOM snapshot; no first-party 404 was observed. |

## D. Issues found

### 1. Current requested Theatre & Film links are not deployed

- Description: The production page still renders `Die Zauberflöte` and `Emily in Paris` as plain text and does not include the requested linked `Matchless Beauty XIV` entry.
- Browser/device: All tested Chromium viewports; this is a deployment-state issue.
- Severity: **Medium**
- Steps to reproduce: Open the live home page, scroll to Selected work → Theatre & Film, and inspect the three production titles.
- Recommended fix: Publish the already-prepared workspace changes after review. This audit did not modify or publish anything.

### 2. YouTube emits third-party warnings and aborted requests

- Description: Chromium logged `Unrecognized feature: 'web-share'` and a video content-type parsing warning. Requests to YouTube’s QoE endpoint and `/embed/establish_zw` were aborted. One observed YouTube telemetry payload included `html5.missingapi` / `nocodecs` in the embedded-player diagnostic.
- Browser/device: Chromium integrated browser, live site.
- Severity: **Low** unless visitors see an actual player error.
- Steps to reproduce: Load the live page with DevTools/console logging enabled and inspect console/network events.
- Recommended fix: Do not treat the telemetry aborts as first-party failures. Re-test on a normal served origin and current browsers before changing the embed; retain the privacy-enhanced host and native controls.

### 3. Live phone display has no readable grouping

- Description: The link target is valid, but the visible label is `+46700735016`, which is less readable than a grouped Swedish number.
- Browser/device: All tested Chromium viewports.
- Severity: **Low**
- Steps to reproduce: Scroll to Contact and inspect the phone link.
- Recommended fix: Use a grouped display format while retaining the same `tel:` destination, if this is still intended.

### 4. Cross-browser coverage is incomplete

- Description: Firefox and WebKit automation were unavailable in the environment.
- Browser/device: Firefox, WebKit, physical iOS Safari, physical Android Chrome, and Windows browsers.
- Severity: **Medium** for release confidence, not evidence of a site defect.
- Steps to reproduce: Attempt to resolve the Playwright package and browser binaries in the audit environment.
- Recommended fix: Run the same viewport matrix in a CI or local environment with Playwright Chromium, Firefox, and WebKit installed.

## E. Recommendations

1. Publish and re-audit the current workspace changes so the live Theatre & Film links match the intended implementation.
2. Add a browser-matrix CI job using Playwright Chromium, Firefox, and WebKit on a served HTTPS deployment.
3. Keep the current contained horizontal thumbnail scroller; it showed no page-level horizontal overflow at any tested viewport.
4. Re-test YouTube autoplay and audio behavior on a normal HTTPS session with user interaction available. Do not infer physical Safari behavior from this Chromium run.
5. Consider grouping the visible Swedish phone number for readability.

## F. Test limitations

- Automated browser tested: integrated Chromium browser only.
- Firefox: not tested; Playwright/npm and browser binaries were unavailable in the shell environment.
- WebKit: not tested; Playwright/npm and browser binaries were unavailable in the shell environment.
- Mobile results are emulated viewport tests, not physical iPhone or Android tests.
- No physical-device tests were performed. In particular, iOS Safari, Android Chrome, and Windows browsers were not tested on hardware.
- No newsletter subscription was submitted and no personal information was entered.
- Cross-origin YouTube internals cannot be inspected directly from the parent page. Autoplay, mute, volume, and player error behavior were assessed from iframe parameters, visible player state, deployed JavaScript, console output, and permitted thumbnail interaction.
- HTML validation was not run against an external validator service. DOM and accessibility basics were inspected manually through the browser accessibility snapshot and rendered DOM.

## Exact commands and automation used

Shell availability check:

```sh
command -v node || true
command -v npx || true
node -e "try { console.log('playwright:', require.resolve('playwright')) } catch (e) { console.log('playwright: unavailable') } try { console.log('playwright-core:', require.resolve('playwright-core')) } catch (e) { console.log('playwright-core: unavailable') }" 2>/dev/null || true
```

Result: no Node/npm/Playwright installation was available through the shell. Chromium checks were run through the integrated browser automation using `openBrowserPage` and `runPlaywrightCode`. Screenshots were captured with Playwright page screenshots at the seven viewport sizes listed above.

Read-only repository inspection used:

```sh
rg --files | sort
rg -n "Theatre & Film|Zauberflöte|Emily in Paris|Red Bull" index.html
```

No website files were modified, deleted, renamed, rewritten, or pushed during this audit. Only this report and the requested screenshot folder were created.

# Caption archive

Every caption and blurb that was on adrianorangel.org before the Dec 18, 2026 strip-down, copied exactly as it was (HTML included) so any line can be pasted back. Page `<meta>` descriptions, image alt text and the fun-facts lists were left on the site.

## Home (index.html)

**Intro**

```html
<h1>Adriano Rangel</h1>
    <p>CS at Columbia, class of 2029. A bakery in the Hamptons takes its orders through something I built, and I love that.</p>
```

**Miel tag**

```html
<span class="tag">Taking real orders</span>
```

**Miel tile**

```html
<a class="cover" href="miel.html">Miel</a></h2>
    <p>A sourdough bakery runs its ordering, card payments and delivery on this. It costs nothing a month to run!</p>
```

**Earth Now tile**

```html
<a class="cover" href="earth-now.html">Earth Now</a></h2><p>What Earth looks like from space this hour. Zoom in until you find your street!</p>
```

**Atlas tile**

```html
<a class="cover" href="atlas.html">Where should you live?</a></h2>
    <p>Tell it what matters to you and it ranks <span data-fact="countries">174</span> countries and <span data-fact="cities">744</span> cities. Try it!</p>
```

**Also: EHHS Extension**

```html
<b>EHHS Extension</b><small>My high school's links and a timer for the current period. It's on the Chrome Web Store.</small>
```

**Also: Columbia Space Initiative**

```html
<b>Columbia Space Initiative</b><small>Outreach co-director. We get to teach kids space science!</small>
```

**Also: Desk Board**

```html
<b>Desk Board</b><small>An old phone turned into a desk display.</small>
```

**Also: songdeck**

```html
<b>songdeck</b><small>Hear an intro, name the song. Harder than it sounds.</small>
```

**Also: Vocab ladders**

```html
<b>Vocab ladders</b><small>English and Spanish flashcards that get harder as you go.</small>
```

**Internship line**

```html
<p class="ask">I'm looking for a software engineering internship for summer 2027. Feel free to email me! <a href="mailto:adriano.r@columbia.edu">adriano.r@columbia.edu</a></p>
```

## Miel (miel.html)

**Tagline**

```html
<header class="top">
  <a class="back" href="./">← All projects</a>
  <h1 class="logo"><img src="img/miel/wordmark.svg?v=1" alt="Miel" width="480" height="288"><span>Sourdough</span></h1>
  <p>Ordering, payments and delivery for a sourdough bakery in the Hamptons.</p>
```

**Stats**

```html
<div class="stats"><div><b>$0</b><span>a month to run</span></div><div><b>Card payments</b><span>saved for next time</span></div><div><b>Automatic</b><span>nightly bake list and delivery route</span></div><div><b>English &amp; Spanish</b><span>every page and email</span></div></div>
```

**The hard part**

```html
<div class="hard"><span>The hard part</span><p>Stripe&#x27;s one-click checkout was texting sign-in codes to people who never asked for them. I turned it off and built saved cards myself, then made Playwright click through checkout in 50 cases before every change.</p></div>
```

**What I learned**

```html
<details class="notes" open><summary>What I learned</summary><ul>
  <li>Stripe's one-click checkout texted sign-in codes to people who never asked. I stopped passing it phone numbers and built saved cards myself.</li>
  <li>Google Sheets quietly rewrites phone numbers and dates, so every column is forced to plain text.</li>
  <li>The delivery day was typed in a dozen places. Now it all comes from one setting.</li>
  <li>Playwright clicks through checkout in 50 cases against stand-ins for Stripe and Sheets.</li>
</ul></details>
```

**Step 1 title**

```html
<h3>Finds the bread <small>from Instagram</small></h3>
```

**Step 2 title**

```html
<h3>Orders <small>no account needed</small></h3>
```

**Step 3 title**

```html
<h3>Gets a receipt</h3>
```

**Step 4 title**

```html
<h3>Sees it Monday night</h3>
```

**Step 5 title**

```html
<h3>Gets the bake list <small>the night before</small></h3>
```

**Step 6 title**

```html
<h3>Sends the reminders <small>one tap each</small></h3>
```

**Step 7 title**

```html
<h3>Bread at the door <small>Tuesday</small></h3>
```

## Earth Now (earth-now.html)

**Tagline**

```html
<header class="top dark">
  <a class="back" href="./">← All projects</a>
  <img class="badge" src="img/earth-now/icon.jpg?v=2026-12-07f" alt="">
  <h1>Earth Now</h1>
  <p>The Earth from space, right now, all the way down to the street.</p>
```

**Stats**

```html
<div class="stats"><div><b>Hourly</b><span>real clouds from weather satellites</span></div><div><b>Space to street</b><span>zoom all the way in</span></div><div><b>1.7 s</b><span>to load</span></div><div><b>Artemis II</b><span>the 9-day Moon flight, replayed</span></div></div>
```

**The hard part**

```html
<div class="hard"><span>The hard part</span><p>A satellite&#x27;s infrared picture isn&#x27;t a cloud map: cold ground looks just like cloud. So I built my own hourly cloud pipeline from NOAA data, and cut the first load from 6.9 s to 1.7 s.</p></div>
```

**What I learned**

```html
<details class="notes" open><summary>What I learned</summary><ul><li>Most fixes started by holding the app next to a real satellite picture and finding a difference.</li><li>An infrared picture is not a cloud map: cold ground looks like cloud, so I built my own pipeline.</li><li>Two data sources never agree by default; matching them by rank removed a ring of cloud at the poles.</li><li>Loading a small starter set first took the first view from 6.9 s to 1.7 s.</li><li>For Artemis II, I checked my replay against NASA&#x27;s own event times: closest approach to the Moon lands within a few km and a minute.</li><li>GitHub's hourly schedule proved unreliable, so a separate timer starts the cloud job.</li></ul></details>
```

**Step 1 title**

```html
<h3>Open it, turn it <small>the Earth right now</small></h3>
```

**Step 2 title**

```html
<h3>Zoom in on San Francisco <small>from orbit to the street; satellite tiles stream in as you get closer</small></h3>
```

**Step 3 title**

```html
<h3>This hour&#x27;s clouds <small>built every hour from NOAA</small></h3>
```

**Step 4 title**

```html
<h3>Fly Artemis II <small>the 2026 Moon flight from where the crew sat, along the path NASA tracked</small></h3>
```

## Where should you live? (atlas.html)

**Tagline**

```html
<header class="top">
  <a class="back" href="./">← All projects</a>
  
  <h1>Where should you live?</h1>
  <p>Every country and city, scored on what you care about.</p>
```

**Stats**

```html
<div class="stats"><div><b><span data-fact="countries">174</span></b><span>countries</span></div><div><b><span data-fact="cities">744</span></b><span>cities</span></div><div><b>26</b><span>factors, from cost to safety</span></div><div><b>8</b><span>languages the site is in</span></div></div>
```

**The hard part**

```html
<div class="hard"><span>The hard part</span><p>The first formula put New York on top, until its best numbers turned out to be estimates. Now every score is recomputed 120 times with each value moved by its likely error, so the page shows a range instead of false precision.</p></div>
```

**What I learned**

```html
<details class="notes" open><summary>What I learned</summary><ul><li>The first formula put New York on top. Once its strongest numbers turned out to be estimates and were replaced with published data, Utrecht led.</li><li>About a quarter of country values aren't published; a model fills them, drawn 20 times so the uncertainty shows.</li><li>Each score is recalculated 120 times with values moved by their likely error, so the page shows a range.</li><li>Playwright clicks through the quiz, map and languages on desktop and mobile before every release.</li></ul></details>
```

**Step 1 title**

```html
<h3>Take the quiz <small>about a dozen questions</small></h3>
```

**Step 2 title**

```html
<h3>Say what matters <small>it branches on your answers</small></h3>
```

**Step 3 title**

```html
<h3>See your ranking <small>every city scored for you</small></h3>
```

**Step 4 title**

```html
<h3>On a big screen</h3>
```

**Step 5 title**

```html
<h3>Open a place <small>what its score is made of</small></h3>
```

## EHHS Chrome Extension (ehhs.html)

**Tagline**

```html
<header class="top">
  <a class="back" href="./">← All projects</a>
  <img class="badge sq" src="img/ehhs/icon.png?v=2026-12-07e" alt="">
  <h1>EHHS Chrome Extension</h1>
  <p>School links and a period timer, on the Chrome Web Store.</p>
```

**Stats**

```html
<div class="stats"><div><b>15 min</b><span>to send a snow-day schedule to every student</span></div><div><b>Countdown</b><span>to the next bell, on the icon</span></div><div><b>117</b><span>school links</span></div><div><b>9</b><span>bell schedules, delays included</span></div></div>
```

**The hard part**

```html
<div class="hard"><span>The hard part</span><p>Chrome wakes an extension only when it wants to, so the bell countdown runs 30 seconds ahead. Future school years are worked out from rules that held in every past one, so the timer keeps working after I graduate.</p></div>
```

**What I learned**

```html
<details class="notes" open><summary>What I learned</summary><ul><li>Chrome wakes an extension on its own schedule, so the badge counts 30 seconds ahead and sleeps at night and over breaks.</li><li>Links, bells and the calendar live in plain data files, and a check script catches typos, so a teacher can update it without reading the code.</li><li>Future school years are estimated from rules that held in every past one, so the timer keeps working after I graduate.</li><li>I cut the package from 8.7 MB to 1.6 MB and dropped a permission it didn't need.</li><li>In college I rebuilt it around my Columbia schedule: a college week has no bells, so it shows Now and Next instead.</li></ul></details>
```

**Step 1 title**

```html
<h3>Open the popup <small>school links, one click away</small></h3>
```

**Step 2 title**

```html
<h3>Watch the bell <small>time left, always on the icon</small></h3>
```

**Step 3 title**

```html
<h3>Make it yours <small>drag, hide, add your own</small></h3>
```

**Step 4 title**

```html
<h3>Snow day? One line <small>every student&#x27;s timer switches</small></h3>
```

## Desk Board (desk-board.html)

**Tagline**

```html
<header class="top">
  <a class="back" href="./">← All projects</a>
  <img class="badge sq" src="img/desk/icon.png?v=1" alt="">
  <h1>Desk Board</h1>
  <p>A spare phone on my desk that shows the block I'm in, what's due, and a focus timer.</p>
```

**Stats**

```html
<div class="stats"><div><b>Any phone</b><span>a spare one becomes a desk display</span></div><div><b>Automatic</b><span>missed blocks move to the next free slot</span></div><div><b>70%</b><span>plans never fill the whole day</span></div><div><b>Widgets</b><span>iPhone Home Screen and Mac desktop</span></div></div>
```

**The hard part**

```html
<div class="hard"><span>The hard part</span><p>Knowing which study blocks count toward which deadline. A block counts only when it&#x27;s clearly the same assignment: same course plus a shared number, a specific word or the same kind of work. So a Lit Hum reading block never hides an essay with no time planned.</p></div>
```

**What I learned**

```html
<details class="notes" open><summary>What I learned</summary><ul><li>Reminders stop working when there are many, so the widget sends only two kinds: “head to the library” when you have to move, and “start” for the first block of the day.</li><li>Plans run long, so it plans to about 70%: blocks are sized at 1.5× a first guess, a day stays under 6 hours of study, and 90 minutes stay free.</li><li>The timer pauses itself 30 minutes after a block ends, so a forgotten timer doesn&#x27;t inflate what I worked.</li><li>A one-tap check-in each night is grouped by course and kind of work, so the board learns that, say, a lab takes 1.6× what I plan.</li><li>It keeps the last copy of the calendar, so a relaunch with no Wi-Fi still shows the day.</li></ul></details>
```

**Step 1 title**

```html
<h3>Your day, across the room <small>the block you&#x27;re in and its next step</small></h3>
```

**Step 2 title**

```html
<h3>Focus for a round <small>tap the timer: 25-minute rounds or count up</small></h3>
```

**Step 3 title**

```html
<h3>Plan on a computer <small>tasks, steps and the week, from Google Calendar</small></h3>
```

**Step 4 title**

```html
<h3>Glance without opening it <small>widgets on the iPhone and the Mac</small></h3>
```

## songdeck (songdeck.html)

**Tagline**

```html
<header class="top">
  <a class="back" href="./">← All projects</a>
  
  <h1>songdeck</h1>
  <p>Turns Spotify playlists into flashcards for naming songs from their intros.</p>
```

**Stats**

```html
<div class="stats"><div><b>Any playlist</b><span>from Spotify</span></div><div><b>10 s</b><span>clip of each song's intro</span></div><div><b>4</b><span>ways to quiz each song</span></div><div><b>Anki</b><span>ready-to-import deck</span></div></div>
```

**The hard part**

```html
<div class="hard"><span>The hard part</span><p>Matching a Spotify song to its audio by length alone grabbed a different song by the same band. Strict title and artist checks fixed it, tested on 23 real cases.</p></div>
```

**What I learned**

```html
<details class="notes" open><summary>What I learned</summary><ul><li>Matching by length alone linked a song to a different song by the same band; strict title and artist checks fixed it, tested on 23 real cases.</li><li>Every step is cached, so a rerun only does new songs and a dropped connection pauses instead of corrupting the build.</li><li>Setup went from Homebrew, ffmpeg and a virtual environment to uv with bundled ffmpeg, so a friend could install it in about 20 minutes.</li></ul></details>
```

**Step 1 title**

```html
<h3>Pick the favorites <small>ranked across 183 playlists</small></h3>
```

**Step 2 title**

```html
<h3>Hear an intro, then flip <small>name it out loud first</small></h3>
```

**Step 3 title**

```html
<h3>Hum it, say who <small>two more ways to know a song</small></h3>
```

**Step 4 title**

```html
<h3>Name them all <small>one artist at a time</small></h3>
```

## Dog walking (dog-walking.html)

**Tagline**

```html
<h1>Dog walking</h1>
  <p>My seasonal dog-walking business in East Hampton.</p>
```

**Stats**

```html
<div class="stats"><div><b>5</b><span>summers, 2022–2026</span></div></div>
```

## Columbia Space Initiative (csi.html)

**Body**

```html
<h1>Columbia Space Initiative</h1>
<p><a href="https://columbiaspace.org/missions/outreach-operations/" target="_blank" rel="noopener">Outreach</a> co-director, 2026–27. CSI Outreach runs space-science programs for kids, staffed by Columbia student volunteers.</p>

<h2>What I do</h2>
<ul>
  <li>Co-lead the outreach team and handle its admin.</li>
  <li>Set up the 2026–27 Protection of Minors registration with Columbia, which every volunteer needs before working with kids. I rebuilt the volunteer compliance tracker and worked out with our adviser how to keep a summer program from triggering costly background checks for everyone.</li>
</ul>
</body>
```

## Vocab ladders (vocab.html)

**Body**

```html
<h1>Vocab ladders</h1>
<p>Two Anki decks, built in Python, that start at the edge of what I already know and climb from there: <i>English Vocab Ladder (CS)</i> and <i>Spanish Vocab Ladder (MX)</i>.</p>

<h2>Why</h2>
<p>I grew up speaking Spanish at home, and my vocabulary has gaps in both languages. Generic word lists waste time on words I know, so each deck starts with a placement quiz.</p>

<h2>How they're made</h2>
<ul>
  <li><b>Placement quiz.</b> Up to three adaptive rounds sample each level, with a "Not sure" option so guessing doesn't inflate the result. The English deck placed me around the 5,000–7,000 most common word families.</li>
  <li><b>Leveled by real standards.</b> English levels follow frequency bands (Nation's bands, Coxhead's Academic Word List), computed with the <code>wordfreq</code> package instead of guessed. Spanish follows CEFR and the Instituto Cervantes, plus sections for Mexican, NYC Caribbean and Tampico slang.</li>
  <li><b>Card design from memory research.</b> One fact per card. Two directions per word: recognize it in a sentence, then type it from its meaning. A draining timer pushes real recall, and only one element per card is highlighted. I skipped "memory fonts" because the research behind them doesn't replicate.</li>
  <li><b>Build and check.</b> The decks are generated with <code>genanki</code>, with stable IDs so a rebuilt deck keeps my review progress. Before each release, cards are rendered at phone width in Playwright, day and night, and checked so every answer makes sense on its own.</li>
</ul>

<p>The whole process is written down as a reusable spec, so a new subject gets the same quiz, leveling and checks.</p>
</body>
```

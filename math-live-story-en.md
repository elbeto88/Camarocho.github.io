# Inspiration

Mundo Camarocho was born from the meeting of two inspirations: a pedagogical problem and a character.

The problem: elementary school math homework is usually pencil, paper, and a lot of frustration; those same kids master any game on their parents' phone in minutes. The spark was that contradiction: what if daily practice felt like a game they already know how to play?

The character: **Camarocho**, a humanized shrimp whose name blends *camarón* (shrimp) + *jarocho*, the nickname for people born and raised in Veracruz, Mexico — one of the country's main seaports. Camarocho is not a brand ornament: he is the pet who rewards every correct answer with points and XP, and evolves to new levels as the child learns. The port, the sea, and Veracruz's seafood culture live in popular culture through el camarón; I wanted that same identity to accompany the daily practice of mathematics.

Camarocho existed before Mundo Camarocho: he stars in two other video games I am currently developing. At first there would only be him and **Camaronina**, his female counterpart; today the universe has grown to **8 characters**, all inspired by the culture and folklore of Veracruz and Mexico. Mundo Camarocho is the educational gateway to that universe: the same jarocho shrimp who stars in the other two games now guides kids through sums, percentages, Mexican pesos, and measurements.

I was also inspired by a concrete gap in existing educational apps: almost none of them are in Spanish, free, and designed for the Mexican context — coins and bills in pesos, the decimal comma, and the topics actually taught in elementary school. A kid buys at the corner store every day but almost never practices counting change; they measure their pencil, yet "cm", "kg", and "ml" remain abstractions. I wanted to make that math concrete.

And a change of identity sealed that decision: the project first launched as Math Live, but I renamed it **Mundo Camarocho**. The name no longer announces the subject: it invites kids to visit the character's world. Children judge an app by its cover, and "Mundo Camarocho" promises a game, not homework.

## What it does

Mundo Camarocho is a progressive web app (PWA) where **Camarocho, the jarocho shrimp**, guides kids aged 5 to 12 through more than a dozen activities: counting, adding, multiples, fractions, 2D and 3D geometry, and the three newest modules — **Percentages**, **Money**, and **Measurements**:

- **Percentages**: a 100-square grid that fills cell by cell, "Paint the %", the percentage of a quantity with an animated bar (e.g. $25\%$ of $80$: $\frac{25 \times 80}{100} = 20$), and store discounts with $\text{final price} = P - \frac{d \times P}{100}$.
- **Money (Mexican pesos)**: a gallery of the 10 real denominations — $1 to $10 coins and $20 to $1000 bills — building exact amounts, a cash register whose drawer pops open to give change $\text{change} = B - P$, and comparing offers between stores.
- **Measurements**: an animated ruler, balance scale, and measuring jug to convert units using real equivalences: $1\,\text{m} = 100\,\text{cm}$, $1\,\text{km} = 1000\,\text{m}$, $1\,\text{kg} = 1000\,\text{g}$, and $1\,\text{L} = 1000\,\text{ml}$, plus a mixed challenge.

Every correct answer feeds Camarocho: $+10$ points, $+10$ XP, and he evolves to new levels while the child takes care of him (feed, play, sleep). When stuck, kids ask the **Profe IA** ("AI Teacher"), a chat scoped to their age and strictly to the app's topics. All progress syncs per activity to a `user_stats` table in Supabase, and once installed the app works **without internet**.

## How I built it

Pure HTML, CSS, and JavaScript — no frameworks, no build step — published on GitHub Pages (Camarocho.github.io): any family with a single phone can use it for free.

- **Architecture**: a single-page app made of one `index.html` + `script.js`. Each new module is added as an IIFE that reuses the shared engine for rewards, sounds, toasts, and analytics; the project thus grew from 7 to 13 tabs without any refactor.
- **Offline PWA**: `manifest.json` + a service worker with a versioned cache (`math-live-v2`) that stores the core files, tolerates missing optional assets, and refreshes copies in the background so installed devices receive new activities.
- **Database**: every activity writes its own key into `games_played` (e.g. `dinero-cambio`, `medidas-longitud`) and syncs to `user_stats` in Supabase along with playtime and correct/wrong answers; the child's anonymous ID lives in `localStorage`.
- **AI**: the "Profe IA" chat, driven by a system prompt limited to 5–12-year-olds and to the app's own topics.
- **Quality**: headless browser scripts that actually play the exercises — picking the right answer, paying with coins and bills — plus AI visual review of the screenshots.

## Challenges I ran into

- **Grammar in generated exercises**: the generator produced *"La plátano"*. I fixed it by storing the correct article alongside every noun and composing the sentence with it.
- **The balance scale SVG**: weight labels overlapped the beam. I redesigned the weights as a stack with no individual labels and showed the total below the beam.
- **The decimal comma**: in Mexico kids write "0,4" while my validator only accepted "0.4". The parser now accepts both comma and dot.
- **Automated tests**: the test script couldn't "click" a bill because its text contained an emoji; I switched the tests to match by `data-value` instead of text.
- **The service worker**: the original cache list required a `styles.css` that doesn't exist in the project, so installation silently failed. I split core from optional files and versioned the cache, so already-installed apps receive updates.
- **Identical screenshots**: every screenshot came out the same because the viewport stayed at the hero on top; you must scroll to the activities section before capturing.

## Accomplishments that I'm proud of

- An educational app that is **free, in Spanish, and works without internet**, built for the Mexican context.
- A mascot with a real identity and backstory: Camarocho, the jarocho shrimp who also stars in two other video games — Veracruz folklore as the thread that carries the learning.
- Real Mexican money: 10 denominations, exact change, and a register drawer that pops open to celebrate it.
- Animated instruments — ruler, balance scale, measuring jug — that make units of measurement tangible.
- More than a dozen activities tied together by the same reward loop of $+10$ points / $+10$ XP that keeps Camarocho alive.
- Every activity logs its own progress key in the database.
- Automated verification: a script plays every game and confirms Camarocho earns points and XP.

## What I learned

- **Designing for kids is designing tolerance**: accepting "0,4", giving immediate feedback, and writing short instructions in their own language matters more than any extra feature.
- **Versioning a PWA's cache is not optional**: without bumping v1 to v2, devices with the app installed never see the improvements.
- **Scoping AI prompts** by age and topic prevents off-topic answers.
- **Testing by playing reveals bugs that reading code does not**: gameplay tests and AI visual review caught overlapping labels and silent installation failures that DOM assertions never saw.

## What's next for Camarocho.github.io

- Bringing the whole universe into Mundo Camarocho: **Camaronina** and the other folklore characters as new companions or topic guides (one per tab), connected with the other two games in the Camarocho universe.
- An in-app **progress dashboard** that reads `games_played` and shows each activity's mastery to the child and their parents.
- Adding the $500 and $1000 bills to change practice, times tables, and a clock module for telling time.
- Adaptive difficulty per grade level and voice narration for kids who can't read yet.
- A teacher panel on Supabase and an English version.

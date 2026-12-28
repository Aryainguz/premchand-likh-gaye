# प्रेमचंद पहले ही लिख गए

**Tell Munshi ji about your day. He finds the page Premchand wrote about it, opens the book from your
Mac's Dock, and reads it with you. Stop him whenever you have a doubt. Tomorrow he remembers where you
left off.**

**Meet him: [premchand-likh-gaye.vercel.app](https://premchand-likh-gaye.vercel.app)**, or
[set him up on your Mac](#set-him-up-step-by-step)

![Munshi ji stands on an open book. Somebody told him about an interview tomorrow; he has opened the page about a man who is afraid of his boss, and will ask tomorrow how it went](https://premchand-likh-gaye.vercel.app/readme/book.jpg)

Premchand (1880 to 1936) is the writer most Indians meet at school and then never open again. He wrote
about debt, bad bosses, proud families and cold nights. Munshi ji, a paper puppet, starts from your
day and not from a list of titles, so that the first page you read is already about you.

- **Read with him** (Mac). 77 complete stories, 313,000 words. He reads aloud and every sentence lights
  up as he says it. Interrupt him, by voice or in writing, and he explains the page in the language you
  asked in, then goes on from the same line.
- **Talk** (Mac and web). He listens, picks the story that fits, and brings someone from it along.
- **Remember.** Said that you have an interview tomorrow? He asks how it went, and offers to read on
  from the line where you stopped. He also asks about a story he left unfinished: get it right and he
  asks again after three days, then seven. Forget, and he gives you a hint.
- **Make reels.** Your own day with you as a puppet, any answer of his, or any of the fourteen
  story films. Each is a 1080×1920 MP4, made in your browser.
- **Read on the web.** Fourteen of the stories in full, with old words explained on a tap.

![Four frames: a visitor's day, the farmer Halku who had the same night, an answer of Munshi ji's, and the film of Mantra](https://premchand-likh-gaye.vercel.app/readme/reels.jpg)

### Try it in a minute

1. On [the site](https://premchand-likh-gaye.vercel.app), press **Tell me a story**, or say how your day went.
2. Press **Skip to tomorrow**. He is back, and asks about the part he had left open.
3. Answer aloud or in writing, in your own language. Or press **I forgot, show me** to watch the film.
4. Scroll to the washing line: a story you remember has a stamp on it.

Built for the Sarvam Year-End Hackathon (track: Read More Books) with [Sarvam](https://www.sarvam.ai)'s
models, Next.js, Swift, and no video model at all.

## Munshi ji on your Mac

He walks along the Dock, climbs on to the window in front, and now and then says a line from one of the
stories, word for word. Click him and he listens. When a page fits what you told him, the book rises
from the Dock and he stands on it and reads.

![Munshi ji on the desktop: a line from a story, the box for a Sarvam key, and an answer about a salary](https://premchand-likh-gaye.vercel.app/readme/mac.jpg)

### Set him up, step by step

You need a Mac with macOS 14 or newer. To see your version, open the Apple menu and choose About This Mac.

**1. Install him.** Press `⌘ Space`, type `Terminal` and press Return. Paste this line and press Return:

```sh
curl -fsSL https://premchand-likh-gaye.vercel.app/munshi.sh | sh
```

It asks for no password. When it says "He is here", look at your Dock: he is walking on it. His face is
also in the menu bar, at the top right of the screen. He already shares lines from the stories, and
needs nothing more for that.

**2. Get a Sarvam key, so that he can talk.** Sign in to the [Sarvam dashboard](https://dashboard.sarvam.ai),
create an API key and copy it. New accounts get free credits, and one exchange costs about ₹0.40 at the
list prices of December 2026.

**3. Give him the key.** Click Munshi ji, paste the key with `⌘ V` and press **Start talking**. It is
checked once, stays in your Mac's Keychain and goes only to Sarvam.

**4. Allow the microphone** when your Mac asks. If you would rather not, you can type to him.

**5. Talk.** Click him and say "My interview is tomorrow and I am so scared". He opens a page and reads.
Press Space, or click the microphone, and ask "Why is he so scared?". Then close the book, click his
face in the menu bar and choose **Skip to tomorrow**: he asks how it went.

| While he reads | |
| --- | --- |
| Space | Stop him and ask aloud. He goes on by himself after the answer |
| Click a sentence | He reads on from there |
| Microphone, or type | Ask about a word, a person, anything on the page |
| **Explain this page** | He tells you what is going on, in the language chosen beside it |
| Escape | Close the book. He keeps your place |

All 77 stories are under **Bookshelf** in his menu. **What he remembers** shows every note he has made,
and **Forget everything** deletes them.

What it costs on your own key, at the list prices of December 2026: a page read aloud is about ₹3, a
whole story about ₹30. A sentence he has read once is kept on your Mac and is free from then on.

### If something does not work

| What you see | What to do |
| --- | --- |
| "Munshi ji needs macOS 14 or newer" | Update macOS, or talk to him on [the website](https://premchand-likh-gaye.vercel.app), which needs no installation and no key |
| He is not on the Dock | Look for his face in the menu bar. If it is not there, open **Munshi Ji** from Applications |
| He does not accept the key | Copy it again from the dashboard, the whole of it. To start over, choose **Remove Sarvam key…** in his menu |
| "The microphone is off for me" | System Settings, Privacy & Security, Microphone: turn on **Munshi Ji** |
| He walks about too much, or talks too often | In his menu, switch off **Walk around**, or set **Share lines** to Never |
| You want to update him | Run the line from step 1 again |
| You want to send him home | Choose **Quit** in his menu, then drag **Munshi Ji** from Applications to the Bin |

### Without Terminal

1. Download [Munshi-Ji.zip](https://premchand-likh-gaye.vercel.app/download/Munshi-Ji.zip), open it, and drag **Munshi Ji** to Applications.
2. Open him. Your Mac says that it cannot check the app: press **Done**.
3. Go to System Settings, Privacy & Security, scroll down and press **Open Anyway**. This is only needed once.

Your Mac asks because the app is not notarised, which takes a paid Apple account. What the Terminal line
does is in [mac/install.sh](mac/install.sh). To build him yourself, with Xcode 16:

```sh
./mac/build.sh && open "mac/dist/Munshi Ji.app"
```

## How it fits together

```mermaid
flowchart LR
    subgraph mac["Your Mac"]
        app["<b>Munshi ji</b><br/>Swift, on the Dock"]
        shelf[("77 books, his notes,<br/>your bookmarks")]
        app --- shelf
    end
    subgraph web["Your browser"]
        site["<b>The website</b><br/>puppets, stories, reels, MP4"]
    end
    subgraph vercel["Next.js on Vercel"]
        page["/api/page<br/>which page fits?"]
        talk["/api/listen, /api/talk<br/>Munshi ji on the web"]
        reel["/api/reel<br/>your day as a reel"]
    end
    subgraph sarvam["Sarvam"]
        direction TB
        saaras["<b>Saaras v4</b> hears"]
        prism["<b>Prism</b> decides"]
        llm["<b>105B</b> picks the tool, writes"]
        bulbul["<b>Bulbul v4</b> speaks"]
        gemma["<b>EmbeddingGemma</b> compares"]
    end
    library[("4,019 passages<br/>ClickHouse, or the copy<br/>that ships with the site")]

    app == "your voice, your own key" ==> sarvam
    app -- "one line, never the talk" --> page
    site --> talk & reel
    page --> library
    page --> gemma & prism
    talk --> saaras & prism & llm & bulbul
    reel --> prism & llm & bulbul
```

The Mac app talks to Sarvam directly, so what you say never passes through our server. The website uses
our key, and has [limits](src/lib/limits.ts) for that reason.

## How he finds your page

```mermaid
sequenceDiagram
    participant M as Munshi ji on your Mac
    participant S as Sarvam
    participant N as /api/page
    participant C as ClickHouse
    M->>S: Saaras v4: your voice, to words
    M->>S: Prism: is anything wrong? does something lie ahead?
    M->>S: 105B with tools: open a page, remember, or just talk?
    S-->>M: open_page("कल इंटरव्यू है, डर लग रहा है", up to 3 stories)<br/>remember("How did the interview go?", tomorrow)
    M->>N: only that line and the story names
    N->>S: EmbeddingGemma: the line, to numbers
    N->>C: 4,019 passages: nearest by text, by note, and in the named stories
    N->>S: Prism: which of these 40 is truly about this?
    N-->>M: one passage
    M->>S: 105B: two sentences on why this page
    M->>S: Bulbul v4: the page, one breath at a time, the next while this one plays
```

Asking and reading are separate steps, each with the model that is best at it:

- **105B chooses what to do.** It gets tools, not a script. "My interview is tomorrow" makes it open a
  page and make a note. "Hello" makes it just talk. That takes 0.2 to 0.5 seconds.
- **Every passage was read in advance.** People tell their day in other words than a book does. So 105B
  wrote one plain line on each of the 4,019 passages ("someone waits to be scolded by his boss"), and
  the search compares your day with the text and with that line.
- **ClickHouse ranks, Prism judges.** One SQL query makes three rankings and merges them. Prism then
  reads the best forty and picks the one that fits. If none does, no book opens. The search takes 0.2 to
  0.5 seconds.
- **It also works without ClickHouse.** The same passages ship with the site, and in a comparison the copy
  gave the same forty results. A database that is down never stops a story.

### When you stop him

Prism first says what kind of question it is, in about a tenth of a second. Each kind is answered in
its own way:

| You ask | What he does |
| --- | --- |
| "Why is he so scared?" | 105B writes three explanations at once, with a who's-who of the story beside it, because it sometimes mixed up who did what. Prism, which has the same pages, picks the truest |
| "What does चपरासी mean?" | He turns into a dictionary: the page, a hand-made list of old words, and no story to guess from. You may say the word in any script |
| "Who is Godavari?" | One sentence: whose wife, whose friend, what work they do |
| "What is going on here?" | Who is on this page, what happens to them, how they feel |
| "Will she be angry?" | He does not tell. The model only gets the pages up to this line, so he could not even if he wanted to |

- **Then back to the line.** After the answer he goes on from the sentence where you stopped him.
- **Eleven languages, one voice.** English, Hindi, Bengali, Tamil, Telugu, Marathi, Gujarati, Kannada,
  Malayalam, Punjabi and Odia. The book itself stays in Premchand's Hindi: he explains it and never
  replaces it.
- **Only when you ask.** The microphone is off until you press Space or click it.

### Where the pages come from

The stories are the printed editions on [Hindi Wikisource](https://hi.wikisource.org), with their page
numbers. Scans have reading mistakes, so two models of Sarvam's Token Factory proofread them, and a word
was changed only where both agreed. Each change is in [library/corrections.json](library/corrections.json),
and one badly scanned story was corrected by hand. No sentence was written by a model.

## What happens when you talk to him on the web

```mermaid
sequenceDiagram
    participant V as Visitor's browser
    participant N as Next.js on Vercel
    participant S as Sarvam
    V->>N: voice note
    N->>S: Saaras v4: speech to text
    N-->>V: the words, to check on the postcard
    V->>N: the words
    N->>S: Prism: four questions in one call
    Note over S: talk, story, line, courage, grief or danger?<br/>which of 14 stories? which of 37 lines?<br/>did something happen to them today?
    N->>S: 105B: an answer, with only that story and that line
    Note over N: Is it readable aloud? Is every quotation real?<br/>If not, write it again
    N-->>V: his words
    N->>S: Bulbul v4: his voice
    N-->>V: his voice
```

- **He cannot make up a quotation.** A line of Premchand's has to come from a list of 37, each checked
  by a test against the full text of its story. If 105B writes "Munshi ji wrote…" in front of
  anything else, the answer is thrown away and written again.
- **He cannot spoil an ending.** When he tells a story, the writer is only given its first half.
- **He says why.** Every story carries one hand-written reason to think of it. If he starts one without
  naming it and linking it to your day, he is asked again.
- **He gives heart before he gives a story.** Every story has one hand-written sentence for a heavy
  day ("one interview cannot decide how capable you are"). Somebody who asks for courage hears what a
  person in the story actually did, and only those of Premchand's lines that lift.
- **He comes back.** "Read more" is half of it, and remembering is the other half. Each story has one
  hand-written question about its ending, asked after one, three and seven days. Prism compares the
  answer with the story: right, partly, wrong, forgotten, or not an answer at all. Only somebody who
  knows hears the ending. Anybody else gets a hint, and the writer is not even told the answer.
- **A bad day is never a wrong answer.** If you reply to his question with trouble at work or a death in
  the family, he lets the story go. Danger comes before everything, however right an answer sounds.
- **He says what he is.** A paper puppet, whose answers are written by an AI. He never claims to be
  Premchand.
- **He follows any of eleven languages.** A message in Kannada or Bengali is first put into Hindi by
  105B, in about a tenth of a second, so that Prism finds the right story and he can answer aloud.
- **He knows when to be quiet.** Someone in mourning gets two gentle sentences, no story and no moral.
  Someone in danger gets a helpline (Tele-MANAS, 14416) and nothing else.

The Mac app is the same Munshi ji: `pnpm mascot` copies his character, his stories and his lines out
of the website's code, and a test fails if the copies differ.

## What happens when you ask for a reel

```mermaid
sequenceDiagram
    participant V as Visitor's browser
    participant N as Next.js on Vercel
    participant S as Sarvam
    V->>N: the day
    N->>S: Prism: seven questions in one call
    Note over S: ordinary, grief, danger or unclear?<br/>which of 58 turning points?<br/>place, hero, other person, prop, mood
    N->>S: 105B: eight drafts of the joke, side by side
    N->>S: Prism: which draft is truest and funniest?
    N-->>V: the script (the stage is set at once)
    N->>S: Bulbul v4: four lines, side by side
    N-->>V: voices, as they are ready
    Note over V: puppets, captions and music are drawn<br/>and played here, and so is the MP4
```

In a measured run this took about 1.5 seconds from voice note to voices. The home page shows that
run, with real timings, under "Backstage".

| Model | Its job here |
| --- | --- |
| **Saaras v4** | Listens in any language it knows, and writes down what was said |
| **Prism** | Decides: what the visitor needs, the story, the page, the truest explanation, the staging, and which joke |
| **Sarvam 105B** | Picks the tool, writes Munshi ji's answers and explanations, and two short lines about the visitor's day |
| **Bulbul v4 Flash** | Speaks: Munshi ji, the visitor's puppet and the storyteller |
| **EmbeddingGemma** | Turns a day, and every passage of the library, into numbers that can be compared |
| **Token Factory** | Two open models that proofread the scanned books |

105B also proofread the fourteen stories on the site: it pointed at likely typing slips, and every
change was reviewed before it was made.

### Letters in eleven Indian languages

Hindi, Bengali, Tamil, Telugu, Marathi, Gujarati, Kannada, Malayalam, Punjabi, Odia and Urdu, as well
as English and Hinglish. The reel that comes back is in Hindi, because the stories are. Each language
is tested from letter to voices in `tests/live/languages.test.ts`.

The site itself opens in English, with one tap for Hindi. The signboard, the story names on the book
covers, the reels and the stories stay in Hindi in both.

### Decisions worth knowing

- **AI never writes Premchand.** The stories, the films and every line that links a day to a story
  were prepared in advance. A model only writes about the visitor's own day, and what the puppet of
  Munshi ji says in its own name.
- **A classifier as director.** Prism answers with probabilities over fixed options, so there is no
  JSON to repair, a scene can never ask for a puppet that does not exist, and a letter that tries to
  give orders is simply "unclear".
- **Knowing when not to be funny.** Grief gets a gentle story, a slower voice and no jokes. A letter
  that sounds dangerous gets no reel, only a helpline (Tele-MANAS, 14416).
- **Video without a video server.** The reel is drawn on a canvas at twelve poses a second, like
  stop motion. The browser encodes it to a 1080×1920 MP4 itself, so the server only ever sends
  text and a few seconds of speech, which is why plain serverless functions are enough.
- **Your day stays yours.** The only database holds Premchand's passages, and nothing about readers.
  On the web, letters and recordings pass through to Sarvam and are not stored by this app. The Mac app
  talks to Sarvam itself, and sends our server one short line to look up a page, which is not stored
  either. His notes, your bookmarks and the stories you have heard are kept on your own Mac or in your
  own browser.

## The stories

![The page of Idgah: title, Hamid, and the film hanging from pegs](https://premchand-likh-gaye.vercel.app/readme/story.jpg)

Fourteen stories, complete, each with a short film: पूस की रात, ईदगाह, बूढ़ी काकी, बड़े भाई साहब,
नमक का दारोग़ा, दो बैलों की कथा, नशा, पंच परमेश्वर, शतरंज के खिलाड़ी, सवा सेर गेहूँ, परीक्षा, बड़े घर की बेटी,
गुल्ली-डंडा and मंत्र. The story's puppet walks along the bottom of the page as you read.

## Run it

Node 24 or newer, pnpm, and a key from the [Sarvam dashboard](https://dashboard.sarvam.ai).

```sh
pnpm install
cp .env.example .env.local   # add your Sarvam key
pnpm dev
```

| | |
| --- | --- |
| `pnpm check` `pnpm types` `pnpm test` | Lint, TypeScript, unit tests (no network) |
| `pnpm test:live` | Real days against the real models. Costs a few paise |
| `pnpm kit` | Cuts all the paper again: puppets, places, props |
| `pnpm films [story…]` | Shoots the story films. Needs ffmpeg |
| `pnpm cards` | Draws the share pictures and the icons |
| `pnpm backstage` | Records a new real run for the home page |
| `pnpm lines` | Records Munshi ji reading the 37 lines and his 14 questions, so that hearing one costs nothing |
| `python3 library/build.py <dump>` | Makes the 77 stories from a dump of Hindi Wikisource |
| `pnpm library` | Notes and numbers for every passage, and ClickHouse if it is set up |
| `pnpm people` | The who's-who of each story |
| `pnpm mascot` | Draws Munshi ji's poses for the Mac app, and copies his character into it |
| `swift test` in `mac` | Tests the Mac app. With a key in `SARVAM_API_KEY`, also against the real models |

To deploy, import the repository in Vercel and set `SARVAM_API_KEY` as a sensitive variable. For
ClickHouse, also set `CLICKHOUSE_URL`, `CLICKHOUSE_USER` and `CLICKHOUSE_PASSWORD`, and run
`pnpm library` once to fill it. Without them the site searches its own copy.

Answers and reels cost credits, so there are limits, in `src/lib/limits.ts`. Each address gets 20
messages, 8 reels and 25 page searches in ten minutes, and 120, 30 and 120 a day; the whole site gets
600, 200 and 1,500 a day. An
office shares one address, so this leaves room for several people trying it together. Reels of an
answer, a line or a story film are drawn in the browser and cost nothing. Add the two Upstash variables
from `.env.example` to share the counts between server instances; without them each instance counts on
its own.

## Where things are

```
src/app            the pages and four API routes: /api/page, /api/listen, /api/talk and /api/reel
src/components     the page, the theatre and the story reader
src/lib/munshi     who Munshi ji is, how he answers, and when he asks again
src/lib/library    the page that fits a day: ClickHouse, its copy, and Prism as judge
src/lib/director   a day in, a script and four voices out
src/lib/sarvam     the only code that talks to Sarvam
src/lib/stories    the shelf: fourteen stories, 58 turning points, 37 lines, a glossary
src/lib/reel       the puppet theatre: poses, faces, captions, music, timelines
src/lib/browser    microphone, voice, player, MP4 export
content/stories    the full text of the fourteen stories on the site
library            how the 77 books were made, and the passages that are searched
art                the paper: every cut-out is SVG drawn in code, then textured
films              the story films, written as shot lists
mac                Munshi ji for the desktop, in Swift
```

`src/lib/reel` knows nothing about the browser or the server. The live reel, the exported MP4, the
story films and the share cards are all drawn by the same code.

## Credits

- Stories by Munshi Premchand (1880 to 1936), in the public domain in India. The 77 books in the Mac app
  are transcribed by the volunteers of [Hindi Wikisource](https://hi.wikisource.org), whose work is
  shared under CC BY-SA 4.0. On the site, the page of each story
  names its source: Hindi Wikisource, or
  [Hindikosh's Mansarovar](https://archive.org/details/MansarovarPart1-Hindi-MunshiPremchand) on the
  Internet Archive.
- The films of पूस की रात, ईदगाह and बूढ़ी काकी were first made as reels with an earlier version of
  these puppets. The other eleven are built by `pnpm films`.
- Fonts: Rozha One, Anek Devanagari, Tiro Devanagari Hindi and Kalam, all under the SIL Open Font
  License.
- MP4 export by [Mediabunny](https://mediabunny.dev).

Code under the MIT licence. Found a slip in a story?
[Open an issue](https://github.com/Aryainguz/premchand-likh-gaye/issues).

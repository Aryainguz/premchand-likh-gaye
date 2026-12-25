# प्रेमचंद पहले ही लिख गए

**Whatever happened to you today, Premchand already wrote it.**

**Try it: [premchand-likh-gaye.vercel.app](https://premchand-likh-gaye.vercel.app)**

Tell a postcard about your day, by voice or by hand. A small cardboard theatre finds the
Premchand story where the same thing happened about a hundred years ago, and plays it back as a
reel: your puppet opens it, the story follows, your puppet interrupts it halfway, and at the end
the person from the story walks into your scene to have the last word. Save the MP4, or stay and
read the whole story.

![The home page: a postcard to Munshi Premchand, with a microphone for a stamp](docs/home.jpg)

![Five moments of one reel, made from "a traffic policeman asked me for a bribe"](docs/reel.jpg)

Built for the Sarvam Year-End Hackathon with four [Sarvam](https://www.sarvam.ai) models, Next.js
and no video model at all.

## What happens to a letter

```mermaid
sequenceDiagram
    participant V as Visitor's browser
    participant N as Next.js on Vercel
    participant S as Sarvam
    V->>N: voice note
    N->>S: Saaras v4: speech to text
    N-->>V: the words, to check on the postcard
    V->>N: the day
    N->>S: Prism: seven questions in one call
    Note over S: ordinary, grief, danger or unclear?<br/>which of 34 turning points?<br/>place, hero, other person, prop, mood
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
| **Prism** | Decides: the story, the staging, whether to joke at all, and which joke |
| **Sarvam 105B** | Writes two short lines about the visitor's day. Nothing else |
| **Bulbul v4 Flash** | Speaks: one voice for the visitor's puppet, one for the storyteller |

105B also proofread the story texts: it pointed at likely typing slips, and every change was
reviewed before it was made.

### Letters in eleven Indian languages

Hindi, Bengali, Tamil, Telugu, Marathi, Gujarati, Kannada, Malayalam, Punjabi, Odia and Urdu, as well
as English and Hinglish. The reel that comes back is in Hindi, because the stories are. Each language
is tested from letter to voices in `tests/live/languages.test.ts`.

The site itself opens in English, with one tap for Hindi. The signboard, the story names on the book
covers, the reels and the stories stay in Hindi in both.

### Decisions worth knowing

- **AI never writes Premchand.** The stories, the films and every line that links a day to a story
  were prepared in advance. A model only writes about the visitor's own day.
- **A classifier as director.** Prism answers with probabilities over fixed options, so there is no
  JSON to repair, a scene can never ask for a puppet that does not exist, and a letter that tries to
  give orders is simply "unclear".
- **Knowing when not to be funny.** Grief gets a gentle story, a slower voice and no jokes. A letter
  that sounds dangerous gets no reel, only a helpline (Tele-MANAS, 14416).
- **Video without a video server.** The reel is drawn on a canvas at twelve poses a second, like
  stop motion. The browser encodes it to a 1080×1920 MP4 itself, so the server only ever sends
  text and a few seconds of speech, which is why plain serverless functions are enough.
- **Nothing is kept.** There is no database. Letters and recordings pass through to Sarvam and are
  not stored by this app.

## The stories

![The page of Idgah: title, Hamid, and the film hanging from pegs](docs/story.jpg)

Eight stories, complete, each with a short film: पूस की रात, ईदगाह, बूढ़ी काकी, बड़े भाई साहब,
नमक का दारोग़ा, दो बैलों की कथा, नशा and पंच परमेश्वर. Old words are explained on a tap, and the
story's puppet walks along the bottom of the page as you read.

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

To deploy, import the repository in Vercel and set `SARVAM_API_KEY` as a sensitive variable.

Letters cost credits, so there are limits. `src/lib/limits.ts` allows each address 10 reels in ten
minutes and 40 a day, and the whole site 300 a day. Add the two Upstash variables from `.env.example` to
share these counts between server instances; without them each instance counts on its own.

## Where things are

```
src/app            the pages and two API routes: /api/listen and /api/reel
src/components     the page, the theatre and the story reader
src/lib/director   a day in, a script and four voices out
src/lib/sarvam     the only code that talks to Sarvam
src/lib/stories    the shelf: eight stories, 34 turning points, a glossary
src/lib/reel       the puppet theatre: poses, faces, captions, music, timeline
src/lib/browser    microphone, player, MP4 export
content/stories    the full text of each story
art                the paper: every cut-out is SVG drawn in code, then textured
films              the story films, written as shot lists
```

`src/lib/reel` knows nothing about the browser or the server. The live reel, the exported MP4, the
story films and the share cards are all drawn by the same code.

## Credits

- Stories by Munshi Premchand (1880 to 1936), in the public domain in India. Seven texts come from
  [Hindikosh's Mansarovar](https://archive.org/details/MansarovarPart1-Hindi-MunshiPremchand) on
  the Internet Archive, and "बड़े भाई साहब" from Hindi Wikisource.
- The films of पूस की रात, ईदगाह and बूढ़ी काकी were first made as reels with an earlier version of
  these puppets. The other five are built by `pnpm films`.
- Fonts: Rozha One, Anek Devanagari, Tiro Devanagari Hindi and Kalam, all under the SIL Open Font
  License.
- MP4 export by [Mediabunny](https://mediabunny.dev).

Code under the MIT licence. Found a slip in a story?
[Open an issue](https://github.com/Aryainguz/premchand-likh-gaye/issues).

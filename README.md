# प्रेमचंद पहले ही लिख गए

*Premchand already wrote it.* Tell it what happened today, by voice or text. A small
cardboard theatre finds the Premchand story where the same thing happened a hundred
years ago, and plays it back as a reel that begins and ends with you.

Built with [Sarvam AI](https://www.sarvam.ai) for the Sarvam Year-End Hackathon.
Work in progress: the director is ready, the theatre is being cut out of paper.

## Run it

```sh
pnpm install
cp .env.example .env.local   # add your Sarvam key
pnpm dev
```

## Check it

```sh
pnpm check      # lint and format
pnpm types      # TypeScript
pnpm test       # unit tests, no network
pnpm test:live  # real days against the real models
```

## Licence

Code: MIT. Premchand's stories are in the public domain in India.

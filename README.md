# Thurowell

Guided breathing for focus and recovery, made for athletes. Pick an exercise, set a length, and follow a glowing orb as it grows and shrinks with your breath.

**Live app: [thurowell.vercel.app](https://thurowell.vercel.app)**

![Thurowell home page: sunlight through deep water behind the headline "Control your breath, control your mind."](docs/home.jpg)

## Features

- **Four breathing exercises:** box breathing, 4-7-8 breathing, cyclic sighing and power breath, each with its own purpose
- **Sessions of 5, 7, 10, 15 or 20 minutes**, with your last choice remembered on your device. Power breath is always 5 minutes and shows a safety note.
- **Guide, timer and sound on one shared clock**, so they stay in sync and every session ends on a complete breath
- **Breath sounds made live in the browser**, not played from a recording
- **Pause, continue or end early** at any time
- **A moving underwater scene** that gets darker as you go deeper into the app
- **Works on phones and computers**, with a still background and simple fades for people who prefer reduced motion

## Built with

- [Next.js 14](https://nextjs.org) (App Router) and React 18
- TypeScript
- Tailwind CSS
- WebGL for the ocean, written as a custom shader
- Web Audio API for the breath sounds
- Vitest for unit tests
- Vercel for hosting

## Run it on your computer

You need [Node.js](https://nodejs.org) 20.19 or newer.

```bash
git clone https://github.com/jimmyytthomas/thurowell.git
cd thurowell
npm install
npm run dev
```

Then open [localhost:3000](http://localhost:3000).

## Run the tests

```bash
npm test
```

To check code style, run `npm run lint`. To check the production build, run `npm run build`.

## Where things are

| Folder | What's inside |
| --- | --- |
| `app/` | Pages: home, practice, session and session complete |
| `components/` | The breathing session and shared screens |
| `components/ocean/` | The ocean, the orb and the moves between pages |
| `lib/` | Breathing patterns, timing, sound and tests |

---

Thurowell is a wellness tool for performance and recovery. It is not a medical device and does not diagnose or treat any condition.

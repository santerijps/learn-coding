import type { LandingMessages } from './fi'

/** English strings for the landing page (#/welcome). */
export const landingEn: LandingMessages = {
  pageTitle: 'Code School: learn to code by writing it from memory',
  eyebrow: 'JavaScript · Python · Git · Logic',
  heroTitle: 'Stop rereading tutorials.',
  heroTitleAccent: 'Write the code from memory.',
  heroLead:
    'Code School turns every lesson into short typing drills, then brings each one back right before you would forget it. Ten cards, a few minutes a day, and the syntax stays with you.',
  ctaStart: 'Start learning for free',
  ctaTry: 'Try a card first',
  ctaNote: 'Free · No account · Runs in your browser',

  mockFile: 'card 7 / 10',
  mockPassed: (n) => `${n}/${n} tests passed`,
  mockNext: 'Next review in 4 days',

  problemTitle: 'Sound familiar?',
  problems: [
    { title: 'The blank editor', text: 'You finished the course. A week later you open an empty file and can’t remember how to write a loop.' },
    { title: 'Tapping isn’t typing', text: 'Dragging blocks and picking options feels like progress, but you never actually wrote a line yourself.' },
    { title: 'Reading isn’t remembering', text: 'Code makes sense when you read it. Writing it yourself, without looking, is a different skill.' },
  ],
  problemAnswer: 'Understanding and remembering are two different things. Most apps train the first. Code School trains both.',

  featuresEyebrow: 'What makes it different',
  featuresTitle: 'Built around how memory actually works',
  features: [
    {
      icon: '⌨',
      title: 'Type it, don’t tap it',
      text: 'Every card is answered by typing real code. No autocomplete, no auto-closing brackets: every character comes from your memory.',
    },
    {
      icon: '↻',
      title: 'Reviews timed to your memory',
      text: 'The FSRS spaced-repetition algorithm (also used in Anki) brings each card back just before you would forget it. Easy cards fade out, hard ones come back more often.',
    },
    {
      icon: '▶',
      title: 'Your code really runs',
      text: 'Answers are checked by running them against test cases: JavaScript in a sandboxed worker, real Python in WebAssembly. Write it your way, as long as it works.',
    },
    {
      icon: '±',
      title: 'Mistakes become reps',
      text: 'Got it wrong? You type out the model answer once, with the difference highlighted. The miss comes back at the end of the round.',
    },
    {
      icon: '10',
      title: 'Minutes, not hours',
      text: 'A round is always 10 cards. Lessons are short. You can fit real practice into a coffee break, every day.',
    },
    {
      icon: '0€',
      title: 'Free, private, no account',
      text: 'No sign-up, no ads, no paywall. Your progress stays in your own browser and is never sent anywhere.',
    },
  ],

  tryEyebrow: 'Try it now',
  tryTitle: 'One card. Thirty seconds. No sign-up.',
  tryLead: 'This is exactly what practice looks like. Pick a track, type the answer, and press check.',
  tryTabsLabel: 'Sample card',
  tryCorrect: 'Correct! Your code passed every test.',
  tryCorrectMore: (n) => `That was one card. The course has ${n} more waiting.`,
  tryWrong: 'Not quite. In the app you would now type out the model answer once, so it sticks:',
  tryAgain: 'Try again',
  tryShowAnswer: 'Show the answer',
  tryNote: 'This demo doesn’t save anything or affect your progress.',

  stepsTitle: 'How it works',
  steps: [
    { title: 'Read a short lesson', text: 'A few minutes of theory with examples, plus quick checks: multiple choice, fill in the blank, find the bug.' },
    { title: 'Type the cards from memory', text: 'The lesson’s cards join your deck. You write each solution yourself and see the test cases it must pass.' },
    { title: 'Come back when it’s due', text: 'The app schedules every card for you. Open it, do a round of 10, and you’re done for the day.' },
  ],

  compareTitle: 'Code School compared with typical learning apps',
  compareFeature: 'Feature',
  compareUs: 'Code School',
  compareThem: 'Typical app',
  compareRows: [
    { label: 'How you practice', us: 'Type whole solutions from memory', them: 'Tap blocks, pick options' },
    { label: 'After a lesson', us: 'Each card returns right before you’d forget it', them: 'Done once, rarely revisited' },
    { label: 'Checking answers', us: 'Runs your code against tests', them: 'Compares text to one answer' },
    { label: 'When you get it wrong', us: 'Retype it with the differences highlighted', them: 'Shows the answer and moves on' },
    { label: 'Git and the terminal', us: 'A full track, included', them: 'Often missing or extra' },
    { label: 'Price', us: 'Free. No ads, no account', them: 'Subscription, ads or a paywall' },
  ],

  tracksTitle: 'Pick your first track',
  tracksLead: 'Each track starts from zero. The programming tracks begin with a lesson 0 on installing the tools on Windows and Mac, and the logic track needs no tools at all.',
  trackStats: (lessons, cards) => `${lessons} lessons · ${cards} exercises`,
  trackCta: (title) => `Start ${title}`,

  statLessons: 'lessons',
  statExercises: 'typing exercises',
  statLanguages: 'languages: English and Finnish',
  statPrice: 'euros to pay. No sign-ups, no ads',

  teachersTitle: 'Teaching a class?',
  teachersText:
    'Learners can download their full answer history as a file with one click: every attempt, how long it took, and whether a hint was used. You can see exactly which exercises trip people up.',

  faqTitle: 'Questions',
  faq: [
    { q: 'Is it really free?', a: 'Yes. There’s no account, no trial and no ads. Code School is a static website, so there’s nothing to pay for.' },
    {
      q: 'I’ve never written code. Is this for me?',
      a: 'Yes. Every track starts with installing the tools and running your first program, and each lesson only uses what earlier lessons taught.',
    },
    {
      q: 'Do I need to install anything?',
      a: 'No. Practice runs entirely in your browser, and so does the code checking. Lesson 0 shows how to install Node.js, Python or Git when you want to code on your own machine too.',
    },
    {
      q: 'Where is my progress saved?',
      a: 'In your browser, on this device. Nothing is sent to a server. Clearing your browser’s site data resets it.',
    },
    { q: 'How much time does it take?', a: 'A round is 10 cards and usually takes a few minutes. One or two rounds a day is enough to keep everything fresh.' },
    {
      q: 'Why is there no autocomplete?',
      a: 'Because recall is the point. Typing every bracket and keyword yourself is what makes you able to write code without looking it up.',
    },
  ],

  finalTitle: 'Your next ten minutes could be your first round.',
  finalLead: 'No sign-up, nothing to install. Open a lesson and start typing.',
  finalCta: 'Start learning for free',
}

/* Read through: each walk-through as one calm article page (the "branch" design, drafts/READ-AND-WALK-PLAN.md §3).
   Wording only. Shared by the Read through view (js/reads.js) and the mock-up in drafts/read-through/.
   Every sentence is the walk-through's own words from js/stories-content.js, except words wrapped in [[ ]]:
   those are new or changed for this page, and are highlighted for the counsellor on the mock-up.
   Not yet reviewed by the counsellor. Nothing is stored or sent. */
(function () {
  "use strict";
  const T = "Talk to someone", WALK = "Walk through it instead";

  const SHARED_END = (msg) => ({
    h: "[[Tell one person]]",
    blocks: [
      "Things often feel lighter when someone else knows.",
      { ask: "Who could you tell, even in one line?" },
      { say: { before: "You could send this, or say it your own way:", msg } },
      "[[If no one comes to mind, that]] happens to a lot of people, and it's okay. There are pastors and counsellors who are there for this. You can call or message one now.",
      { btns: [T] }
    ]
  });
  const CLOSE = ["It may come back, and that's normal. [[You can read]] this again whenever you need to.",
    "Some things take longer than a few minutes. You don't have to hold this alone."];
  const SAFE_NOW = { safe: { label: "If you don't feel safe", lines: ["If you are thinking about ending your life, or you can't keep yourself safe, please reach out to someone now."], btns: ["I don't feel safe right now"] } };

  const STORIES = [
    {
      id: "worry", tab: "Worry", title: "When worry won't stop", kicker: "Read through · about 2 min",
      pip: "[[Let's look at the worry together, one leaf at a time.]]",
      lede: ["Worry can take up a lot of room.", "[[Let's go through it]] one small step at a time. You can stop whenever you like."],
      secs: [
        { h: "[[What's on your mind most]]", blocks: [
          "[[It might be one of these. Read the one that sounds like you.]]",
          { twigs: [
            ["Studies or exams", "Exams and deadlines can fill every thought. That's a lot to carry."],
            ["Family", "Worrying about family can feel heavy, especially from far away or when you can't fix things."],
            ["Friends or relationships", "Relationships matter, so worry about them can follow you everywhere."],
            ["The future", "Thinking about the future can make today feel heavier. We'll stay with today for a few minutes."],
            ["Everything at once", "When it's everything at once, it's hard to know where to start. We'll pick just one piece."]
          ] }
        ] },
        { h: "[[Where you feel it]]", blocks: [
          { ask: "Where do you feel it most right now?" },
          { twigs: [
            ["In my body: tight chest, racing heart", "Let's slow your body down first. Your thoughts can wait a minute."],
            ["In my head: thoughts going round", "[[Skip to writing it down, just below.]]"]
          ] },
          { try: { label: "Try this", lines: ["Three slow breaths. Follow the circle."], breathe: true } }
        ] },
        { h: "[[Write it down]]", blocks: [
          "Now let's look at the worry itself.",
          { try: { label: "Try this", lines: ["Write down the one worry that's loudest.", "A few words is enough. [[Paper or your notes app is fine.]]"] } }
        ] },
        { h: "[[Look at it]]", blocks: [
          { ask: "Is this something you can do something about today?" },
          { twigs: [
            ["Yes, a little", "Pick the smallest piece of it. Something you could finish in about ten minutes."],
            ["Not today", "Then it can wait. You've written it down, so you don't have to keep holding it. It's okay to put it down for now."],
            ["I'm not sure", "That's okay. Worries often mix what we know with what we're guessing. Untangle can help you sort the two.", "Open Untangle"]
          ] }
        ] },
        { h: "Faith", optional: true, blocks: [
          { verse: { label: "[[If faith is part of your life]]", ref: "1 Peter 5:7", quote: "Cast all your anxiety on him because he cares for you.", lines: ["You don't need perfect words to be honest with God."] } }
        ] },
        SHARED_END("I've been worrying a lot lately. Can we talk?")
      ],
      end: CLOSE
    },
    {
      id: "down", tab: "Feeling down", title: "When you're feeling down", kicker: "Read through · about 2 min",
      pip: "[[No rush. We'll go one leaf at a time.]]",
      lede: ["Some days feel heavier than others.", "You don't need the right words, or a clear reason, to deserve care."],
      secs: [
        { h: "[[What feels hardest]]", blocks: [
          { ask: "What feels hardest today?" },
          { twigs: [
            ["Getting started: bed, messages, anything", "When everything takes extra effort, small things count. Opening this counts too."],
            ["Keeping up with classes", "When classes pile up, it's easy to feel behind on everything. We'll make it smaller in a minute."],
            ["Feeling alone", "Feeling alone can make everything heavier. Before we finish, we'll think about one person you could reach."],
            ["I just feel low and don't know why", "You don't need a reason. Low days happen."]
          ] }
        ] },
        { h: "Body first", blocks: [
          "Let's start with your body. Could you do one of these now?",
          { try: { label: "Try this", list: ["Drink some water", "Step outside for a few minutes", "Stretch or open a window"], lines: ["Go ahead. Take your time. This will be here when you're back."] } },
          "[[And if not right now, that's]] okay. Reading this far is a step too."
        ] },
        { h: "Make it smaller", blocks: [
          { ask: "Is there one task sitting on you today?" },
          "Let's shrink it. Not “study for the exam”, but “open my notes and read one page”.",
          { try: { label: "Try this", lines: ["[[Name the smallest piece.]] That's your next step.", "It's okay if that's all you manage today."] } }
        ] },
        { h: "[[If it's lasted a while]]", blocks: [
          { safe: { label: "[[A couple of weeks or more?]]", lines: ["When a low feeling lasts or keeps getting heavier, it's a good time to talk to a university counsellor or another qualified professional."], btns: [T] } }
        ] },
        { h: "Faith", optional: true, blocks: [
          { verse: { label: "If faith is part of your life", ref: "Psalm 13", lines: ["An honest prayer from someone in distress, asking God to hear them.", "You can come to God as you are. You don't have to force yourself to feel hopeful."], open: "[[Read Psalm 13]]" } }
        ] },
        SHARED_END("I've been feeling low lately. Could we talk?")
      ],
      end: CLOSE
    },
    {
      id: "faith", tab: "Faith or doubt", title: "Questions about faith or doubt", kicker: "Read through · about 3 min",
      pip: null, // Pip stays quiet until the reading itself turns light (plan §4)
      lede: ["Have you ever felt like the world is getting too loud, but God seems distant?"],
      secs: [
        { h: "[[When God seems silent]]", blocks: [
          "It’s like He sees everything you're going through but remains silent.",
          "You have so many questions, yet no answers, and all you want to do is sleep it away, drown it out with music, or bury yourself in work."
        ] },
        { h: "Elijah", blocks: [
          "You're not alone in feeling this way.",
          "Even Elijah, a man of God, reached a point where he felt so overwhelmed that he wanted everything to end (1 Kings 19:1–18).",
          SAFE_NOW,
          "He withdrew from the chaos, exhausted and desperate for rest.",
          "But God didn't scold him or demand more from him.",
          "Instead, He sent an angel to provide food and strength.",
          { pull: "And when God finally spoke, He did so in a gentle whisper." }
        ] },
        { h: "God's quiet voice", blocks: [
          "God's voice is quiet because He doesn't want to add to the world's noise and chaos. Sometimes we can miss it amidst the chaos.",
          "Even when He seems silent, He is still there, supporting you, understanding your struggles, and reminding you that you don't have to carry everything alone.",
          "His plans include you and your needs, too."
        ] },
        { h: "Your questions", blocks: [
          "He will never push away your questions; He will always answer them.",
          "In fact, that’s what Jesus did His whole life!",
          { try: { label: "Try this", lines: ["[[Put one of your questions into words.]] Write it the way it sounds in your head. It doesn't have to be tidy.", "A pastor you trust can sit with it with you too."] } }
        ] },
        { h: "A little break", blocks: [
          "So give yourself a little break!",
          { try: { label: "Try this", lines: ["Take a nap, grab a snack as a reward, or simply take five minutes to breathe and unwind before getting back to your day."], breathe: true } },
          "Never underestimate the power of a snack and some good rest!",
          { pip: "[[I'll guard the snacks.]]" }
        ] },
        { h: "Remember", blocks: [
          { verse: { always: true, label: "Remember", lines: ["Remember, you are never alone.", "God has not left you to carry your burdens by yourself (Matthew 11:28; Numbers 11:10-17)."] } }
        ] },
        SHARED_END("I've had a lot of questions about my faith lately. Could we talk?")
      ],
      end: CLOSE
    },
    {
      id: "lonely", tab: "Feeling isolated", title: "When you feel isolated", kicker: "Read through · about 2 min",
      pip: "[[I'll sit with you while you read.]]",
      lede: ["You might be around people every day and still feel alone."],
      secs: [
        { h: "[[What it can look like]]", blocks: [
          { twigs: [
            ["Others are making plans without me", "Perhaps you see others making plans or sharing inside jokes, while you're unsure where you fit."],
            ["I'm not sure where I fit", "Not knowing where you fit can make every day feel longer. A lot of students feel this, even when it looks like no one else does."],
            ["I don't have a friend I can talk to right now", "If you don't have a friend you can talk to right now, reaching out may feel awkward or tiring."],
            ["I'm far from home", "Being far from home can make the quiet moments the loneliest. Missing people is a sign of how much they matter to you."]
          ] }
        ] },
        { h: "What it means", blocks: [
          { pull: "That doesn't mean you're unlikeable or that things can't change." },
          "It means you deserve support as you look for connection."
        ] },
        { h: "One small step", blocks: [
          "Is there one small way to be around people this week? It doesn't have to be a conversation yet.",
          { try: { label: "Try this", list: ["Study somewhere busy, like the library", "Say hi to one person in class", "Go to one society or church event"], lines: ["Building connection can take time, and small steps add up."] } }
        ] },
        { h: "Faith", optional: true, blocks: [
          { verse: { label: "If Christian faith is part of your life", ref: "Psalm 139:1 (NIV)", quote: "You have searched me, LORD, and you know me.", lines: ["You are seen, even when you feel unnoticed.", "Building connection can take time, and you don't have to work it out alone."] } }
        ] },
        { h: "Reach out", blocks: [
          "Contact your university's student support or counselling service and [[tell them:]]",
          { say: { msg: "I've been feeling isolated and would like help finding a way to connect." } },
          "You don't need to know exactly what to ask for; you can begin with how things have been feeling.",
          { btns: [T] }
        ] }
      ],
      end: CLOSE
    },
    {
      id: "grades", tab: "Grades", title: "When your grades aren't going well", kicker: "Read through · about 2 min",
      pip: "I'll sit on the grade for you. You don't have to look at it right now.",
      lede: ["Seeing a low grade can feel frightening.", "Let's slow down and take this one step at a time."],
      secs: [
        { h: "[[What's weighing on you]]", blocks: [
          { twigs: [
            ["Disappointing my family", "You might worry about disappointing your family. That worry shows how much you care about them."],
            ["Falling behind", "You might worry about falling behind. It can feel like everyone else is ahead. Usually they're not as far ahead as it looks."],
            ["What it means for my future", "You might worry about what this means for your future. Let's stay with today for a minute."],
            ["Feeling like I've failed", "One result can make you feel like you've failed. Feeling it doesn't make it true."]
          ] }
        ] },
        { h: "Slow down", blocks: [
          "It can be hard to think clearly when all those worries arrive at once.",
          { try: { label: "Try this", lines: ["Three slow breaths. Follow the circle."], breathe: true } }
        ] },
        { h: "The whole story", blocks: [
          { pull: "A grade matters, but it does not tell the whole story of who you are or what you can do next." }
        ] },
        { h: "Next step", blocks: [
          "Choose one person at your university to contact today—a lecturer, academic adviser, or student support staff member.",
          "You don't have to solve the whole semester before asking for help.",
          { say: { before: "[[You could write:]]", msg: "I'm worried about my grades. Can we talk about what I should focus on next?" } },
          { try: { label: "[[And for this week]]", lines: ["Pick one small thing for this week. Reading the feedback, or choosing one topic to go over, is enough."] } }
        ] },
        { h: "Faith", optional: true, blocks: [
          { verse: { label: "If Christian faith is part of your life", ref: "James 1:5 (NIV)", quote: "If any of you lacks wisdom, you should ask God, who gives generously to all without finding fault.", lines: ["You can ask for wisdom while also taking a practical next step.", "One grade does not define your worth or decide your whole future."] } }
        ] }
      ],
      end: CLOSE
    }
  ];

  window.SteadyReads = { STORIES, plain: s => String(s).replace(/\[\[|\]\]/g, "") };
})();

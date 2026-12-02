/* Steady walk-throughs: team readings as short branching paths (draft wording, not reviewed).
   Shared by the "Walk through it" tool (js/stories.js) and the team review page (walkthroughs/).
   Plain data and one pure check. Nothing is stored or sent. */
(function () {
  "use strict";
  // Crisis phrases copied from src/content/content.json (safety.crisisPhrases). Keep the two lists in step.
  const CRISIS = ["suicide", "suicidal", "kill myself", "killing myself", "end my life", "ending my life", "want to die", "wanna die", "better off dead", "better off without me", "no reason to live", "dont want to be here", "cant go on", "hurt myself", "hurting myself", "harm myself", "self harm", "cutting myself", "overdose", "not safe at home", "being abused", "someone is hurting me", "notice if i disappeared", "no point anymore", "no point any more", "no point in living", "cant do this anymore", "cant do this any more", "end it all", "dont want to wake up", "اريد ان اموت", "ابي اموت", "ابغى اموت", "انتحار", "الانتحار", "انتحر", "اقتل نفسي", "بقتل نفسي", "انهي حياتي", "لا اريد ان اعيش", "ما ابي اعيش", "اوذي نفسي"];
  const norm = s => s.toLowerCase().replace(/[’']/g, "").replace(/[^a-z\s]/g, " ").replace(/\s+/g, " ").trim();
  const isCrisis = s => { const t = " " + norm(s) + " "; return CRISIS.some(p => t.includes(" " + norm(p) + " ")); };

  // The characters on every path (isolated and grades from 2026-11-25, the first three from 2026-12-02). NAME is a placeholder until the team picks one.
  const NAME = "Maya";
  const C = "companion", P = "pip";
  const CAST = {
    companion: { name: NAME, face: "img/characters/companion-face.webp", full: "img/characters/companion.webp",
      alt: NAME + ", a student with long dark hair and an orange sweater, smiling and holding a book" },
    pip: { name: "Pip", face: "img/characters/pip-face.webp", full: "img/characters/pip.webp",
      alt: "Pip, a small round blue bird with a yellow scarf, sitting on a branch" }
  };
  // Gives every line of a set of screens to one speaker (used for the shared ending on the character paths).
  const wrap = (who, nodes) => {
    if (who) Object.values(nodes).forEach(n => { n.say = n.say.map(t => [who, t]); });
    return nodes;
  };

  // Shared ending, used by both paths. {msg} is the suggested message for the path.
  const shared = (p, msg, who) => wrap(who, {
    [p + "reach"]: { beat: "Reach out", say: ["One more step. Things often feel lighter when someone else knows.", "Who could you tell, even in one line?"],
      choices: [["A friend", p + "msg"], ["Family", p + "msg"], ["A pastor or counsellor", "@talk:" + p + "check"], ["Someone else", p + "who"], ["No one comes to mind", p + "noone"]] },
    [p + "who"]: { beat: "Reach out", say: ["Who could it be?", "Just a name or a few words. It's only for you."], input: { placeholder: "Someone I could tell is…", to: p + "msg", optional: true } },
    [p + "msg"]: { beat: "Reach out", say: ["You could send this, or say it your own way:"], copy: msg,
      choices: [["I'll send it", p + "check"], ["Maybe later", p + "check"]] },
    [p + "noone"]: { beat: "Reach out", say: ["That happens to a lot of people, and it's okay.", "There are pastors and counsellors who are there for this. You can call or message one now."],
      choices: [["Talk to someone now", "@talk:" + p + "check"], ["Not now", p + "check"]] },
    [p + "check"]: { beat: "Check out", say: ["How do you feel now?", "Whatever the answer is, it's okay."],
      choices: [["A little lighter", p + "better"], ["Still heavy", p + "heavy"]] },
    [p + "better"]: { beat: "Check out", say: ["I'm glad.", "It may come back, and that's normal. You can walk through this again whenever you need to."], end: [["Back to Home", "@home"]] },
    [p + "heavy"]: { beat: "Check out", say: ["Thank you for being honest.", "Some things take longer than a few minutes. You don't have to hold this alone."],
      end: [["Talk to someone now", "@talk:@home"], ["Breathe for a minute", "@breathe:@home"], ["I don't feel safe right now", "@help"], ["Back to Home", "@home"]] },
  });

  // `feelings` says which Feelings match feelings each story is for, using the matcher's own ids
  // (js/emotion-data.js, classifier.categories, from the app's content.json): `main` is what the story is written for,
  // `also` is where it helps too, and `writings` are the matcher's sub-topics it answers. Keep the ids in step with the app.
  const STORIES = {
    worry: {
      title: "When worry won't stop",
      feelings: { main: ["anxious"], also: ["stressed", "overwhelmed", "unsure"], writings: ["anxious.worries", "anxious.future"] },
      beats: ["Arrive", "Name it", "Body or head", "Write it", "Look at it", "Faith", "Reach out", "Check out"],
      optional: ["Faith"],
      start: "w.start",
      nodes: Object.assign({
        "w.start": { beat: "Arrive", added: "partly", scene: true, say: [[C, "Hi, I'm " + NAME + "."], "Worry can take up a lot of room.", [C, "Worry follows me around too, especially before exams."], "Let's go one small step at a time. You can stop whenever you like.", [P, "And I'm Pip! The small one. Mostly feathers."]], choices: [["Let's start", "w.what"]], primary: true },
        "w.what": { beat: "Name it", added: "partly", say: ["What's on your mind most right now?", [P, "Mine is usually where the next crumb is coming from."]],
          choices: [["Studies or exams", "w.study"], ["Family", "w.family"], ["Friends or relationships", "w.friends"], ["The future", "w.future"], ["Everything at once", "w.all"], ["Something else", "w.otherType"]] },
        "w.otherType": { beat: "Name it", say: ["What's on your mind?", "Write it the way it sounds in your head."], input: { placeholder: "In your own words…", to: "w.otherSaid", optional: true } },
        "w.otherSaid": { beat: "Name it", echo: true, say: ["Thank you for putting it into words.", "We'll take it one small step at a time."], next: "w.where" },
        "w.study": { beat: "Name it", say: ["Exams and deadlines can fill every thought.", "That's a lot to carry."], next: "w.where" },
        "w.family": { beat: "Name it", say: ["Worrying about family can feel heavy, especially from far away or when you can't fix things."], next: "w.where" },
        "w.friends": { beat: "Name it", say: ["Relationships matter, so worry about them can follow you everywhere."], next: "w.where" },
        "w.future": { beat: "Name it", say: ["Thinking about the future can make today feel heavier.", "We'll stay with today for a few minutes."], next: "w.where" },
        "w.all": { beat: "Name it", say: ["When it's everything at once, it's hard to know where to start.", "We'll pick just one piece."], next: "w.where" },
        "w.where": { beat: "Body or head", added: "partly", say: ["Where do you feel it most right now?", [P, "Mine goes straight to my feathers. They puff right up."]],
          choices: [["In my body: tight chest, racing heart", "w.breathe"], ["In my head: thoughts going round", "w.write"], ["I'm not sure", "w.write"]] },
        "w.breathe": { beat: "Body or head", say: ["Let's slow your body down first.", [P, "In: puff up. Out: back to normal size."], "Three slow breaths. Follow the circle."], breathe: 3, next: "w.after" },
        "w.after": { beat: "Body or head", added: "partly", scene: true, say: ["Your thoughts can wait a minute.", "Now let's look at the worry itself.", [P, "Your shoulders came down a bit. Mine did too. I don't really have shoulders."]], next: "w.write" },
        "w.write": { beat: "Write it", added: "partly", say: ["Write down the one worry that's loudest.", "A few words is enough.", [P, "I'd help, but my handwriting is mostly footprints."]], input: { placeholder: "I'm worried that…", to: "w.today" } },
        "w.today": { beat: "Look at it", added: "partly", echo: true, say: [[P, "There. Now it's on paper, not only in your head."], "Is this something you can do something about today?"],
          choices: [["Yes, a little", "w.small"], ["Not today", "w.wait"], ["I'm not sure", "w.unsure"]] },
        "w.small": { beat: "Look at it", say: ["Pick the smallest piece of it.", "Something you could finish in about ten minutes.", [P, "Ten minutes. I can count to ten. Mostly."]], input: { placeholder: "My ten-minute step is…", to: "w.faith", optional: true } },
        "w.wait": { beat: "Look at it", added: "partly", scene: true, say: ["Then it can wait. You've written it down, so you don't have to keep holding it.", "It's okay to put it down for now.", [P, "I'll sit on it for you. I'm good at sitting."]], next: "w.faith" },
        "w.unsure": { beat: "Look at it", added: "partly", say: ["That's okay. Worries often mix what we know with what we're guessing.", "Untangle can help you sort the two.", [P, "Untangle is great with knots. I once got stuck in a shoelace for an hour."]],
          choices: [["Open Untangle", "@untangle:w.faith"], ["Skip for now", "w.faith"]] },
        "w.faith": { beat: "Faith", say: ["Would a short Bible verse help right now?"], choices: [["Yes", "w.verse"], ["Not now", "w.reach"]] },
        "w.verse": { beat: "Faith", verse: { ref: "1 Peter 5:7", quote: "Cast all your anxiety on him because he cares for you." }, say: ["You don't need perfect words to be honest with God."], next: "w.reach" },
      }, shared("w.", "I've been worrying a lot lately. Can we talk?")),
    },
    down: {
      title: "When you're feeling down",
      feelings: { main: ["down"], also: ["overwhelmed", "lonely"], writings: ["down.low"] },
      beats: ["Arrive", "Name it", "Body first", "Make it smaller", "How long", "Faith", "Reach out", "Check out"],
      optional: ["Make it smaller", "Faith"],
      start: "d.start",
      nodes: Object.assign({
        "d.start": { beat: "Arrive", added: "partly", scene: true, say: [[C, "Hi, I'm " + NAME + "."], "Some days feel heavier than others.", [C, "I've had days like that. Some weeks, lots of them."], "You don't need the right words, or a clear reason, to deserve care.", [P, "I'm Pip. I'll just sit here with you. No rush."]], choices: [["Let's start", "d.what"]], primary: true },
        "d.what": { beat: "Name it", say: ["What feels hardest today?"],
          choices: [["Getting started: bed, messages, anything", "d.starting"], ["Keeping up with classes", "d.classes"], ["Feeling alone", "d.alone"], ["I just feel low and don't know why", "d.unknown"], ["Something else", "d.otherType"]] },
        "d.otherType": { beat: "Name it", say: ["What feels hardest?", "Write it however it comes."], input: { placeholder: "In your own words…", to: "d.otherSaid", optional: true } },
        "d.otherSaid": { beat: "Name it", echo: true, say: ["Thank you for telling me.", "Let's look after you a little first."], next: "d.body" },
        "d.starting": { beat: "Name it", say: ["When everything takes extra effort, small things count.", "Opening this counts too."], next: "d.body" },
        "d.classes": { beat: "Name it", say: ["When classes pile up, it's easy to feel behind on everything.", "We'll make it smaller in a minute."], next: "d.body" },
        "d.alone": { beat: "Name it", say: ["Feeling alone can make everything heavier.", "Before we finish, we'll think about one person you could reach."], next: "d.body" },
        "d.unknown": { beat: "Name it", say: ["You don't need a reason. Low days happen."], next: "d.body" },
        "d.body": { beat: "Body first", added: "partly", say: ["Let's start with your body. Could you do one of these now?", [P, "I vote for the window. Great views. Sometimes birds."]],
          choices: [["Drink some water", "d.pause"], ["Step outside for a few minutes", "d.pause"], ["Stretch or open a window", "d.pause"], ["Something else", "d.bodyType"], ["Not right now", "d.notnow"]] },
        "d.bodyType": { beat: "Body first", say: ["What could you do for your body right now?", "Something small is enough."], input: { placeholder: "For example: eat something small", to: "d.pause", optional: true } },
        "d.pause": { beat: "Body first", added: "partly", scene: true, say: ["Go ahead. Take your time.", "This will be here when you're back.", [P, "I'll keep your spot warm."]], pause: true, choices: [["I'm back", "d.task"], ["Skip", "d.task"]] },
        "d.notnow": { beat: "Body first", added: "partly", say: ["That's okay. Reading this far is a step too.", [P, "Fair. I'm staying right here too."]], next: "d.task" },
        "d.task": { beat: "Make it smaller", say: ["Is there one task sitting on you today?"], choices: [["Yes", "d.smaller"], ["Not really", "d.howlong"]] },
        "d.smaller": { beat: "Make it smaller", say: ["Let's shrink it. Not “study for the exam”, but “open my notes and read one page”.", "What's the smallest piece?", [P, "Tiny steps are my speciality. Look at my legs."]], input: { placeholder: "The smallest piece is…", to: "d.step" } },
        "d.step": { beat: "Make it smaller", added: "partly", echo: true, say: ["That's your next step.", "It's okay if that's all you manage today.", [P, "I'm counting it. I'm a very generous counter."]], next: "d.howlong" },
        "d.howlong": { beat: "How long", say: ["How long has it felt like this?"],
          choices: [["A few days", "d.faith"], ["A couple of weeks or more", "d.longer"], ["It's getting heavier", "d.longer"]] },
        "d.longer": { beat: "How long", say: ["Thank you for telling me.", "When a low feeling lasts or keeps getting heavier, it's a good time to talk to a university counsellor or another qualified professional."],
          choices: [["Talk to someone now", "@talk:d.faith"], ["Continue", "d.faith"]] },
        "d.faith": { beat: "Faith", say: ["If faith is part of your life, would a short reading help?"], choices: [["Yes", "d.verse"], ["Not now", "d.reach"]] },
        "d.verse": { beat: "Faith", verse: { ref: "Psalm 13" }, say: ["An honest prayer from someone in distress, asking God to hear them.", "You can come to God as you are. You don't have to force yourself to feel hopeful."], next: "d.reach" },
      }, shared("d.", "I've been feeling low lately. Could we talk?")),
    },
    faith: {
      title: "Questions about faith or doubt",
      feelings: { main: ["faith"], also: [], writings: ["faith.doubt", "faith.distant"] },
      beats: ["Arrive", "Name it", "Elijah", "God's quiet voice", "Your questions", "A little break", "Remember", "Reach out", "Check out"],
      optional: [],
      start: "f.start",
      nodes: Object.assign({
        "f.start": { beat: "Arrive", say: ["Have you ever felt like the world is getting too loud, but God seems distant?"],
          choices: [["Yes, that's how it feels", "f.silent"], ["Sometimes", "f.silent"], ["I'm not sure", "f.silent"]] },
        "f.silent": { beat: "Name it", say: ["It’s like He sees everything you're going through but remains silent.", "You have so many questions, yet no answers, and all you want to do is sleep it away, drown it out with music, or bury yourself in work.", "Which sounds most like you?"],
          choices: [["Sleep it away", "f.sleep"], ["Drown it out with music", "f.music"], ["Bury myself in work", "f.work"], ["Something else", "f.otherType"]] },
        "f.otherType": { beat: "Name it", added: true, say: ["What do you find yourself doing?", "Write it in your own words."], input: { placeholder: "In your own words…", to: "f.other", optional: true } },
        "f.sleep": { beat: "Name it", added: true, say: ["Sleep can feel like the only break from the questions."], next: "f.elijah" },
        "f.music": { beat: "Name it", added: true, say: ["Music can fill the quiet when the quiet feels too heavy."], next: "f.elijah" },
        "f.work": { beat: "Name it", added: true, say: ["Keeping busy can feel easier than sitting with the questions."], next: "f.elijah" },
        "f.other": { beat: "Name it", added: true, echo: true, say: ["Whatever you reach for, it makes sense that you want some relief."], next: "f.elijah" },
        "f.elijah": { beat: "Elijah", say: ["You're not alone in feeling this way.", "Even Elijah, a man of God, reached a point where he felt so overwhelmed that he wanted everything to end (1 Kings 19:1–18)."],
          choices: [["Continue", "f.elijah2"], ["I've felt like that too", "f.felt"]] },
        "f.felt": { beat: "Elijah", added: true, say: ["Thank you for telling me.", "If you are thinking about ending your life, or you can't keep yourself safe, please reach out to someone now."],
          choices: [["I don't feel safe right now", "@help"], ["Talk to someone now", "@talk:f.elijah2"], ["Keep reading", "f.elijah2"]] },
        "f.elijah2": { beat: "Elijah", say: ["He withdrew from the chaos, exhausted and desperate for rest.", "But God didn't scold him or demand more from him."], next: "f.elijah3" },
        "f.elijah3": { beat: "Elijah", say: ["Instead, He sent an angel to provide food and strength.", "And when God finally spoke, He did so in a gentle whisper."], next: "f.quiet" },
        "f.quiet": { beat: "God's quiet voice", say: ["God's voice is quiet because He doesn't want to add to the world's noise and chaos.", "Sometimes we can miss it amidst the chaos."], next: "f.there" },
        "f.there": { beat: "God's quiet voice", say: ["Even when He seems silent, He is still there, supporting you, understanding your struggles, and reminding you that you don't have to carry everything alone.", "His plans include you and your needs, too."], next: "f.questions" },
        "f.questions": { beat: "Your questions", say: ["He will never push away your questions; He will always answer them.", "In fact, that’s what Jesus did His whole life!", "Would you like to put one of your questions into words?"],
          choices: [["Yes", "f.ask"], ["Not now", "f.break"]] },
        "f.ask": { beat: "Your questions", added: true, say: ["Write it the way it sounds in your head.", "It doesn't have to be tidy."], input: { placeholder: "My question is…", to: "f.asked" } },
        "f.asked": { beat: "Your questions", added: true, echo: true, say: ["You can bring this question to God just as it is.", "A pastor you trust can sit with it with you too."], next: "f.break" },
        "f.break": { beat: "A little break", added: "partly", scene: true, say: ["So give yourself a little break!", "Take a nap, grab a snack as a reward, or simply take five minutes to breathe and unwind before getting back to your day.", "Never underestimate the power of a snack and some good rest!", [P, "I'll guard the snacks."]],
          choices: [["Take a nap", "f.rest"], ["Grab a snack", "f.rest"], ["Take five minutes to breathe", "@breathe:f.remember"], ["Something else", "f.restType"], ["Maybe later", "f.remember"]] },
        "f.restType": { beat: "A little break", added: true, say: ["What would give you a little break?", [P, "Bird tip: a sunny window ledge works wonders."]], input: { placeholder: "In your own words…", to: "f.rest", optional: true } },
        "f.rest": { beat: "A little break", added: true, say: ["Go ahead. Take your time.", "This will be here when you're back.", [P, "Take your time. I'll be on my branch."]], pause: true, choices: [["I'm back", "f.remember"], ["Skip", "f.remember"]] },
        "f.remember": { beat: "Remember", scene: true, say: ["Remember, you are never alone.", "God has not left you to carry your burdens by yourself (Matthew 11:28; Numbers 11:10-17)."], next: "f.reach" },
      }, shared("f.", "I've had a lot of questions about my faith lately. Could we talk?")),
    },
    // From STEADY-Content #1, "When You Feel Isolated" (Abel, 2026-11-24), told by the companion and Pip (Abel, 2026-11-25).
    // Lines are [speaker, text] and appear one after another. `scene` screens show Maya in full with her bubbles,
    // then Pip hopping in on his branch.
    // Lines are [speaker, text]. The writing's sentences are said word for word, mostly by the companion; Pip only adds
    // lightness and never speaks on a serious line. Screens marked `added` are new for the branches.
    lonely: {
      title: "When you feel isolated",
      feelings: { main: ["lonely"], also: ["rejected"], writings: ["rejected.social"] },
      cast: true,
      beats: ["Arrive", "Name it", "What it means", "One small step", "Faith", "Reach out", "Check out"],
      optional: ["One small step", "Faith"],
      start: "l.start",
      nodes: Object.assign({
        "l.start": { beat: "Arrive", added: "partly", scene: true, say: [
            [C, "Hi, I'm " + NAME + "."],
            [C, "You might be around people every day and still feel alone."],
            [C, "I've felt that too. Let's take it one small step at a time. You can stop whenever you like."],
            [P, "And I'm Pip! The small one. Mostly feathers."]],
          choices: [["Let's start", "l.what"]], primary: true },
        "l.what": { beat: "Name it", added: true, say: [[C, "Which sounds most like you right now?"]],
          choices: [["Others are making plans without me", "l.plans"], ["I'm not sure where I fit", "l.fit"], ["I don't have a friend I can talk to right now", "l.nofriend"], ["I'm far from home", "l.home"], ["Something else", "l.otherType"]] },
        "l.otherType": { beat: "Name it", added: true, say: [[C, "What does it feel like? Write it the way it sounds in your head."]], input: { placeholder: "In your own words…", to: "l.otherSaid", optional: true } },
        "l.otherSaid": { beat: "Name it", added: true, echo: true, say: [[C, "Thank you for putting it into words."], [C, "Feeling alone is hard, and it makes sense that it weighs on you."]], next: "l.means" },
        "l.plans": { beat: "Name it", scene: true, say: [
            [C, "Perhaps you see others making plans or sharing inside jokes, while you're unsure where you fit."],
            [C, "For me it was photos from a weekend trip I wasn't asked on."],
            [P, "Mind if I sit with you for a bit?"]], next: "l.means" },
        "l.fit": { beat: "Name it", added: true, say: [[C, "Not knowing where you fit can make every day feel longer."], [C, "A lot of students feel this, even when it looks like no one else does."]], next: "l.means" },
        "l.nofriend": { beat: "Name it", say: [[C, "If you don't have a friend you can talk to right now, reaching out may feel awkward or tiring."], [C, "I know. I've had weeks like that."]], next: "l.means" },
        "l.home": { beat: "Name it", added: true, scene: true, say: [
            [C, "Being far from home can make the quiet moments the loneliest."],
            [C, "Missing people is a sign of how much they matter to you."],
            [P, "I'm far from my nest too. We can be far from home together."]], next: "l.means" },
        "l.means": { beat: "What it means", say: [
            [C, "I used to think it meant something was wrong with me."],
            [C, "That doesn't mean you're unlikeable or that things can't change."],
            [C, "It means you deserve support as you look for connection."]], next: "l.small" },
        "l.small": { beat: "One small step", added: true, scene: true, say: [
            [C, "Is there one small way to be around people this week? It doesn't have to be a conversation yet."],
            [P, "Tip: sit near the snacks. People always end up near the snacks."]],
          choices: [["Study somewhere busy, like the library", "l.picked"], ["Say hi to one person in class", "l.picked"], ["Go to one society or church event", "l.picked"], ["Something else", "l.smallType"], ["Not this week", "l.notyet"]] },
        "l.smallType": { beat: "One small step", added: true, say: [[C, "What could you try? Something small is enough."]], input: { placeholder: "This week I could…", to: "l.picked", optional: true } },
        "l.picked": { beat: "One small step", added: true, scene: true, say: [[C, "Building connection can take time, and small steps add up."], [P, "See? Small. Like me. Still counts."]], next: "l.faith" },
        "l.notyet": { beat: "One small step", added: true, say: [[C, "That's okay. Reaching out may feel awkward or tiring right now."], [C, "There's another way to start, coming up."]], next: "l.faith" },
        "l.faith": { beat: "Faith", added: true, say: [[C, "If Christian faith is part of your life, would a short verse help?"]], choices: [["Yes", "l.verse"], ["Not now", "l.service"]] },
        "l.verse": { beat: "Faith", verse: { ref: "Psalm 139:1 (NIV)", quote: "You have searched me, LORD, and you know me." },
          say: [[C, "You are seen, even when you feel unnoticed."], [C, "Building connection can take time, and you don't have to work it out alone."]], next: "l.service" },
        "l.service": { beat: "Reach out", say: [
            [C, "Here's what helped me most. Contact your university's student support or counselling service and tell them, “I've been feeling isolated and would like help finding a way to connect.”"],
            [C, "You don't need to know exactly what to ask for; you can begin with how things have been feeling."]],
          choices: [["Help me with the words", "l.msg"], ["Tell someone else first", "l.reach"], ["Talk to someone now", "@talk:l.check"]] },
      }, shared("l.", "I've been feeling isolated and would like help finding a way to connect.", C)),
    },
    // From STEADY-Content #1, "When Your Grades Are Not Going Well" (Abel, 2026-11-24). Same rules as above.
    grades: {
      title: "When your grades aren't going well",
      feelings: { main: ["stressed"], also: ["anxious", "insecure"], writings: ["stressed.grades"] },
      cast: true,
      beats: ["Arrive", "Name it", "Slow down", "The whole story", "Next step", "Faith", "Reach out", "Check out"],
      optional: ["Slow down", "Faith"],
      start: "g.start",
      nodes: Object.assign({
        "g.start": { beat: "Arrive", added: "partly", scene: true, say: [
            [C, "Hi, I'm " + NAME + "."],
            [C, "Seeing a low grade can feel frightening."],
            [C, "Let's slow down and take this one step at a time."],
            [P, "I'm Pip. I'll sit on the grade for you, so you don't have to look at it right now."]],
          choices: [["Let's start", "g.what"]], primary: true },
        "g.what": { beat: "Name it", added: true, say: [[C, "What's weighing on you most about it?"]],
          choices: [["Disappointing my family", "g.family"], ["Falling behind", "g.behind"], ["What it means for my future", "g.future"], ["Feeling like I've failed", "g.failed"], ["Something else", "g.otherType"]] },
        "g.otherType": { beat: "Name it", added: true, say: [[C, "What's weighing on you? Write it however it comes."]], input: { placeholder: "In your own words…", to: "g.otherSaid", optional: true } },
        "g.otherSaid": { beat: "Name it", added: true, echo: true, say: [[C, "Thank you for telling me."], [C, "Let's take it one piece at a time."]], next: "g.slow" },
        "g.family": { beat: "Name it", say: [[C, "You might worry about disappointing your family."], [C, "That worry shows how much you care about them."]], next: "g.slow" },
        "g.behind": { beat: "Name it", say: [[C, "You might worry about falling behind."], [C, "It can feel like everyone else is ahead. Usually they're not as far ahead as it looks."]], next: "g.slow" },
        "g.future": { beat: "Name it", say: [[C, "You might worry about what this means for your future."], [C, "Let's stay with today for a minute."]], next: "g.slow" },
        "g.failed": { beat: "Name it", added: true, say: [[C, "One result can make you feel like you've failed."], [C, "Feeling it doesn't make it true."]], next: "g.slow" },
        "g.slow": { beat: "Slow down", scene: true, say: [
            [C, "It can be hard to think clearly when all those worries arrive at once."],
            [P, "I'm basically a balloon. Breathe with me?"]],
          choices: [["Breathe for a minute first", "g.breathe"], ["I'm okay to keep going", "g.whole"]] },
        "g.breathe": { beat: "Slow down", added: true, say: [[P, "In: puff up. Out: back to normal size."], [C, "Three slow breaths. Follow the circle."]], breathe: 3, next: "g.whole" },
        "g.whole": { beat: "The whole story", say: [[C, "A grade matters, but it does not tell the whole story of who you are or what you can do next."]], next: "g.next" },
        "g.next": { beat: "Next step", added: true, say: [[C, "What would help most next?"]],
          choices: [["Understand what went wrong", "g.contact"], ["Plan the rest of the semester", "g.plan"], ["I'm not sure yet", "g.unsure"], ["Something else", "g.nextType"]] },
        "g.nextType": { beat: "Next step", added: true, say: [[C, "What would help? A few words is enough."]], input: { placeholder: "What would help is…", to: "g.contact", optional: true } },
        "g.plan": { beat: "Next step", added: true, say: [[C, "Pick one small thing for this week. Reading the feedback, or choosing one topic to go over, is enough."]], input: { placeholder: "This week I'll…", to: "g.contact", optional: true } },
        "g.unsure": { beat: "Next step", added: true, say: [[C, "That's okay. Worries often mix what we know with what we're guessing."], [C, "Untangle can help you sort the two."]],
          choices: [["Open Untangle", "@untangle:g.contact"], ["Skip for now", "g.contact"]] },
        "g.contact": { beat: "Next step", say: [
            [C, "Choose one person at your university to contact today—a lecturer, academic adviser, or student support staff member."],
            [C, "You don't have to solve the whole semester before asking for help."]], next: "g.say" },
        "g.say": { beat: "Next step", say: [[C, "This is what I wrote to my lecturer. You could send it too:"]], copy: "I'm worried about my grades. Can we talk about what I should focus on next?",
          choices: [["I'll send it", "g.sent"], ["Maybe later", "g.faith"]] },
        "g.sent": { beat: "Next step", added: true, scene: true, say: [[C, "That's the hardest part done."], [P, "Brave! I'd clap, but, wings."]], next: "g.faith" },
        "g.faith": { beat: "Faith", added: true, say: [[C, "If Christian faith is part of your life, would a short verse help?"]], choices: [["Yes", "g.verse"], ["Not now", "g.reach"]] },
        "g.verse": { beat: "Faith", verse: { ref: "James 1:5 (NIV)", quote: "If any of you lacks wisdom, you should ask God, who gives generously to all without finding fault." },
          say: [[C, "You can ask for wisdom while also taking a practical next step."], [C, "One grade does not define your worth or decide your whole future."]], next: "g.reach" },
      }, shared("g.", "I got a grade I'm really upset about. Could we talk it through?", C)),
    },
  };
  // The shared reach-out and check-out screens are not in the faith reading or the two writings either.
  for (const [id, p] of [["faith", "f."], ["lonely", "l."], ["grades", "g."]]) {
    Object.keys(STORIES[id].nodes).filter(k => new RegExp(`^${p.replace(".", "\\.")}(reach|who|msg|noone|check|better|heavy)$`).test(k)).forEach(k => STORIES[id].nodes[k].added = true);
  }
  // The writing's closing step leads into its own message, so "msg" on the isolated path is the writing's own words.
  STORIES.lonely.nodes["l.msg"].added = false;
  // Maya and Pip on the first three readings too (Abel, 2026-12-02, plan in drafts/READ-AND-WALK-PLAN.md).
  // Every plain line above is the reading's own words, and Maya says it unchanged. The [C, …] and [P, …] lines are new.
  // Pip never speaks on faith from f.start to f.there, on d.longer, on any verse, or on "Still heavy".
  for (const id of ["worry", "down", "faith"]) {
    STORIES[id].cast = true;
    Object.values(STORIES[id].nodes).forEach(n => { n.say = n.say.map(t => Array.isArray(t) ? t : [C, t]); });
  }
  // Pip's small cheer on the lighter ending (never on "Still heavy").
  for (const [id, p] of [["worry", "w."], ["down", "d."], ["faith", "f."], ["lonely", "l."], ["grades", "g."]]) {
    STORIES[id].nodes[p + "better"].say.push([P, "Proud of you. In a small, round way."]);
  }

  // A line is a string, or [speaker, text] on the paths with the characters. Plain text for the review page.
  const plain = say => (say || []).map(t => Array.isArray(t) ? CAST[t[0]].name + ": " + t[1] : t);

  // Which stories fit a feeling from Feelings match: the ones made for it first, then the ones that also help.
  const forFeeling = id => Object.keys(STORIES).filter(k => STORIES[k].feelings.main.includes(id))
    .concat(Object.keys(STORIES).filter(k => STORIES[k].feelings.also.includes(id)));

  window.SteadyStories = { STORIES, CAST, plain, isCrisis, forFeeling };
})();

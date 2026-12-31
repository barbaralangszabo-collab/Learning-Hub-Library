/* C1 Exam Trainer – Writing coach (LanguageCert C1 Writing Parts 1 and 2).
   All tasks, cards and tips are original (written for Piece of Cake). Loaded before the main script of index.html.
   P1 = formal text, 150–200 words, always with an input text · P2 = informal text or composition, 250–300 words.
   type = text-type card (W_TYPES) */
const W_LIMIT = {1:[150,200], 2:[250,300]};
const W_MIN = {1:35, 2:45};   /* suggested minutes per task */
const W_TASKS = {
 people:{
  1:[
   {type:'letterF', t:'Manners on the tram', input:['“I use the number 4 tram every day and I am tired of teenagers who stare at their phones while older passengers have to stand. Nobody teaches manners any more. In my day we were brought up to respect others.” (from the letters page of a local newspaper)'],
    task:'Write a letter to the editor of the newspaper. Respond to the points made in the letter and give your own views.', pts:['say why you are writing','respond to the opinion about young people','give an example from your own experience','suggest what could be done']},
   {type:'article', t:'How we make friends today', input:['WANTED: articles for our school\'s English website!','Topic: friendship. How do students at our school make friends? Has it become easier or harder than it was for our parents? What can the school do for those who find it difficult?'],
    task:'Write an article for the website, answering the questions in the announcement.', pts:['a title and an opening that catches the reader\'s attention','how students make friends','easier or harder than before, with a reason','one idea for the school']},
   {type:'letterF', t:'Volunteers for a care home', input:['SUNNY HILL CARE HOME is looking for young volunteers who can spend two hours a week talking to our residents, reading to them or helping them with their phones. No experience needed, but patience is a must. Write to the manager, Ms Helen Ward.'],
    task:'Write an email to Ms Ward. Apply to be a volunteer and ask for the information you need.', pts:['why you are writing','why you would be suitable','what you could do with the residents','two polite questions']}],
  2:[
   {type:'letterP', t:'Falling out with a friend', task:'Your friend Jamie has written to you: “I\'ve fallen out with my best friend over something silly and we haven\'t spoken for two weeks. I miss her, but why should I be the first to say sorry?” Write a letter to Jamie giving your opinion and advice, and describe a similar situation you have been in.', pts:['react to the news','your opinion: who should make the first move?','a similar story of your own','practical advice']},
   {type:'narrative', t:'I was wrong about you', task:'Write a story for an international students\' magazine about a time when your first impression of someone turned out to be completely wrong.', pts:['where and when you met','the first impression','the moment that changed your mind','what you learnt']},
   {type:'essay', t:'Friends or family?', task:'“Teenagers are influenced more by their friends than by their family.” Write a composition discussing this statement. Give reasons for your opinion and include examples from your own knowledge or experience.', pts:['introduce the question','the influence of friends','the influence of the family','your conclusion']}]},
 education:{
  1:[
   {type:'letterF', t:'The end of school trips?', input:['NOTICE TO ALL STUDENTS','From next September the school will no longer organise trips that last longer than one day. Longer trips are expensive, and students miss too many lessons. Comments may be sent to the head teacher, Mr Peter Hall, by Friday.'],
    task:'Write a letter to Mr Hall. Respond to both reasons in the notice and suggest an alternative.', pts:['why you are writing','respond to the point about money','respond to the point about missed lessons','suggest an alternative']},
   {type:'article', t:'Exams or projects?', input:['“One bad morning should not decide a student\'s future. Exams measure memory and nerves, not knowledge. Projects show what a young person can really do.” (Dr Lena Ford, education expert)'],
    task:'Write an article for an international student magazine in which you respond to Dr Ford\'s opinion.', pts:['a title and a lively introduction','what is right about her opinion','what she may have overlooked','a clear conclusion']},
   {type:'report', t:'The school library', input:['Survey of 120 students','• use the library every week: 18%  • once a month: 34%  • never: 48%','Reasons for not using it: closes too early (52 students) · nowhere to work in a group (41) · books are out of date (27)'],
    task:'The student council has asked you to write a report on how the school library is used. Present the results of the survey and make recommendations.', pts:['the aim of the report and where the data comes from','how often students use the library','the main reasons for staying away','two recommendations']}],
  2:[
   {type:'letterP', t:'A year abroad', task:'Your friend Sam has been offered a school year in Canada and writes: “Everyone says I\'d be mad to say no, but I\'m terrified of missing out on everything at home. What do you think?” Write a letter to Sam. Give your opinion, say what you would do, and suggest how Sam could stay in touch with friends.', pts:['react to the news','what you would do and why','deal with Sam\'s fear','ideas for staying in touch']},
   {type:'descriptive', t:'A lesson I will never forget', task:'Write a composition describing a lesson, a teacher or a place at school that you will always remember. Make your reader see it, and explain why it matters to you.', pts:['set the scene','what you could see, hear or smell','the people and what they did','why you still remember it']},
   {type:'essay', t:'Choosing your own subjects', task:'“From the age of fourteen, students should be free to choose all their school subjects.” Write a composition discussing this statement. Give reasons and examples.', pts:['introduce the question','arguments for','arguments against','your conclusion']}]},
 daily:{
  1:[
   {type:'letterF', t:'The last bus', input:['CITYBUS – SERVICE CHANGE','From 1 February the last number 28 bus will leave the city centre at 8.30 p.m. instead of 10.45 p.m. Few passengers use the late buses. We apologise for any inconvenience.'],
    task:'Write a letter to the manager of the bus company. Explain how the change affects you and other passengers, and ask the company to reconsider.', pts:['why you are writing','how the change affects you','respond to the company\'s reason','what you would like them to do']},
   {type:'letterF', t:'Park or car park?', input:['The council is planning to turn the small park in Mill Street into a car park with 60 spaces. “Shops in the centre are losing customers because people cannot park,” says councillor Ann Brook. Residents can send their views to the council by email.'],
    task:'Write an email to the council giving your opinion of the plan.', pts:['why you are writing','what the park is used for','respond to the point about the shops','suggest another solution']},
   {type:'article', t:'A week without social media', input:['READERS\' CHALLENGE: Could you live without social media for a week? Try it and tell us what you did instead, what you missed, and whether you would recommend it. The best articles will be printed in our March issue.'],
    task:'Write an article for the magazine about your experience (real or imagined).', pts:['a title and an opening that catches the reader\'s attention','what you did instead','what you missed','would you recommend it?']}],
  2:[
   {type:'letterP', t:'A guest from Ireland', task:'Your Irish friend Aoife is going to live with your family for a month and has asked what an ordinary week is like in your home. Write a letter to Aoife. Describe your daily routine, warn her about two things that may surprise her, and suggest what you could do together at the weekend.', pts:['say how you feel about the visit','describe an ordinary week','two surprises (food, rules, habits …)','plans for a weekend']},
   {type:'narrative', t:'Everything went wrong', task:'Write a story about a day when everything went wrong but which ended better than you expected.', pts:['how the day began','the first problem','how things got worse','the unexpected ending']},
   {type:'descriptive', t:'My favourite corner', task:'Write a composition describing the place where you go to relax. It can be a room, a street, a park or a café. Explain what makes it special to you.', pts:['where it is and how you found it','what it looks, sounds and smells like','what you do there','why it is special']}]},
 work:{
  1:[
   {type:'letterF', t:'A summer job at the festival', input:['RIVERSIDE FESTIVAL is looking for young assistants (16+) from 2 to 11 July. You will welcome visitors, answer questions in English and help backstage. You should be reliable, friendly and calm under pressure. Write to Mr Daniel Marsh and tell us why we should choose you.'],
    task:'Write a letter of application to Mr Marsh. Respond to the requirements in the advertisement and ask for the information you need.', pts:['which job you are applying for and why','show that you are reliable and can use English','give an example of staying calm under pressure','two polite questions (pay, hours, accommodation …)']},
   {type:'report', t:'Part-time jobs at our school', input:['Survey of 150 students (aged 16–18)','• have a regular part-time job: 24%  • work only in the holidays: 41%  • have never worked: 35%','Reasons for working: to save money (58 students) · to gain experience (27) · to help the family (12)','Problems mentioned: too tired for homework (39) · no time for friends (31)'],
    task:'The head teacher has asked you to write a report on students and part-time work. Present the results of the survey and make recommendations.', pts:['the aim of the report and where the data comes from','how many students work, and when','the reasons for working and the problems','two recommendations']},
   {type:'article', t:'Do we still need offices?', input:['“People who work from home are lazier, lonelier and less creative. Good ideas are born at the coffee machine, not on a screen.” (Victor Lane, company director)'],
    task:'Write an article for an English-language magazine in which you respond to Mr Lane\'s opinion.', pts:['a title and a lively introduction','what is right about his opinion','what he may have overlooked','a clear conclusion']}],
  2:[
   {type:'letterP', t:'Two job offers', task:'Your friend Robin has written to you: “I\'ve been offered two summer jobs: one is well paid but boring (packing boxes in a warehouse), the other is in an animal shelter, and they pay next to nothing. I have to decide by Friday!” Write a letter to Robin. Give your opinion, tell Robin about a job you or someone in your family has had, and suggest how to make the decision.', pts:['react to the news','your opinion and the reasons for it','a story about a job','how to decide by Friday']},
   {type:'descriptive', t:'Someone who loves their job', task:'Write a composition describing a person you know, or have seen at work, who clearly loves what they do. Describe the person, the place and the work, and explain what we can learn from them.', pts:['who the person is and where they work','what you can see, hear or smell there','how they do their job','what we can learn from them']},
   {type:'essay', t:'Money isn\'t everything', task:'“It is better to have a job you love than a job that pays well.” Write a composition discussing this statement. Give reasons for your opinion and include examples from your own knowledge or experience.', pts:['introduce the question','why loving your job matters','why money matters too','your conclusion']}]},
 arts:{
  1:[
   {type:'article', t:'An exhibition worth seeing', input:['READERS\' PAGES: Have you been to an exhibition recently? It can be about art, science, history or something completely crazy. Tell our readers what is on display, choose the one exhibit that impressed you most, and explain who should go and see it.'], task:'Write an article for the students\' magazine, following the instructions in the announcement. The exhibition can be real or imagined.', pts:['a title and an opening that catches the reader\'s attention','what the exhibition is about','one exhibit and why it impressed you','who should go and see it']},
   {type:'letterF', t:'A tour that went wrong', input:['CITY WALKS: a three-hour tour in a small group, with an experienced English-speaking guide. See the castle, the old theatre and the artists\' quarter. Entrance fees included!','Your notes: 34 people · the guide admitted it was her first day · the castle was closed · we were told to pay for the theatre ourselves'], task:'Write a letter of complaint to the manager of City Walks. Compare the advertisement with your experience, report what you were told and say what you expect.', pts:['why you are writing','what was promised and what happened','what the guide said (reported speech)','what you expect the company to do']},
   {type:'letterF', t:'Close the old theatre?', input:['“The old theatre costs the town a fortune, and it is half empty every night. Young people never go there. Let us turn it into a shopping centre that everybody can use.” (a letter in the local newspaper)'], task:'Write a letter to the editor of the newspaper. Respond to the points made in the letter and give your own views.', pts:['why you are writing','respond to the point about money','respond to the point about young people','suggest how the theatre could attract more visitors']}],
  2:[
   {type:'letterP', t:'Three days in your country', task:'Your Scottish friend Isla has written to you: “We\'ll have just three days in Hungary in July. My brother hates museums, I hate crowds, and Mum wants culture. Help!” Write a letter to Isla. Suggest a programme that suits all three of them, warn them about one thing, and tell her about a trip of your own that went wrong or surprisingly well.', pts:['react to the news','a programme for all three','one warning','a story about a trip of your own']},
   {type:'narrative', t:'The wrong train', task:'Write a story for an international students\' magazine that begins with the words: “It was only when the train started to move that I read the sign on the platform.”', pts:['where you were going and why','the moment you noticed','who helped you or what you found','how it ended']},
   {type:'essay', t:'Should culture be free?', task:'“Museums and theatres should be free for everyone under twenty-one.” Write a composition discussing this statement. Give reasons for your opinion and include examples from your own knowledge or experience.', pts:['introduce the question','arguments for free tickets','arguments against, and who would pay','your conclusion']}]}
};
const W_TYPES = {
 letterF:{n:'Formal letter / email', reg:'formal', for:[1],
  org:['Dear Sir or Madam / Dear Mr Hall','Reason for writing + your view in one sentence','One paragraph for each point in the input text: report it, respond to it, support your view','What you suggest or expect','Yours faithfully (no name) / Yours sincerely (name)'],
  lang:['No contractions: I am, do not, it is','Passive and indirect questions: It has been suggested that … / I would be grateful if you could tell me whether …','Report the opinion in your own words – never copy whole sentences from the input text'],
  use:['I am writing in response to …','While I understand that …, I feel that …','It should not be forgotten that …','I would therefore suggest that …']},
 article:{n:'Article', reg:'semi-formal', for:[1],
  org:['A title that makes people want to read on','Opening: a question, a surprising fact or a short scene','2–3 paragraphs, one main idea in each','An ending the reader remembers'],
  lang:['Speak to the reader: Have you ever …?','Mix long and short sentences','Contrast two people, places or situations','No Dear …, no Yours …'],
  use:['Imagine waking up one morning to find …','What few people realise is that …','Surprisingly enough, …','So, next time you …, remember that …']},
 report:{n:'Report', reg:'formal', for:[1],
  org:['A factual title, short headings are welcome','Introduction: aim and source of the information','Findings: the most important results, grouped','Conclusion and recommendations'],
  lang:['Impersonal: It was found that … rather than I found that …','Numbers in words: almost half, just under a fifth, the vast majority','No emotional words, no jokes'],
  use:['The aim of this report is to …','According to the survey, …','The main reason given was …','It is recommended that the school extend …']},
 letterP:{n:'Personal letter / email', reg:'informal', for:[2],
  org:['Hi Sam, / Dear Aoife,','React to the friend\'s news','2–3 paragraphs: one content point in each, with a small story or example','A warm ending: a question or a plan','Love, / All the best, / Take care,'],
  lang:['Contractions, question tags and direct questions are fine: You will come, won\'t you?','Idioms and phrasal verbs make it sound natural','No text-message spelling (u, gonna), no slang the examiner has to guess'],
  use:['It was great to hear from you!','If I were in your shoes, I\'d …','To be honest, …','Anyway, I\'d better stop here. Drop me a line!']},
 narrative:{n:'Story (narrative composition)', reg:'semi-formal', for:[2],
  org:['A title','Set the scene: who, where, when','The problem grows – one step per paragraph','The turning point','The ending and what it meant'],
  lang:['Past simple for the events, past continuous for the background, past perfect for what came before','Inversion for drama: Never had I seen …','A little direct speech, correctly punctuated','Strong verbs: whispered, rushed, grabbed'],
  use:['It all began when …','Little did I know that …','Before I could say a word, …','Looking back, I wish I had …']},
 descriptive:{n:'Description (descriptive composition)', reg:'semi-formal', for:[2],
  org:['A title','First impression','Details in a clear order: from outside to inside, from general to small','What people do there / what the person does','Why it matters to you'],
  lang:['Use more than your eyes: sounds, smells, touch','as if / as though: It looked as if nobody had been there for years','Precise adjectives instead of nice and beautiful'],
  use:['The first thing you notice is …','What strikes me most is …','It is as if time had stopped …','There is something about … that makes me feel …']},
 essay:{n:'Discussion (essay)', reg:'neutral to formal', for:[2],
  org:['A title','Introduction: why the question matters + your main idea','One paragraph per argument: idea → reason → example','The other side, and your answer to it','Conclusion: your view in new words'],
  lang:['Avoid slang and exclamation marks','Join ideas: which, whose, although, despite','Be careful with always, never, everybody'],
  use:['It is often argued that …','One of the main reasons why …','Those who disagree point out that … Even so, …','All things considered, …']}
};
/* revision checklist: the four marking criteria (4 marks each) */
const W_CHECK = [
 ['Task fulfilment',['I have answered the question that was asked','I have covered every content point','__LEN__']],
 ['Structure',['Clear opening, separate paragraphs, clear ending','Each paragraph has one main idea','At least four different linking words']],
 ['Vocabulary',['__REG__','I have replaced good, bad, nice and very with better words','I have checked the spelling']],
 ['Grammar',['At least three complex structures (conditional, wish, passive, relative clause, inversion …)','Sentences of different lengths','I have checked tenses, articles and third person -s']]
];
const W_LINKERS = ['however','nevertheless','moreover','furthermore','in addition','therefore','as a result','consequently','on the other hand','on the contrary','in contrast','by contrast','for example','for instance','although','even though','despite','in spite of','whereas','while','first of all','finally','in conclusion','to sum up','anyway','besides','what is more',"what's more",'still','even so','having said that','that is why',"that's why",'because of','due to','not only','meanwhile','eventually','in the end','all in all','on top of that','since','so that','unless'];
const W_STRUCT = [
 ['conditional',/\b(if|unless|provided|supposing)\b[^.!?]*\b(would|could|might|will|'d|'ll)\b|\b(would|could|might|will)\b[^.!?]*\b(if|unless|provided)\b/i],
 ['wish / if only',/\b(wish|wishes|wished|if only|would rather|'d rather|high time)\b/i],
 ['passive',/\b(is|are|was|were|been|being|be)\s+(\w+ly\s+)?(\w{3,}ed|made|done|given|taken|told|seen|held|kept|built|taught|brought|sent|found|known|written|chosen|shown|spent)\b/i],
 ['relative clause',/,\s*(which|who|whose|where)\b|\b(people|person|someone|those|friend|place|thing|way|day|moment)\s+(who|which|whose|where|that|when)\b/i],
 ['inversion / emphasis',/\b(never|rarely|seldom|little|hardly|only then|not only|no sooner)\s+(have|has|had|did|do|does|was|were|is|are|will|can|could)\s+\w+|\bwhat (i|we|you|people|surprised|strikes)\b[^.!?]*\b(is|was)\b/i],
 ['past modal',/\b(should|could|might|must|would|may)(n't| not)?\s+have\s+\w+/i]
];
const W_PLAIN = {good:'excellent, worthwhile, valuable', bad:'dreadful, harmful, disappointing', nice:'delightful, charming, considerate', big:'considerable, enormous', very:'extremely, remarkably – or a stronger adjective', things:'say what exactly', thing:'say what exactly', 'a lot of':'countless, a great deal of', important:'crucial, essential, vital', 'i think':'in my view, I am convinced that, as I see it', get:'receive, become, obtain', interesting:'fascinating, thought-provoking'};
const wWords = s => (String(s).match(/\S+/g) || []).filter(w => /[A-Za-zÀ-ž0-9]/.test(w)).length;
const wParas = s => String(s).split(/\n+/).filter(p => wWords(p) > 0).length;
/* what the app can see by itself: length, paragraphs, linkers, structures, register, plain words */
function wAnalyse(txt, part){
  const low = ' ' + String(txt).toLowerCase().replace(/[’‘`]/g, "'").replace(/\s+/g, ' ') + ' ', words = wWords(txt), [min, max] = W_LIMIT[part];
  const has = w => new RegExp("(^|[^a-z'])" + w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + "(?![a-z'])", 'g');
  const count = w => (low.match(has(w)) || []).length;
  const contr = [...new Set(low.match(/\b(?:i'm|i'd|i'll|i've|you're|you've|you'll|you'd|we're|we've|we'll|we'd|they're|they've|they'll|they'd|he'll|she'll|he'd|she'd|it's|that's|there's|what's|let's|\w+n't)\b/g) || [])];
  const slang = [...new Set(low.match(/\b(?:gonna|wanna|gotta|lol|omg|btw|thx|pls|cuz|kinda|dunno)\b| u (?=\w)/g) || [])].map(x => x.trim());
  return {words, paras:wParas(txt), state:words === 0 ? 'none' : words < min * .5 || words > max * 1.5 ? 'far' : words < min ? 'under' : words > max ? 'over' : 'ok',
    linkers:W_LINKERS.filter(w => count(w)), structs:W_STRUCT.filter(([, re]) => re.test(low)).map(x => x[0]),
    contr, slang, plain:Object.keys(W_PLAIN).map(w => [w, count(w)]).filter(([w, n]) => n >= (/^(get|important|interesting|i think|a lot of)$/.test(w) ? 3 : 2))};
}

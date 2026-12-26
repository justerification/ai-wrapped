// An invented person, for trying the page out. Every name and number here is made up.
const DAYS = '100110010011101101100111011010011110110222222222222222222201101110110011101010111011010011001000100101001000010';
const HOURS = [4,1,0,0,2,31,88,140,96,70,64,41,22,38,52,60,47,33,20,28,36,30,17,9];
const WRAPPED = {
  title: 'My AI Wrapped', name: 'Robin Vale', palette: 'harbour',
  cards: [
    {id: 'cover', kind: 'cover', bg: 'paper', top: ['Robin Vale\nLeeds', 'Since\nSeptember 2026'], words: ['my AI', 'wrapped'], cast: ['sprout','kettle','snail','cactus','fish','toaster','mushroom','rocket'], line: 'My autumn with Claude'},
    {id: 'days', kind: 'days', bg: 'sun', top: ['Every day\nsince 1 Sept', 'One dot\neach'], text: 'I talked to Claude on [68] of 111 days.', days: DAYS, note: 'The orange ones are my longest run, 19 days in a row.'},
    {id: 'months', kind: 'months', bg: 'leaf', top: ['Messages on\na normal day', 'September to\nDecember'], text: 'I went from 22 messages a day to *[64].* Then I slowed to 39.', months: [['Sep',22],['Oct',48],['Nov',64],['Dec',39]], brick: 4, note: 'Each brick is 4 messages. A typical one is 24 words.'},
    {id: 'time', kind: 'question', bg: 'sky', word: 'my time', top: 'Since\n1 September', ask: 'What did I spend the most hours on?', options: ['Spreadsheets','Class slides','Letters home','Lesson plans'], answer: 3, who: 'paper', title: 'Lesson plans', text: 'About a third of my hours. Letters home came second.', bars: [['Lesson plans',34,'34%'],['Letters home',26,'26%'],['Class slides',14,'14%'],['Spreadsheets',11,'11%']], bar: 'sun'},
    {id: 'made', kind: 'things', bg: 'rose', top: ['Since\n1 September', 'Three of my\nfavourites'], word: 'what I made', things: [['toaster','Pizza fractions','a maths lesson'],['easel','Rivers','slides for assembly'],['letter','Farm trip','a letter home']]},
    {id: 'hours', kind: 'question', bg: 'grape', word: 'my hours', top: 'Since\n1 September', ask: 'When do I send the most messages?', options: ['7am to 8am','Noon to 1pm','4pm to 5pm','9pm to 10pm'], answer: 0, who: 'sun', title: '7am to 8am', text: 'I ask before breakfast. After 11pm, almost nothing.', hours: HOURS},
    {id: 'worked', kind: 'race', bg: 'paper', box: 'sun', top: ['Since\n1 September', 'Time\nworked'], text: 'Claude worked [214] hours. I was there for 137.', lanes: [['robot','Claude',214],['mug','Me',137]], note: 'When helpers worked side by side, I counted each one.'},
    {id: 'night', kind: 'night', bg: 'grape', box: 'sun', top: ['17 November', '10pm\nto 5am'], text: 'I went quiet for 7 hours. Claude did [9] hours of work.', who: 'cat', walker: 'robot', note: 'It had helpers, so more than one was working at a time.'},
    {id: 'words', kind: 'question', bg: 'sun', word: 'my words', top: 'Since\n1 September', ask: 'What did I type word for word the most?', options: ['make it smaller','yes please','start again','why'], answer: 0, who: 'parrot', title: '“make it smaller”', text: 'I typed it 14 times. In 12 of them I meant the words on the screen.', bars: [['make it smaller',14],['yes please',11],['why',9],['start again',4]], bar: 'sky'},
    {id: 'style', kind: 'question', bg: 'rose', word: 'my style', top: 'Since\n1 September', ask: 'What kind of prompter am I?', options: ['The planner, who writes it all down first','The boss, who gives one order and leaves','The detective, who checks and asks why','The sculptor, who shapes it bit by bit'], answer: 2, title: 'The detective', text: 'Nearly half of my messages are questions. I want to see the proof before I say yes.', type: 'detective', note: 'These eight kinds are for fun, not from a study.', hold: 6200},
    {id: 'better', kind: 'better', bg: 'leaf', top: ['For 2027', 'One thing\nto work on'], word: ['what I can', 'do better'], title: 'Say what a good one looks like', text: 'In 4 of 10 conversations I read again, I said what I wanted only after seeing the first try.', form: ['My first message next year:', 'This is for ____. It is good when ____.']},
    {id: 'picture', kind: 'picture', bg: 'sun', words: ['My AI','Wrapped'], side: 'Robin Vale\nautumn 2026', tiles: [
      {bg: 'sun', big: '68', text: 'of 111 days with Claude', days: DAYS},
      {bg: 'clay', big: '214', text: 'hours Claude worked for me', who: 'robot'},
      {bg: 'grape', big: '7am', text: 'my busiest hour', hours: HOURS},
      {bg: 'sky', first: 'I prompt like a', big: 'detective', text: '', who: 'lens'},
      {bg: 'paper', big: '29', text: 'lesson plans', cast: ['toaster','easel','letter','book']}]},
  ],
};

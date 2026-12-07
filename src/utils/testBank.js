/**
 * testBank.js
 * Free Employability Test generator.
 *  - 30 questions = 5 Communication English + 5 General Awareness + 10 Interview Skills + 10 Aptitude (program related)
 *  - Banking & Finance (BFSI-01): questions come from the bundled bank below.
 *  - Other dashboards: General Awareness + Aptitude are fetched live from the free Open Trivia DB API
 *    (opentdb.com) and fall back to the bundled bank if the API is unreachable.
 *  - Each bank item: [text, [A, B, C, D], correctIndex]
 */

export const TEST_SECTIONS = [
  { key: 'communication', label: 'Communication English', count: 5 },
  { key: 'awareness', label: 'General Awareness', count: 5 },
  { key: 'interview', label: 'Interview Skills', count: 10 },
  { key: 'aptitude', label: 'Aptitude (Program Related)', count: 10 },
];
export const TEST_TOTAL_QUESTIONS = 30;
export const TEST_DURATION_MIN = 30;

const COMMUNICATION = [
  ['Choose the correct sentence.', ["She don't like coffee.", "She doesn't like coffee.", 'She not like coffee.', "She didn't likes coffee."], 1],
  ['Select the synonym of "Brief".', ['Lengthy', 'Short', 'Heavy', 'Wide'], 1],
  ['Fill in the blank: He has been working here ___ 2019.', ['for', 'since', 'from', 'during'], 1],
  ['Choose the correctly spelled word.', ['Recieve', 'Receive', 'Receeve', 'Receve'], 1],
  ['Identify the antonym of "Expand".', ['Increase', 'Contract', 'Grow', 'Extend'], 1],
  ['Fill in the blank: Neither the manager nor the employees ___ present.', ['was', 'were', 'is', 'has been'], 1],
  ['Which is the most professional way to start an email to a customer?', ['Hey!', 'Dear Mr. Sharma,', 'Yo Sharma,', 'Sharma bro,'], 1],
  ['Choose the correct preposition: She is good ___ mathematics.', ['in', 'at', 'on', 'with'], 1],
  ['"I look forward to hearing from you." This sentence is typically used to:', ['Close a formal letter', 'Start a complaint', 'Refuse an offer', 'Introduce yourself'], 0],
  ['Pick the correct plural of "Criterion".', ['Criterions', 'Criteria', 'Criteriae', 'Criterias'], 1],
  ['Choose the correct form: If I ___ you, I would accept the offer.', ['was', 'were', 'am', 'be'], 1],
  ['Which word is a noun?', ['Quickly', 'Happiness', 'Beautiful', 'Run'], 1],
  ['Select the sentence in passive voice.', ['The team completed the project.', 'The project was completed by the team.', 'The team is completing the project.', 'The team will complete the project.'], 1],
  ['The idiom "break the ice" means:', ['Start a conversation in a social situation', 'Break something cold', 'End a meeting', 'Get angry'], 0],
  ['Choose the correct article: He is ___ honest man.', ['a', 'an', 'the', 'no article'], 1],
];

const AWARENESS = [
  ['Who is the Head of State of India?', ['Prime Minister', 'President', 'Chief Justice', 'Speaker of Lok Sabha'], 1],
  ['Which institution regulates banks in India?', ['SEBI', 'RBI', 'IRDAI', 'NABARD'], 1],
  ['What is the capital of Karnataka?', ['Mysuru', 'Mangaluru', 'Bengaluru', 'Hubballi'], 2],
  ['UPI stands for:', ['Unified Payments Interface', 'Universal Payment Index', 'United Payment Interchange', 'Unique Pay ID'], 0],
  ['Which is the national currency of India?', ['Dollar', 'Rupee', 'Dinar', 'Taka'], 1],
  ['GST stands for:', ['General Sales Tax', 'Goods and Services Tax', 'Government Service Tax', 'Gross Sales Total'], 1],
  ['Which planet is known as the Red Planet?', ['Venus', 'Mars', 'Jupiter', 'Saturn'], 1],
  ['In which year did India gain independence?', ['1942', '1947', '1950', '1952'], 1],
  ['The Reserve Bank of India was established in:', ['1935', '1947', '1949', '1969'], 0],
  ['What does "KYC" stand for in banking?', ['Know Your Customer', 'Keep Your Cash', 'Key Yield Capital', 'Know Your Credit'], 0],
  ['Who wrote the Indian national anthem?', ['Bankim Chandra Chatterjee', 'Rabindranath Tagore', 'Sarojini Naidu', 'Subramania Bharati'], 1],
  ['Which is the largest state of India by area?', ['Madhya Pradesh', 'Maharashtra', 'Rajasthan', 'Uttar Pradesh'], 2],
  ['What is the full form of "AI"?', ['Automatic Interface', 'Artificial Intelligence', 'Applied Internet', 'Advanced Input'], 1],
  ['Which day is celebrated as Republic Day in India?', ['15 August', '26 January', '2 October', '14 November'], 1],
  ['Which of these is a digital payment app?', ['Excel', 'PhonePe', 'Photoshop', 'Chrome'], 1],
];

const INTERVIEW = [
  ['An interviewer asks "Tell me about yourself." The best approach is to:', ['Recite your life story from childhood', 'Give a short summary of education, skills and goals relevant to the job', 'Say "nothing special"', 'Ask the interviewer to read your resume'], 1],
  ['You do not know the answer to a technical question. You should:', ['Make up an answer confidently', 'Stay silent', 'Honestly say you are unsure and explain how you would find the answer', 'Change the subject'], 2],
  ['The best way to answer "What is your weakness?" is to:', ['Say you have none', 'Mention a real weakness and the steps you are taking to improve it', 'Mention a serious unrelated flaw', 'Blame past colleagues'], 1],
  ['Before an interview you should:', ['Research the company and role', 'Arrive exactly at start time without preparation', 'Not carry documents', 'Skip reading the job description'], 0],
  ['Appropriate body language in an interview includes:', ['Slouching', 'Eye contact and a confident posture', 'Checking your phone', 'Crossing arms tightly'], 1],
  ['When asked about a gap in your resume you should:', ['Lie about it', 'Explain honestly and show what you learned or did during that time', 'Get defensive', 'Refuse to answer'], 1],
  ['The STAR method for answering behavioural questions stands for:', ['Situation, Task, Action, Result', 'Skill, Training, Ability, Role', 'Start, Think, Answer, Review', 'Speak, Talk, Argue, React'], 0],
  ['Which attire is generally best for a banking interview?', ['Casual beach wear', 'Formal business attire', 'Party wear', 'Sports jersey'], 1],
  ['At the end of the interview, a good candidate typically:', ['Leaves without a word', 'Asks thoughtful questions and thanks the interviewer', 'Asks only about holidays', 'Negotiates salary immediately'], 1],
  ['If you are late due to unavoidable traffic you should:', ['Not inform anyone', 'Inform the interviewer early and apologise politely', 'Skip the interview', 'Blame the interviewer'], 1],
  ['"Why should we hire you?" is best answered by:', ['Highlighting how your skills match the role and add value', 'Saying you need money', 'Saying you are better than everyone', 'Staying silent'], 0],
  ['Handling a rude customer in a banking role requires:', ['Arguing back', 'Staying calm, listening and resolving the issue politely', 'Ignoring the customer', 'Hanging up'], 1],
  ['What is the best response to "Where do you see yourself in 5 years?"', ['No idea', 'A realistic growth path aligned with the company', "In the interviewer's chair tomorrow", 'Working at a competitor'], 1],
  ['You should discuss salary expectations:', ['Never', 'When asked or at the appropriate stage, based on market research', 'Before saying your name', 'By demanding the highest number'], 1],
  ['A good way to show teamwork in an interview is to:', ['Take full credit for team results', 'Give a specific example of collaborating to achieve a goal', 'Say you prefer working alone always', 'Criticise teammates'], 1],
  ['A good thank-you email after an interview should be:', ['Short, polite and error-free', 'Very long', 'Full of emojis', 'Full of complaints'], 0],
  ['Active listening during an interview means:', ['Interrupting often', 'Paying full attention and responding to what is asked', 'Looking elsewhere', 'Ignoring the question'], 1],
  ['If you receive an unexpected question you should:', ['Panic', 'Take a moment to think and answer calmly', 'Walk out', 'Refuse'], 1],
];

const APT_GENERAL = [
  ['What is 15% of 200?', ['20', '25', '30', '35'], 2],
  ['A train travels 120 km in 2 hours. Its speed is:', ['40 km/h', '50 km/h', '60 km/h', '70 km/h'], 2],
  ['Find the next number: 2, 4, 8, 16, ?', ['24', '30', '32', '64'], 2],
  ['If 5 pens cost ₹50, what is the cost of 8 pens?', ['₹60', '₹70', '₹80', '₹90'], 2],
  ['What is the average of 10, 20, 30, 40 and 50?', ['25', '30', '35', '40'], 1],
  ['A shopkeeper buys an item for ₹200 and sells it for ₹250. The profit percent is:', ['20%', '25%', '30%', '50%'], 1],
  ['Simple interest on ₹10,000 at 5% per annum for 2 years is:', ['₹500', '₹1,000', '₹1,500', '₹2,000'], 1],
  ['Find the odd one out: 3, 5, 7, 9, 11', ['3', '5', '9', '11'], 2],
  ['If the ratio of boys to girls is 3:2 and there are 30 students, how many girls are there?', ['10', '12', '15', '18'], 1],
  ['What is the square root of 144?', ['10', '11', '12', '14'], 2],
  ['A, B, C stand in a row. A is left of B and C is right of B. Who is in the middle?', ['A', 'B', 'C', 'Cannot say'], 1],
  ['If 20% of a number is 40, the number is:', ['100', '150', '200', '250'], 2],
];

// Program-related aptitude per dashboard
const APT_BY_DASH = {
  'BFSI-01': [
    ['A fixed deposit of ₹50,000 earns 6% simple interest per year. Interest after 1 year is:', ['₹2,000', '₹2,500', '₹3,000', '₹3,500'], 2],
    ['Which of these is a "liability" for a bank?', ['Loans given to customers', 'Customer deposits', 'Cash in vault', 'Investments'], 1],
    ['EMI stands for:', ['Equated Monthly Instalment', 'Estimated Monthly Income', 'Extra Monthly Interest', 'Equal Money Index'], 0],
    ['Which account usually pays no or very low interest and is meant for daily business transactions?', ['Fixed Deposit', 'Current Account', 'Recurring Deposit', 'Bond'], 1],
    ["CIBIL score is used to check a customer's:", ['Age', 'Creditworthiness', 'Address', 'Nationality'], 1],
    ['A loan of ₹1,00,000 at 10% simple interest for 3 years. Total interest payable is:', ['₹20,000', '₹25,000', '₹30,000', '₹35,000'], 2],
    ['NEFT is used for:', ['Electronic fund transfer between banks', 'Cash withdrawal', 'Printing passbooks', 'Share trading'], 0],
    ['Which document is widely accepted as primary identity / address proof for KYC?', ['Library card', 'Aadhaar card', 'School bag', 'Train ticket'], 1],
    ['Interest earned on principal plus accumulated interest is called:', ['Simple interest', 'Compound interest', 'Flat interest', 'Discount'], 1],
    ['Insurance premium is:', ['Amount paid periodically to keep the policy active', 'Amount refunded by the insurer', 'A tax on income', 'A bank charge for loans only'], 0],
  ],
  'APTM-02': [
    ['Which tool is commonly used to analyse data in rows and columns?', ['Spreadsheet', 'Paintbrush', 'Notepad', 'Calculator only'], 0],
    ['A project takes 90 working days. If 30 days are completed, what percent is complete?', ['25%', '30%', '33.3%', '40%'], 2],
    ['Which is the best way to prioritise tasks?', ['Randomly', 'By urgency and importance', 'Alphabetically', 'By length of task name'], 1],
    ['Which of these is a soft skill?', ['Communication', 'Machine model number', 'Operating system', 'File size'], 0],
    ['An internship offers ₹6,000 per month. Total for 3 months is:', ['₹12,000', '₹15,000', '₹18,000', '₹20,000'], 2],
    ['What does "KPI" stand for?', ['Key Performance Indicator', 'Known Process Input', 'Key Product Index', 'Keyboard Priority Item'], 0],
    ['Which file format is best for a resume sent to employers?', ['PDF', 'MP3', 'EXE', 'MOV'], 0],
    ['If a task takes 2 people 6 days, how many days will 4 people take (same rate)?', ['2', '3', '4', '12'], 1],
    ['Which is the best-known professional networking platform?', ['LinkedIn', 'Snapchat', 'Pinterest', 'Spotify'], 0],
    ['Time management means:', ['Planning how to use time effectively', 'Working without breaks', 'Avoiding deadlines', 'Doing tasks at random'], 0],
  ],
  'ITTM-03': [
    ['Which of these is a programming language?', ['Python', 'HTTP', 'JPEG', 'USB'], 0],
    ['What does CPU stand for?', ['Central Processing Unit', 'Computer Power Unit', 'Core Program Utility', 'Central Program Update'], 0],
    ['Binary number 101 equals decimal:', ['3', '4', '5', '6'], 2],
    ['Which data structure uses FIFO order?', ['Stack', 'Queue', 'Tree', 'Graph'], 1],
    ['SQL is used to:', ['Manage and query databases', 'Edit photos', 'Design logos', 'Play videos'], 0],
    ['Which is a version control system?', ['Git', 'Chrome', 'Excel', 'Zoom'], 0],
    ['What does "API" stand for?', ['Application Programming Interface', 'Applied Program Input', 'Automatic Page Index', 'Advanced Process Integration'], 0],
    ['Which of these stores data persistently?', ['RAM', 'Hard disk / SSD', 'CPU cache', 'Register'], 1],
    ['In Python, which symbol starts a single-line comment?', ['//', '#', '/*', '--'], 1],
    ['Which cloud model provides virtual machines on demand?', ['IaaS', 'FTP', 'HTML', 'LAN'], 0],
  ],
  'AFTT-04': [
    ['The accounting equation is:', ['Assets = Liabilities + Equity', 'Assets = Income − Expenses', 'Equity = Assets + Liabilities', 'Liabilities = Assets + Equity'], 0],
    ['Which is a current asset?', ['Building', 'Cash', 'Machinery', 'Goodwill'], 1],
    ['A debit entry increases which type of account?', ['Assets', 'Liabilities', 'Capital', 'Revenue'], 0],
    ['GST is levied on:', ['Supply of goods and services', 'Only imports', 'Only income', 'Only gold'], 0],
    ['Gross Profit =', ['Sales − Cost of Goods Sold', 'Sales + Expenses', 'Assets − Liabilities', 'Net Profit + Tax'], 0],
    ['TDS stands for:', ['Tax Deducted at Source', 'Total Debit Sheet', 'Tax Deposit Statement', 'Trade Debt Schedule'], 0],
    ['Which software is widely used for accounting in India?', ['Tally', 'Premiere', 'Blender', 'AutoCAD'], 0],
    ['A trial balance is prepared to check:', ['Arithmetical accuracy of ledgers', 'Employee attendance', 'Market share', 'Tax rate'], 0],
    ['Depreciation is:', ['Reduction in the value of an asset over time', 'Increase in cash', 'A type of tax', 'Sale of goods'], 0],
    ['Purchases ₹80,000, closing stock ₹20,000, opening stock nil. Cost of goods sold is:', ['₹60,000', '₹80,000', '₹1,00,000', '₹20,000'], 0],
  ],
  'OEPS-05': [
    ['Which document is generally required to travel abroad?', ['Passport', 'Library card', 'Ration card only', 'Gym membership'], 0],
    ['IELTS tests your skills in:', ['English language', 'Mathematics', 'Coding', 'Drawing'], 0],
    ['The currency of Japan is:', ['Yen', 'Yuan', 'Won', 'Dollar'], 0],
    ['The currency of Germany is:', ['Euro', 'Pound', 'Franc', 'Krone'], 0],
    ['Dubai is located in which country?', ['UAE', 'Saudi Arabia', 'Qatar', 'Oman'], 0],
    ['If 1 USD = ₹80, how many rupees equal 5 USD?', ['₹300', '₹350', '₹400', '₹450'], 2],
    ['A visa is:', ['Permission to enter or stay in a country', 'A type of bank loan', 'A language test', 'A flight ticket'], 0],
    ['Which of these is the capital of Germany?', ['Berlin', 'Munich', 'Hamburg', 'Frankfurt'], 0],
    ['Time difference matters most when:', ['Scheduling calls across countries', 'Baking a cake', 'Painting a wall', 'Reading a book'], 0],
    ['A degree such as MBA is a:', ['Postgraduate degree', 'School certificate', 'Diploma in plumbing', 'Primary course'], 0],
  ],
  'CEA-06': [
    ['A train 100 m long crosses a pole in 10 seconds. Its speed is:', ['5 m/s', '10 m/s', '15 m/s', '20 m/s'], 1],
    ['If x + 5 = 12, then x =', ['5', '6', '7', '8'], 2],
    ['Find the next term: 1, 4, 9, 16, ?', ['20', '24', '25', '36'], 2],
    ['The LCM of 4 and 6 is:', ['10', '12', '18', '24'], 1],
    ['A man walks 5 km north then 5 km east. Distance from start (approx.)?', ['5 km', '7.07 km', '10 km', '12 km'], 1],
    ['If 8 workers complete a job in 6 days, 12 workers will take:', ['3 days', '4 days', '5 days', '9 days'], 1],
    ['Which is a prime number?', ['21', '27', '29', '33'], 2],
    ['The Constitution of India came into effect on:', ['26 Jan 1950', '15 Aug 1947', '2 Oct 1949', '26 Nov 1950'], 0],
    ['Who is known as the "Father of the Indian Constitution"?', ['B. R. Ambedkar', 'Mahatma Gandhi', 'J. L. Nehru', 'Sardar Patel'], 0],
    ['Choose the odd one: Triangle, Square, Circle, Cube', ['Triangle', 'Square', 'Circle', 'Cube'], 3],
  ],
  'EES-07': [
    ['Which of these best shows leadership?', ['Taking responsibility and guiding the team', 'Avoiding decisions', 'Blaming others', 'Working alone always'], 0],
    ['A business plan primarily describes:', ['Goals and how to achieve them', 'Only logos', 'Employee birthdays', 'Office furniture'], 0],
    ['Choose the correct sentence.', ['She go to school daily.', 'She goes to school daily.', 'She going to school daily.', 'She gone school daily.'], 1],
    ['An entrepreneur is someone who:', ['Starts and runs a business taking risks', 'Only works for a salary', 'Avoids all risk', 'Only invests in shares'], 0],
    ['IELTS measures:', ['English proficiency', 'Maths ability', 'Typing speed', 'Memory'], 0],
    ['Project management involves:', ['Planning, executing and closing a project', 'Only attending meetings', 'Only buying software', 'Skipping deadlines'], 0],
    ['The Eisenhower matrix sorts tasks by:', ['Urgency and importance', 'Colour', 'Length', 'Alphabet'], 0],
    ['Which is a good habit for personality development?', ['Active listening', 'Interrupting others', 'Procrastination', 'Ignoring feedback'], 0],
    ['Risk management aims to:', ['Identify and reduce potential problems', 'Increase accidents', 'Remove all work', 'Ignore customers'], 0],
    ['A change-management plan helps people:', ['Adapt to organisational change', 'Resist change', 'Leave the company', 'Avoid training'], 0],
  ],
};

const OPENTDB_CATEGORY_BY_DASH = {
  'APTM-02': 18,
  'ITTM-03': 18,
  'AFTT-04': 19,
  'OEPS-05': 22,
  'CEA-06': 9,
  'EES-07': 9,
};

const shuffle = (arr) => {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

const pick = (arr, n) => shuffle(arr).slice(0, n);

function toQuestion(section, item, idx, source) {
  const [text, options, correctIdx] = item;
  const mixed = shuffle(options.map((o, i) => ({ o, ok: i === correctIdx })));
  return {
    QuestionID: `${section}-${idx + 1}-${Math.random().toString(36).slice(2, 7)}`,
    Section: section,
    QuestionType: 'MCQ',
    Question: text,
    OptionA: mixed[0].o,
    OptionB: mixed[1].o,
    OptionC: mixed[2].o,
    OptionD: mixed[3].o,
    CorrectAnswer: mixed.find((m) => m.ok).o,
    Marks: 1,
    Source: source,
  };
}

async function fetchTrivia(amount, category, timeoutMs = 6000) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const url = `https://opentdb.com/api.php?amount=${amount}&category=${category}&type=multiple&encode=url3986`;
    const res = await fetch(url, { signal: ctrl.signal });
    if (!res.ok) return [];
    const json = await res.json();
    if (json.response_code !== 0 || !Array.isArray(json.results)) return [];
    return json.results.map((r) => {
      const correct = decodeURIComponent(r.correct_answer);
      const incorrect = r.incorrect_answers.map((x) => decodeURIComponent(x));
      const opts = shuffle([correct, ...incorrect]).slice(0, 4);
      if (!opts.includes(correct)) opts[0] = correct;
      return [decodeURIComponent(r.question), opts, opts.indexOf(correct)];
    });
  } catch {
    return [];
  } finally {
    clearTimeout(t);
  }
}

/**
 * Builds the 30 question employability test.
 * @returns {Promise<{questions: Array, source: string}>}
 */
export async function generateEmployabilityTest(dashboardCode) {
  const isBfsi = !dashboardCode || dashboardCode === 'BFSI-01';
  let webAwareness = [];
  let webAptitude = [];

  if (!isBfsi && typeof fetch !== 'undefined') {
    const cat = OPENTDB_CATEGORY_BY_DASH[dashboardCode] || 9;
    webAwareness = await fetchTrivia(5, 9);
    if (webAwareness.length) {
      // opentdb allows roughly one request per 5 seconds per IP
      await new Promise((r) => setTimeout(r, 5200));
    }
    webAptitude = await fetchTrivia(10, cat);
  }
  const webAwarenessOk = webAwareness.length >= 5;
  const webAptitudeOk = webAptitude.length >= 10;

  const aptPool = [...pick(APT_BY_DASH[dashboardCode] || APT_BY_DASH['BFSI-01'], 6), ...pick(APT_GENERAL, 4)];
  const sections = {
    communication: pick(COMMUNICATION, 5).map((q, i) => toQuestion('communication', q, i, 'bank')),
    awareness: (webAwarenessOk ? webAwareness.slice(0, 5) : pick(AWARENESS, 5)).map((q, i) =>
      toQuestion('awareness', q, i, webAwarenessOk ? 'web' : 'bank')
    ),
    interview: pick(INTERVIEW, 10).map((q, i) => toQuestion('interview', q, i, 'bank')),
    aptitude: (webAptitudeOk ? webAptitude.slice(0, 10) : aptPool).map((q, i) =>
      toQuestion('aptitude', q, i, webAptitudeOk ? 'web' : 'bank')
    ),
  };

  const questions = TEST_SECTIONS.flatMap((s) => sections[s.key]).slice(0, TEST_TOTAL_QUESTIONS);
  return { questions, source: webAwarenessOk || webAptitudeOk ? 'Web API + bundled bank' : 'Bundled bank' };
}

/** Grades answers client-side and converts to a percentage (out of 100). */
export function gradeEmployabilityTest(questions, answers) {
  const bySection = {};
  TEST_SECTIONS.forEach((s) => {
    bySection[s.key] = { label: s.label, total: 0, correct: 0 };
  });
  let attempted = 0;
  let correct = 0;
  questions.forEach((q) => {
    const sec = bySection[q.Section] || (bySection[q.Section] = { label: q.Section, total: 0, correct: 0 });
    sec.total += 1;
    const a = answers[q.QuestionID];
    if (a !== undefined && a !== null && String(a).trim() !== '') attempted += 1;
    if (a && a === q.CorrectAnswer) {
      correct += 1;
      sec.correct += 1;
    }
  });
  const total = questions.length || 1;
  const percentage = Math.round((correct / total) * 1000) / 10;
  return { total: questions.length, attempted, correct, percentage, bySection };
}

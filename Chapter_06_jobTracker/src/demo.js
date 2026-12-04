import { addDays, todayStr } from './constants.js';

const JD_QA_LEAD = `We are hiring a QA Lead to own quality for our cloud platform.\nResponsibilities: define the test strategy, lead a team of 4 QA engineers, build and maintain automated API and UI test suites, integrate tests into CI/CD pipelines, and report quality metrics to leadership.\nRequirements: 6+ years in QA, hands-on experience with Playwright or Selenium, API testing with Postman or REST Assured, CI/CD with Jenkins or GitHub Actions, strong communication and mentoring skills. Nice to have: performance testing with JMeter, experience in fintech.`;
const JD_SDET = `Software Development Engineer in Test.\nYou will design test automation frameworks in Python or Java, write API and UI tests, debug failures with developers, and improve pipeline reliability.\nRequirements: 3+ years of test automation, Python or Java, Playwright or Selenium, REST API testing, Git, and CI/CD. Nice to have: Docker, Kubernetes, and contract testing.`;

// Fictional companies. Dates are relative to "today" so reminders and ages always look current.
export function buildDemoJobs() {
  const today = todayStr();
  const d = (n) => addDays(today, n);
  const now = Date.now();
  const ago = (days) => now - days * 86400000;
  const hist = (...pairs) => pairs.map(([status, daysAgo]) => ({ status, at: ago(daysAgo) }));
  let n = 0;
  const mk = (company, title, o) => ({
    id: `demo-${++n}`, demo: true, company, title, url: '', resume: '', dateApplied: d(-1), salary: '', notes: '',
    status: 'applied', createdAt: now + n, followUpDate: '', postedDate: '', location: '', workMode: '', jobType: '',
    contactName: '', contactEmail: '', priority: false, tags: [], jd: '', rounds: [], statusHistory: [], ...o
  });
  const li = 'https://www.linkedin.com/jobs/';

  return [
    // Wishlist
    mk('Brightwave Systems', 'Senior SDET', { status: 'wishlist', priority: true, postedDate: d(-3), dateApplied: d(-2), url: li, location: 'Bengaluru', workMode: 'hybrid', jobType: 'full-time', salary: '₹28-35 LPA', tags: ['automation', 'dream-company'], notes: 'Referral possible via a former colleague.', statusHistory: hist(['wishlist', 2]) }),
    mk('Lumen Health', 'QA Engineer', { status: 'wishlist', postedDate: d(-6), dateApplied: d(-5), location: 'India', workMode: 'remote', jobType: 'full-time', tags: ['healthtech'], statusHistory: hist(['wishlist', 5]) }),

    // Applied
    mk('Northwind Labs', 'QA Lead', { jd: JD_QA_LEAD, resume: 'QA_Lead_Resume', dateApplied: d(-11), postedDate: d(-14), url: li, location: 'Pune', workMode: 'hybrid', jobType: 'full-time', salary: '₹30-38 LPA', tags: ['leadership'], statusHistory: hist(['applied', 11]) }),
    mk('Fernhill Payments', 'SDET II', { jd: JD_SDET, resume: 'SDET_Resume_v2', dateApplied: d(-6), followUpDate: d(-2), location: 'Mumbai', workMode: 'onsite', jobType: 'full-time', tags: ['fintech', 'automation'], contactName: 'Priya Nair', contactEmail: 'priya@example.com', statusHistory: hist(['applied', 6]) }),
    mk('Quillstone Retail', 'Test Automation Engineer', { resume: 'SDET_Resume_v2', dateApplied: d(-2), location: 'Chennai', workMode: 'remote', jobType: 'contract', salary: '$40-55/hr', statusHistory: hist(['applied', 2]) }),
    mk('Harbor & Pine', 'Software Engineer in Test', { resume: 'SDE_Resume_v3', dateApplied: d(-9), location: 'Hyderabad', workMode: 'hybrid', jobType: 'full-time', tags: ['startup'], followUpDate: d(4), statusHistory: hist(['applied', 9]) }),

    // Follow-up
    mk('Cedarline Logistics', 'QA Manager', { status: 'followup', resume: 'QA_Lead_Resume', dateApplied: d(-13), followUpDate: d(0), location: 'Gurugram', workMode: 'onsite', jobType: 'full-time', contactName: 'Rahul Menon', contactEmail: 'rahul@example.com', notes: 'Emailed the recruiter; waiting for a slot.', statusHistory: hist(['applied', 13], ['followup', 4]) }),
    mk('Solstice Games', 'QA Analyst', { status: 'followup', resume: 'SDE_Resume_v3', dateApplied: d(-10), followUpDate: d(2), location: '', workMode: 'remote', jobType: 'part-time', statusHistory: hist(['applied', 10], ['followup', 3]) }),

    // Interview
    mk('Aurora Cloud', 'Principal QA Engineer', { jd: JD_QA_LEAD, status: 'interview', priority: true, resume: 'QA_Lead_Resume', dateApplied: d(-18), url: li, location: 'Bengaluru', workMode: 'hybrid', jobType: 'full-time', salary: '₹40-50 LPA', tags: ['cloud', 'dream-company'], contactName: 'Meera Iyer', contactEmail: 'meera@example.com',
      rounds: [
        { id: 'demo-r1', name: 'Recruiter screen', date: d(-8), interviewer: 'Meera Iyer', prep: 'Walk through the QA strategy story.' },
        { id: 'demo-r2', name: 'Technical round', date: d(2), interviewer: 'Arjun Das, Sana Khan', prep: 'Revise test design techniques and API automation patterns.' }
      ], statusHistory: hist(['applied', 18], ['followup', 12], ['interview', 8]) }),
    mk('Pebble Analytics', 'SDET', { jd: JD_SDET, status: 'interview', resume: 'SDET_Resume_v2', dateApplied: d(-15), location: 'Pune', workMode: 'remote', jobType: 'full-time', tags: ['automation'],
      rounds: [{ id: 'demo-r3', name: 'Coding round', date: d(6), interviewer: 'Vikram', prep: 'Practice data-structure questions.' }], statusHistory: hist(['applied', 15], ['interview', 5]) }),
    mk('Marigold Bank', 'Automation Lead', { status: 'interview', resume: 'QA_Lead_Resume', dateApplied: d(-20), location: 'Mumbai', workMode: 'onsite', jobType: 'full-time', tags: ['fintech'],
      rounds: [
        { id: 'demo-r4', name: 'HR screen', date: d(-12), interviewer: 'Anita', prep: '' },
        { id: 'demo-r5', name: 'Panel', date: d(-4), interviewer: 'Panel of 3', prep: 'Prepare a framework design walkthrough.' }
      ], followUpDate: d(1), statusHistory: hist(['applied', 20], ['interview', 15]) }),

    // Offer
    mk('Tidewater Software', 'Senior QA Engineer', { status: 'offer', priority: true, resume: 'QA_Lead_Resume', dateApplied: d(-34), location: 'Bengaluru', workMode: 'hybrid', jobType: 'full-time', salary: '₹32 LPA offered', tags: ['offer'], notes: 'Offer letter received; reply by end of next week.',
      rounds: [{ id: 'demo-r6', name: 'Final round', date: d(-9), interviewer: 'Director of Engineering', prep: '' }], statusHistory: hist(['applied', 34], ['interview', 24], ['offer', 5]) }),

    // Rejected
    mk('Ironbridge Tech', 'QA Engineer', { status: 'rejected', resume: 'SDE_Resume_v3', dateApplied: d(-28), location: 'Noida', workMode: 'onsite', jobType: 'full-time', statusHistory: hist(['applied', 28], ['rejected', 14]) }),
    mk('Wildfern Media', 'SDET', { status: 'rejected', resume: 'SDE_Resume_v3', dateApplied: d(-25), location: '', workMode: 'remote', jobType: 'full-time', tags: ['media'],
      rounds: [{ id: 'demo-r7', name: 'Technical screen', date: d(-16), interviewer: 'Ritu', prep: '' }], statusHistory: hist(['applied', 25], ['interview', 17], ['rejected', 10]) })
  ];
}

// Fictional resumes so the AI tools can be tried right away (a Groq key is still needed).
export function buildDemoResumes() {
  const t = Date.now();
  return [
    { id: 'demo-resume-1', demo: true, updatedAt: t, name: 'QA_Lead_Resume', text: `Alex Morgan — QA Lead (sample resume, fictional)
Summary: QA Lead with 8 years of experience leading quality for web and API products. Built test strategies, mentored engineers, and introduced automation into CI/CD.
Experience:
- QA Lead, Example Corp (2022-present): led a team of 5 QA engineers. Defined the test strategy for a cloud platform. Built Playwright UI suites and Postman/Newman API suites running on GitHub Actions.
- Senior QA Engineer, Sample Systems (2018-2022): automated regression with Selenium and Java. Ran API testing with REST Assured. Worked with developers to triage defects.
Skills: Test strategy, Playwright, Selenium, REST Assured, Postman, GitHub Actions, Jenkins, JMeter, mentoring, stakeholder reporting.
Education: B.Tech in Computer Science.` },
    { id: 'demo-resume-2', demo: true, updatedAt: t, name: 'SDET_Resume_v2', text: `Alex Morgan — SDET (sample resume, fictional)
Summary: Test automation engineer focused on Python frameworks, API testing and CI pipelines.
Experience:
- SDET, Example Corp (2020-present): built a Python and Pytest framework with Playwright for UI and requests for API tests. Containerised test runs with Docker. Reduced flaky tests by improving waits and test data handling.
- QA Engineer, Sample Systems (2017-2020): wrote Selenium tests in Java and maintained Jenkins jobs.
Skills: Python, Pytest, Playwright, Selenium, REST API testing, Docker, Git, GitHub Actions, Jenkins.
Education: B.Tech in Computer Science.` },
    { id: 'demo-resume-3', demo: true, updatedAt: t, name: 'SDE_Resume_v3', text: `Alex Morgan — Software Engineer (sample resume, fictional)
Summary: Software engineer with 5 years of experience building backend services and internal tools.
Experience:
- Software Engineer, Example Corp (2021-present): built Node.js microservices and REST APIs, wrote unit tests with Jest, and deployed with Docker and GitHub Actions.
- Junior Developer, Sample Systems (2019-2021): maintained a Java Spring service and a PostgreSQL database.
Skills: JavaScript, Node.js, Java, Spring, PostgreSQL, Docker, Git, unit testing.
Education: B.Tech in Computer Science.` }
  ];
}

/** Transparent, deterministic internship risk checks. No external verification is performed. */
const LIMITS = { text: 20000, company: 160, role: 160, stipend: 160, senderEmail: 254, companyWebsite: 2048, applicationUrl: 2048 };
const FREE_EMAIL = new Set(['gmail.com','googlemail.com','yahoo.com','yahoo.co.in','outlook.com','hotmail.com','live.com','aol.com','proton.me','protonmail.com','icloud.com','mail.com']);
const SHORTENERS = new Set(['bit.ly','tinyurl.com','t.co','goo.gl','is.gd','ow.ly','cutt.ly','shorturl.at','rb.gy','rebrand.ly','buff.ly']);
const MULTI_SUFFIXES = new Set(['co.in','com.au','co.uk','org.uk','ac.uk','co.nz','co.za','com.br','com.sg','com.my','co.jp','com.cn','org.in','net.in','gov.in','ac.in','edu.in','github.io','pages.dev','vercel.app','netlify.app','blogspot.com','herokuapp.com','azurewebsites.net']);
const EMAIL = /[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9](?:[a-z0-9.-]*[a-z0-9])?\.[a-z]{2,}/ig;
const LINK = /(?:https?:\/\/|www\.|(?<!:)\/\/)[^\s<>"']+|(?<![@\w])(?:bit\.ly|tinyurl\.com|cutt\.ly|shorturl\.at|rb\.gy)\/[^\s<>"']+/ig;
const now = () => new Date().toISOString();
const clip = (s, n = 230) => String(s).length > n ? String(s).slice(0, n - 1) + '…' : String(s);
const makeId = () => globalThis.crypto?.randomUUID?.() ?? `ig-${Date.now()}-${Math.random().toString(36).slice(2,10)}`;

function validate(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) throw new Error('Enter internship details to analyze.');
  const values = {};
  for (const [key, limit] of Object.entries(LIMITS)) {
    if (input[key] != null && typeof input[key] !== 'string') throw new Error(`${key} must be text.`);
    values[key] = (input[key] ?? '').trim();
    if (values[key].length > limit) throw new Error(`${key} is too long (maximum ${limit} characters).`);
  }
  if (values.text.length < 30 && !(values.company && values.role && (values.senderEmail || values.applicationUrl || values.companyWebsite))) {
    throw new Error('Paste at least 30 characters of offer text, or enter a company, role, and email or website.');
  }
  if (values.senderEmail && !/^[^\s@]+@[a-z0-9](?:[a-z0-9.-]*[a-z0-9])?\.[a-z]{2,}$/i.test(values.senderEmail)) throw new Error('Enter a valid sender email address.');
  return values;
}

function parseUrl(raw, field) {
  if (!raw) return null;
  let url;
  try {
    const value = raw.startsWith('//') ? `https:${raw}` : /^[a-z][a-z\d+.-]*:/i.test(raw) ? raw : `https://${raw}`;
    url = new URL(value);
    if (!['http:','https:'].includes(url.protocol) || /\s/.test(raw) || !(url.hostname.includes('.') || url.hostname.includes(':') || url.hostname === 'localhost')) throw new Error();
    if (url.hostname.includes('..')) throw new Error();
  } catch {
    if (field) throw new Error(`Enter a valid http or https URL for ${field}.`);
    return null;
  }
  return url;
}

function baseDomain(hostname) {
  const host = hostname.toLowerCase().replace(/\.$/, '').replace(/^www\./, '');
  if (/^\d{1,3}(?:\.\d{1,3}){3}$/.test(host) || host.includes(':')) return host;
  const parts = host.split('.');
  return parts.slice(MULTI_SUFFIXES.has(parts.slice(-2).join('.')) ? -3 : -2).join('.');
}

function sentences(text) {
  return text.split(/(?<=[.!?;])\s+|\n+/).map(s => s.trim()).filter(Boolean);
}
function evidenceFor(text, pattern) {
  return sentences(text).find(s => pattern.test(s));
}
function labeledFields(text) {
  const result = {};
  const labels = {company: /^(?:company|organization)(?: name)?$/i,role: /^(?:role|position|job title)$/i,stipend: /^stipend$/i,senderEmail: /^(?:from|sender|sender email)$/i,companyWebsite: /^(?:company website|official website)$/i,applicationUrl: /^(?:application (?:url|link)|apply (?:url|link))$/i};
  for (const line of text.split(/\r?\n/)) {
    const match = line.match(/^\s*([^:]{2,30}):\s*(.+?)\s*$/);
    if (!match) continue;
    for (const [field, pattern] of Object.entries(labels)) if (!result[field] && pattern.test(match[1].trim())) result[field] = clip(match[2].trim(), LIMITS[field]);
  }
  if (result.senderEmail) result.senderEmail = [...result.senderEmail.matchAll(EMAIL)][0]?.[0] || '';
  return result;
}

function sensitiveEvidence(text) {
  const request = /\b(?:send|share|provide|submit|upload|give|enter|verify)\b.{0,70}\b(?:otp|password|pin|cvv|bank\s+(?:details|account)|aadhaar|aadhar|passport|pan\s*(?:card|number))\b/ig;
  for (const sentence of sentences(text)) {
    for (const clause of sentence.split(/\b(?:but|however|although|except)\b|[;,]/i)) {
      for (const match of clause.matchAll(request)) {
        const prefix = clause.slice(Math.max(0,match.index - 65),match.index);
        if (!/\b(?:never|do not|don't|should not|must not|will not|won't|not required to|no need to)(?:\s+\w+){0,4}\s*$/i.test(prefix)) return clip(clause.trim());
      }
    }
  }
  return null;
}

function paymentEvidence(text) {
  const payment = /\b(?:pay(?:ment)?|deposit|transfer|send|remit)\b.{0,55}(?:₹|rs\.?\s*\d|inr\s*\d|\$|\d[\d,]*\s*(?:rupees|usd)|\b(?:fee|fees|deposit|amount|money|charge))|\b(?:registration|application|processing|training|security|onboarding|joining|certificate|placement|refundable)\s+(?:fee|fees|deposit|charge)|\b(?:fee|fees|deposit|payment)\s+(?:is\s+|are\s+)?(?:required|mandatory|compulsory|payable)|\bupfront\s+(?:fee|payment)|\bpay\s+(?:us|before|first|now|to\s+(?:secure|confirm|receive|join))\b/i;
  const negations = /\b(?:no|zero|without)\s+(?:(?:any|a|an|application|registration|processing|training|security|onboarding|joining|certificate|placement|refundable|hidden|upfront|additional|mandatory)\s+){0,4}(?:fees?|charges?|payment|deposit)\b|\b(?:never|don't|do not|does not|won't|will not)\s+(?:(?:need|have)\s+to\s+)?(?:pay|charge|ask|request|require|send|transfer|collect)\b|\b(?:fees?|payment|deposit)\b.{0,20}\b(?:not required|not charged|waived|free)\b/i;
  for (const sentence of sentences(text)) {
    // Treat contrasting clauses independently: “No application fee, but pay a deposit” is still a warning.
    const clauses = sentence.split(/\b(?:but|however|although|except|instead)\b|[,;]\s*(?=(?:pay|send|transfer|deposit|registration|processing|training|security)\b)/i);
    for (const clause of clauses) if (payment.test(clause) && !negations.test(clause)) return clip(clause.trim());
  }
  return null;
}

function stipendEvidence(stipend, text) {
  const source = `${stipend}\n${text}`;
  const monthly = /(?:₹|\bINR\s*|\bRs\.?\s*)(\d[\d,]*(?:\.\d+)?)\s*(k|lakhs?|lacs?)?\s*(?:per\s+month|\/\s*month|monthly|p\.?m\.?)\b/ig;
  let match;
  while ((match = monthly.exec(source))) {
    let amount = Number(match[1].replace(/,/g,''));
    if (match[2]) amount *= /^k$/i.test(match[2]) ? 1000 : 100000;
    if (amount >= 100000) return match[0];
  }
  const dollars = /(?:\$|\bUSD\s*)(\d[\d,]*(?:\.\d+)?)\s*(k)?\s*(?:per\s+month|\/\s*month|monthly|p\.?m\.?)\b/ig;
  while ((match = dollars.exec(source))) {
    const amount = Number(match[1].replace(/,/g,'')) * (match[2] ? 1000 : 1);
    if (amount >= 10000) return match[0];
  }
  return null;
}

export function analyzeOffer(input) {
  const data = validate(input);
  const text = data.text;
  const labeled = labeledFields(text);
  for (const key of ['company','role','stipend']) if (!data[key] && labeled[key]) data[key] = labeled[key];
  let website = data.companyWebsite ? parseUrl(data.companyWebsite, 'company website') : parseUrl(labeled.companyWebsite);
  if (website && MULTI_SUFFIXES.has(website.hostname.toLowerCase())) website = null;
  const explicitApplication = data.applicationUrl ? parseUrl(data.applicationUrl, 'application link') : parseUrl(labeled.applicationUrl);
  if (!data.companyWebsite && website) data.companyWebsite = website.href;
  if (!data.applicationUrl && explicitApplication) data.applicationUrl = explicitApplication.href;
  const emailMatches = [...text.matchAll(EMAIL)].map(m => m[0]);
  const senderEmail = data.senderEmail || labeled.senderEmail || emailMatches[0] || '';
  const senderDomain = senderEmail ? senderEmail.split('@').pop().toLowerCase() : '';
  const websiteDomain = website ? baseDomain(website.hostname) : '';
  const extractedLinks = [...text.matchAll(LINK)].map(m => parseUrl(m[0].replace(/[.,;!?)\]}]+$/, ''))).filter(Boolean);
  const links = [...new Map([explicitApplication,...extractedLinks].filter(Boolean).map(url => [url.href,url])).values()];
  const signals = [];
  const checks = [];
  function add(id, title, severity, points, evidence, explanation, recommendation) {
    if (!signals.some(s => s.id === id)) signals.push({id,title,severity,points,evidence:clip(evidence),explanation,recommendation});
  }

  const payment = paymentEvidence(text);
  if (payment) add('payment','Payment requested before joining','high',35,payment,'Requests for an application fee, deposit, or payment to secure an internship deserve independent verification.','Do not pay. Confirm the hiring process through a contact found independently on the official company website.');
  const urgent = evidenceFor(text, /\b(?:act now|urgent(?:ly)?|immediately|within\s+(?:\d+|one|two|24|48)\s*(?:hours?|minutes?)|pay today|last chance|limited slots|offer expires today|respond today|today only)\b/i);
  if (urgent) add('urgency','Pressure to act quickly','medium',12,urgent,'Short deadlines and pressure can make it harder to check an offer carefully.','Pause and ask for time to verify the offer through an independent company contact.');
  const guaranteed = evidenceFor(text, /\b(?:guaranteed\s+(?:selection|job|placement|internship|income|offer)|100%\s*(?:selection|placement|guarantee)|no\s+(?:interview|assessment|screening|selection process)|everyone\s+(?:is\s+)?(?:selected|hired))\b/i);
  if (guaranteed && !/\b(?:not|never|cannot|can't)\s+(?:be\s+)?guaranteed\b|\bno\s+guarantee\b/i.test(guaranteed)) add('guarantee','Unusually easy or guaranteed selection','medium',14,guaranteed,'A guaranteed position or a missing selection process needs explanation; it is not proof of wrongdoing.','Ask about selection criteria, interviews, the hiring team, and a written role description.');
  const sensitive = sensitiveEvidence(text);
  if (sensitive) add('sensitive-data','Sensitive information requested','high',24,sensitive,'Identity documents and banking details can be misused. Passwords, OTPs, PINs, and card security codes should never be shared.','Do not share passwords or one-time codes. Verify identity-document requests through the official hiring process.');
  const stipend = stipendEvidence(data.stipend,text);
  if (stipend) add('stipend','High monthly stipend needs context','medium',10,stipend,'This rule flags at least ₹100,000 or US$10,000 per month. Some legitimate roles pay this much; the amount alone does not establish risk.','Confirm the currency, pay period, written terms, and role expectations with the company.');

  if (senderDomain && FREE_EMAIL.has(senderDomain)) add('free-email','Recruiter uses a personal email provider','medium',8,senderEmail,'A personal email address does not establish a connection to the claimed company. Small organizations may legitimately use one.','Find the organization’s official contact information independently and confirm the recruiter.');
  if (website && senderDomain && baseDomain(senderDomain) !== websiteDomain) add('email-mismatch','Sender and company domains differ','high',18,`${senderDomain} → ${website.hostname}`,'The sender’s domain differs from the company website supplied. Third-party recruitment agencies can be legitimate, but the relationship needs confirmation.','Contact the company through its independently located website to confirm the sender or recruiting agency.');
  if (website && senderDomain) checks.push({label:'Sender domain',status:baseDomain(senderDomain) === websiteDomain ? 'pass':'warn',detail:baseDomain(senderDomain) === websiteDomain ? `${senderDomain} aligns with the supplied ${website.hostname} domain. Sender ownership and authenticity are not verified.` : `Sender ${senderDomain} differs from supplied company website ${website.hostname}.`});
  else checks.push({label:'Sender domain',status:'unknown',detail:'Provide both a sender email and a company website for a domain comparison. An email found in offer text may not be the actual sender.'});

  const shortLinks = links.filter(url => SHORTENERS.has(baseDomain(url.hostname)));
  if (shortLinks.length) add('short-link','Shortened application link','medium',12,shortLinks.map(u=>u.href).join(' · '),'Shortened URLs hide their final destination. Redirects have not been followed.','Ask for the full application URL and open the careers page independently.');
  const unencryptedLinks = links.filter(url => url.protocol === 'http:');
  if (unencryptedLinks.length) add('insecure-link','Application link uses HTTP','medium',10,unencryptedLinks.map(u=>u.href).join(' · '),'HTTP does not encrypt data in transit. HTTPS alone does not prove a site is genuine.','Avoid submitting personal information until you have confirmed a secure official application route.');
  const opaqueLinks = links.filter(url => url.username || url.password || /^\d{1,3}(?:\.\d{1,3}){3}$/.test(url.hostname) || url.hostname.includes(':') || url.hostname === 'localhost' || url.hostname.endsWith('.local') || url.hostname.includes('xn--'));
  if (opaqueLinks.length) add('unusual-link','Unusual or misleading URL structure','high',22,opaqueLinks.map(u=>u.href).join(' · '),'IP addresses, embedded usernames, local hostnames, or internationalized domain encoding need extra scrutiny. The hostname after @ is the destination.','Do not use the supplied link until you have checked its full destination against the official careers site.');
  const mismatchedLinks = website ? links.filter(url => baseDomain(url.hostname) !== websiteDomain) : [];
  if (mismatchedLinks.length) add('link-mismatch','Offer links differ from the company domain','medium',15,mismatchedLinks.map(u=>u.hostname).join(' · '),'One or more links lead outside the supplied company domain. Legitimate application systems can use separate domains; this relationship is not verified.','Navigate from the company’s independently located careers page and confirm any external hiring platform.');
  checks.push({label:'Application links',status:links.length ? (shortLinks.length || unencryptedLinks.length || opaqueLinks.length || mismatchedLinks.length ? 'warn':'pass'):'unknown',detail:links.length ? `${links.length} unique link${links.length===1?'':'s'} checked for URL and domain signals. Destinations, redirects, and page content were not fetched.` : 'No application link found. Add the full URL to check its structure.'});
  checks.push({label:'Company identity',status:'unknown',detail:'Company registration, website ownership, public records, and the existence of this offer have not been independently verified.'});

  const roleContext = `${data.role}\n${text}`;
  const hasResponsibilities = /\b(?:responsibilit|duties|develop|design|build|research|analy[sz]e|assist|support|implement|test|write|maintain|manage|create|marketing|engineering|software|data|frontend|backend|finance|operations|designer|developer|analyst|sales|content|graphic|product|legal|accounting)/i.test(roleContext);
  const hasDuration = /\b(?:\d+|one|two|three|four|six|twelve)\s*(?:weeks?|months?)\b|\b(?:duration|start date|end date|semester)\b/i.test(text);
  const hasProcess = /\b(?:interview|assessment|screening|selection|portfolio|resume|résumé|cv|application process|apply by|applications close)\b/i.test(text);
  if (!hasResponsibilities) add('vague-role','Role responsibilities are unclear','low',6,data.role || clip(text) || 'No responsibilities provided.','The submitted details do not describe identifiable duties or a specific type of work. Missing information is not evidence of fraud.','Request a written role description, supervisor details, expected work, and internship duration.');
  const missingRoleParts = [!hasResponsibilities && 'responsibilities',!hasDuration && 'duration',!hasProcess && 'selection process'].filter(Boolean);
  checks.push({label:'Role information',status:missingRoleParts.length ? 'unknown':'pass',detail:missingRoleParts.length ? `Not identified in the submitted text: ${missingRoleParts.join(', ')}. Ask the recruiter for these details.` : 'Role, duration, and selection-process language are present. These claims have not been verified.'});

  const score = Math.min(100,signals.reduce((total,signal)=>total+signal.points,0));
  const level = score>=60?'High':score>=30?'Medium':'Low';
  const provided = Object.keys(data).filter(key=>data[key]);
  const missing = ['company','role','senderEmail','companyWebsite','applicationUrl'].filter(key=>!data[key] && !(key === 'senderEmail' && senderEmail) && !(key === 'applicationUrl' && links.length));
  const recommendations = [...new Set(signals.map(s=>s.recommendation)), 'Find the company’s official careers page yourself and confirm that the role and recruiter are listed.', 'Treat this report as a screening aid. A low score cannot establish that an offer is genuine.'];
  return {
    id:makeId(),createdAt:now(),company:data.company || 'Company not specified',role:data.role || 'Role not specified',score,level,
    summary: level==='High' ? 'Several strong risk indicators need independent verification before you proceed.' : level==='Medium' ? 'Some details need a closer look. Verify the highlighted points before applying.' : 'Few rule-based warning signs were found in the information provided. Authenticity remains unverified.',
    signals,checks,recommendations,coverage:{provided,missing},
    disclaimer:'This score measures rule-based risk indicators, not the probability of fraud. It is not a legal finding or a guarantee of safety. No live company records or website content were verified.'
  };
}

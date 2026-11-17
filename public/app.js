'use strict';

const icons = {
  'shield': '<path d="m12 3 8 3v6c0 5-8 9-8 9s-8-4-8-9V6z"/>',
  'shield-check': '<path d="m12 3 8 3v6c0 5-8 9-8 9s-8-4-8-9V6z"/><path d="m8 12 3 3 5-6"/>',
  'grid': '<rect x="3" y="3" width="7" height="7" rx="1.4"/><rect x="14" y="3" width="7" height="7" rx="1.4"/><rect x="3" y="14" width="7" height="7" rx="1.4"/><rect x="14" y="14" width="7" height="7" rx="1.4"/>',
  'scan': '<path d="M8 3H5a2 2 0 0 0-2 2v3m13-5h3a2 2 0 0 1 2 2v3M3 16v3a2 2 0 0 0 2 2h3m8 0h3a2 2 0 0 0 2-2v-3M7 12h10M12 7v10"/>',
  'file': '<path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6M8 13h8M8 17h5"/>',
  'file-check': '<path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6m-12 6 3 3 5-6"/>',
  'briefcase': '<rect x="3" y="7" width="18" height="14" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 12a23 23 0 0 0 18 0M12 11v4"/>',
  'book': '<path d="M12 5C9 3 6 3 3 4v16c3-1 6-1 9 1 3-2 6-2 9-1V4c-3-1-6-1-9 1zM12 5v16"/>',
  'arrow-right': '<path d="M4 12h16m-6-6 6 6-6 6"/>',
  'arrow-left': '<path d="M20 12H4m6-6-6 6 6 6"/>',
  'arrow-up-right': '<path d="M6 18 18 6M6 6h12v12"/>',
  'check': '<path d="m5 12 4 4L19 6"/>',
  'compass': '<circle cx="12" cy="12" r="9"/><path d="m16 8-2 6-6 2 2-6z"/>',
  'clipboard': '<rect x="5" y="4" width="14" height="17" rx="2"/><rect x="9" y="2" width="6" height="4" rx="1"/><path d="M9 11h6M9 15h4"/>',
  'edit': '<path d="m16 3 5 5M3 21l5-1L21 7a2 2 0 0 0-4-4L4 16z"/>',
  'lock': '<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3M12 14v3"/>',
  'list-check': '<path d="m3 6 2 2 3-4m-5 9 2 2 3-4m-5 9 2 2 3-4M12 6h9M12 13h9M12 20h9"/>',
  'sparkles': '<path d="m12 3 2.5 6.5L21 12l-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-2.5zM20 2v4m-2-2h4"/>',
  'sprout': '<path d="M12 21v-9M12 12C5 13 3 8 3 4c7 0 10 3 9 8zm0 3c7 0 9-5 9-9-6 0-9 4-9 9"/>',
  'info': '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7h.01"/>',
  'flag': '<path d="M4 22V3m0 0c6-4 10 4 16 0v11c-6 4-10-4-16 0"/>',
  'download': '<path d="M12 3v12m-5-5 5 5 5-5M4 16v4a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-4"/>',
  'wallet': '<path d="M20 7V5a2 2 0 0 0-2-2L5 6a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h15V7H5m15 5h-5v5h5M16 14.5h.01"/>',
  'globe': '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c5 5 5 13 0 18-5-5-5-13 0-18z"/>',
  'link': '<path d="m10 13 4-4m-6 6-2 2a3.5 3.5 0 1 1-5-5l5-5a3.5 3.5 0 0 1 5 0m2 2 2-2a3.5 3.5 0 0 1 5 5l-5 5a3.5 3.5 0 0 1-5 0" transform="translate(1 0)"/>',
  'clock': '<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/>',
  'search': '<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/>',
  'x': '<path d="m6 6 12 12M6 18 18 6"/>',
  'trash': '<path d="M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7M14 10v7"/>',
  'alert': '<path d="m12 3 10 18H2zM12 9v5M12 17h.01"/>',
  'check-circle': '<circle cx="12" cy="12" r="9"/><path d="m7 12 3 3 7-7"/>',
  'help': '<circle cx="12" cy="12" r="9"/><path d="M9 9a3 3 0 0 1 6 0c0 2-3 2-3 5M12 17h.01"/>'
};
const $ = selector => document.querySelector(selector);
const $$ = selector => [...document.querySelectorAll(selector)];
const escape = value => String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const icon = name => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[name] || icons.info}</svg>`;
function hydrateIcons(scope=document) { scope.querySelectorAll('[data-icon]').forEach(el => { el.innerHTML = icon(el.dataset.icon); }); }
function dateLabel(value) { const date = new Date(value); return Number.isNaN(date.getTime()) ? 'Date unavailable' : new Intl.DateTimeFormat(undefined,{day:'numeric',month:'short',year:'numeric'}).format(date); }
function riskClass(level) { return ['Low','Medium','High'].includes(level) ? `risk-${level.toLowerCase()}` : 'risk-medium'; }
function safeLink(value) { try { const url = new URL(value); return ['https:','http:'].includes(url.protocol) && !url.username && !url.password ? url.href : null; } catch { return null; } }
function list(value) { return Array.isArray(value) ? value : []; }
let currentReport = null;
let inputMode = 'paste';
let opportunities = [];
let reportsCache = [];
let toastTimer;
let routeSequence = 0;
let submitting = false;

async function api(path, options={}) {
  const response = await fetch(path, {credentials:'same-origin', ...options, headers:{'Content-Type':'application/json',...options.headers}});
  let body;
  try { body = await response.json(); } catch { throw new Error('We could not read the server response. Please try again.'); }
  if (!response.ok) throw new Error(typeof body.error === 'string' ? body.error : typeof body.message === 'string' ? body.message : 'Something went wrong. Please try again.');
  return body;
}
function toast(message) { clearTimeout(toastTimer); $('#toast').textContent = message; $('#toast').hidden=false; toastTimer=setTimeout(()=>{$('#toast').hidden=true;},5500); }
function emptyState(title,message,button=true) { return `<div class="empty-state"><i>${icon('file-check')}</i><h2>${escape(title)}</h2><p>${escape(message)}</p>${button?'<a class="button primary" href="#analyze">Check your first offer <i>'+icon('arrow-right')+'</i></a>':''}</div>`; }
function errorState(message) { return `<div class="empty-state error-state"><i>${icon('info')}</i><h2>We couldn't load this yet.</h2><p>${escape(message)}</p><button type="button" class="button secondary" data-retry>Try again</button></div>`; }

function navigate() {
  const route = location.hash.slice(1).split('/')[0] || 'overview';
  const allowed = ['overview','analyze','reports','opportunities','guide','result'];
  const page = allowed.includes(route) ? route : 'overview';
  if (page === 'result' && !currentReport) { location.hash='reports'; return; }
  routeSequence++;
  $$('.view').forEach(view=>{view.hidden=view.id !== `view-${page}`;});
  $$('[data-nav]').forEach(link=>{const active=link.dataset.nav===(page==='result'?'analyze':page);link.classList.toggle('active',active);if(active)link.setAttribute('aria-current','page');else link.removeAttribute('aria-current');});
  const labels = {overview:'Overview',analyze:'Analyze an offer',reports:'My reports',opportunities:'Opportunities',guide:'Safety guide',result:'Risk assessment'};
  $('#page-label').textContent=labels[page];
  document.title=`${labels[page]} · InternGuard`;
  if (page==='overview'||page==='analyze') $(`#${page}-form-slot`).append($('#analysis-workbench'));
  if(page==='result') $('#result-content').focus({preventScroll:true});
  if(page==='reports') loadReports(routeSequence);
  if(page==='opportunities') loadOpportunities(routeSequence);
  window.scrollTo({top:0,behavior:'instant'});
}

function setInputMode(mode,focus=false) {
  inputMode=mode;
  $$('.form-tab').forEach(tab=>{const active=tab.dataset.input===mode;tab.classList.toggle('active',active);tab.setAttribute('aria-selected',String(active));tab.tabIndex=active?0:-1;});
  $('#paste-panel').hidden=mode!=='paste';$('#details-panel').hidden=mode!=='details';
  $('#paste-panel').querySelectorAll('input,textarea,select').forEach(input=>{input.disabled=mode!=='paste';});
  $('#details-panel').querySelectorAll('input,textarea,select').forEach(input=>{input.disabled=mode!=='details';});
  $('#offer-text').required=mode==='paste';$('#offer-text').minLength=mode==='paste'?30:0;
  $('#company-name').required=mode==='details';$('[name="role"]').required=mode==='details';
  $('#form-error').hidden=true;
  if(focus) $(`#${mode}-tab`).focus();
}

const examples = {
 suspicious: `From: fasttrack.recruitment@gmail.com\nCompany: Example Labs\nCompany website: https://example.com\nRole: Software Engineering Intern\n\nCongratulations! You are guaranteed selection — no interview required. Earn ₹150,000 per month for just 2 hours of work a day. Pay a registration fee of ₹2,000 to secure your internship. This is urgent: pay within 2 hours or your offer will be cancelled.\n\nApply at https://example.com.careers-fasttrack.test/apply and send your bank details and OTP to complete verification.`,
 clear: `From: careers@example.com\nCompany: Example Labs\nCompany website: https://example.com\nRole: Frontend Development Intern\nDuration: 3 months, 20 hours per week\nStipend: ₹15,000 per month\n\nYou will build accessible web interfaces, write component tests, and work with a designated engineering mentor. Selection includes a portfolio review, a technical interview, and a written offer. No registration fee or payment is required from applicants.\n\nReview the role at https://example.com/careers/frontend-intern. Please confirm the details independently through the company's official contact channels before applying.`
};

async function submitOffer(event) {
  event.preventDefault();if(submitting)return;
  const form=new FormData(event.currentTarget);
  const payload=inputMode==='paste'?{text:form.get('text').trim()}:{company:form.get('company').trim(),role:form.get('role').trim(),senderEmail:form.get('senderEmail').trim(),companyWebsite:form.get('companyWebsite').trim(),applicationUrl:form.get('applicationUrl').trim(),stipend:form.get('stipend').trim(),text:form.get('detailsText').trim()};
  $('#form-error').hidden=true;
  if(inputMode==='paste' && payload.text.length<30){$('#form-error').textContent='Please add at least 30 characters so there is enough information to assess.';$('#form-error').hidden=false;$('#offer-text').focus();return;}
  submitting=true;$('#analyze-button').disabled=true;$('#form-status').textContent='Checking the offer for warning signs…';
  try { currentReport=await api('/api/analyze',{method:'POST',body:JSON.stringify(payload)});renderResult(currentReport);location.hash='result';$('#result-content').focus({preventScroll:true}); }
  catch(error) { $('#form-error').textContent=error.message;$('#form-error').hidden=false; }
  finally {submitting=false;$('#analyze-button').disabled=false;$('#form-status').textContent='';}
}

function renderResult(report) {
  const score=Math.min(100,Math.max(0,Number(report.score)||0));
  const signals=list(report.signals),checks=list(report.checks),recommendations=list(report.recommendations);
  const title={Low:'Fewer warning signs detected.',Medium:'A closer look is a good next step.',High:'Pause and verify before proceeding.'}[report.level] || 'Review the evidence before applying.';
  $('#result-subtitle').textContent=[report.company||'Internship offer',report.role].filter(Boolean).join(' · ');
  $('#result-content').innerHTML=`<div class="card assessment ${riskClass(report.level)}"><div><div class="score-gauge"><div><strong>${score}</strong><span>out of 100</span></div></div><div class="score-caption">Rule-based risk score · higher = more concern</div></div><div><span class="risk-pill">${escape(report.level)} risk indicators</span><h2>${title}</h2><p>${escape(report.summary)}</p><div class="assessment-meta">Assessed ${escape(dateLabel(report.createdAt))} · ${signals.length} signal${signals.length===1?'':'s'} detected</div></div></div><div class="result-columns"><div><div class="results-heading"><h2>The evidence behind your score</h2><span class="count-pill">${signals.length} signal${signals.length===1?'':'s'}</span></div><div class="signals-list">${signals.length?signals.map(signal=>`<article class="card signal-card"><div class="signal-title"><h3><i>${icon('alert')}</i>${escape(signal.title)}</h3><span class="signal-points">+${Math.max(0,Number(signal.points)||0)} points</span></div><p>${escape(signal.explanation)}</p>${signal.evidence?`<blockquote class="evidence">${escape(signal.evidence)}</blockquote>`:''}<p class="signal-next"><strong>Next step:</strong> ${escape(signal.recommendation)}</p></article>`).join(''):emptyState('No matching warning signs.','The submitted details did not match our rules. This is not proof that the offer is safe; independently verify the company and recruitment process.',false)}</div><div class="next-steps"><h3><i>${icon('compass')}</i>Your next steps</h3><ol>${recommendations.map(item=>`<li>${escape(item)}</li>`).join('')}</ol></div></div><aside class="result-side"><div class="card check-card"><h3>Company & domain checks</h3>${checks.map(check=>`<div class="check-row ${['pass','warn','unknown'].includes(check.status)?check.status:'unknown'}"><i>${icon(check.status==='pass'?'check-circle':check.status==='warn'?'alert':'help')}</i><div><strong>${escape(check.label)}</strong><p>${escape(check.detail)}</p></div></div>`).join('')}<p class="checks-disclaimer">These checks use the details you submitted. They do not confirm company registration, website ownership, or a live vacancy.</p></div><div class="card coverage"><h3>Information available</h3><p><strong>Provided:</strong> ${escape(list(report.coverage?.provided).join(', ')||'Offer text')}</p><p><strong>Still useful to verify:</strong> ${escape(list(report.coverage?.missing).join(', ')||'Company identity and offer authenticity through an independent source.')}</p></div></aside></div><div class="notice"><i>${icon('info')}</i><div><strong>A helpful signal, not a verdict.</strong><p>${escape(report.disclaimer||'A risk score is an estimate, not proof of fraud or a guarantee of safety. Independently verify the organization before paying or sharing sensitive information.')}</p></div></div>`;
  $('.score-gauge').style.setProperty('--score-angle', `${score*3.6}deg`);
}

async function loadReports(sequence) {
  const target=$('#reports-content');target.innerHTML='<div class="loading-state">Loading your assessments…</div>';
  try {
    const [analyses,community]=await Promise.all([api('/api/reports'),api('/api/community')]);
    if(sequence!==routeSequence)return;
    reportsCache=list(analyses.reports);
    target.innerHTML=`<div class="results-heading"><h2>Saved assessments</h2><span class="count-pill">${reportsCache.length} report${reportsCache.length===1?'':'s'}</span></div>${reportsCache.length?`<div class="report-list">${reportsCache.map(report=>`<article class="card report-item ${riskClass(report.level)}"><div class="report-score">${escape(report.score)}</div><div class="report-item-info"><h3>${escape(report.company||'Internship offer')}</h3><p>${escape(report.role||'Offer assessment')} · ${escape(dateLabel(report.createdAt))}</p></div><div class="report-item-actions"><span class="risk-pill">${escape(report.level)} risk</span><button class="button secondary" data-view-report="${escape(report.id)}">View report <i>${icon('arrow-right')}</i></button><button class="icon-button" data-delete-report="${escape(report.id)}" aria-label="Delete ${escape(report.company||'internship')} assessment"><i>${icon('trash')}</i></button></div></article>`).join('')}</div>`:emptyState('Your first report is one check away.','Analyze an internship offer to see your results here and revisit the evidence whenever you need.')}<h2 class="reports-section-title">Offers submitted for review</h2>${list(community.reports).length?`<div class="report-list">${community.reports.map(item=>`<article class="card community-item"><i>${icon('flag')}</i><div><h3>${escape(item.company)}</h3><p>${escape(item.reason)} · ${escape(dateLabel(item.createdAt))}</p><p>${escape(item.details)}</p></div><span class="pending-pill">Pending review · private</span></article>`).join('')}</div>`:emptyState('No offers submitted for review.','You can flag an offer from its assessment. Submissions stay private and are not published as community warnings.',false)}`;
    target.querySelectorAll('[data-view-report]').forEach(button=>button.addEventListener('click',()=>{currentReport=reportsCache.find(report=>report.id===button.dataset.viewReport);if(currentReport){renderResult(currentReport);location.hash='result';}}));
    target.querySelectorAll('[data-delete-report]').forEach(button=>button.addEventListener('click',()=>deleteReport(button.dataset.deleteReport)));
  } catch(error) {if(sequence===routeSequence){target.innerHTML=errorState(error.message);target.querySelector('[data-retry]').addEventListener('click',()=>loadReports(routeSequence));}}
}

async function deleteReport(id) {
  const dialog=$('#delete-dialog');dialog.returnValue='';dialog.showModal();
  const answer=await new Promise(resolve=>dialog.addEventListener('close',()=>resolve(dialog.returnValue),{once:true}));
  if(answer!=='delete')return;
  try {await api(`/api/reports/${encodeURIComponent(id)}`,{method:'DELETE'});if(currentReport?.id===id)currentReport=null;toast('Assessment deleted.');loadReports(routeSequence);}
  catch(error){toast(error.message);}
}

async function loadOpportunities(sequence) {
  $('#opportunities-content').innerHTML='<div class="loading-state">Loading opportunities…</div>';
  try {const data=await api('/api/opportunities');if(sequence!==routeSequence)return;opportunities=list(data.opportunities);renderOpportunities();}
  catch(error){if(sequence===routeSequence){$('#opportunities-content').innerHTML=errorState(error.message);$('#opportunities-content [data-retry]').addEventListener('click',()=>loadOpportunities(routeSequence));}}
}
function renderOpportunities() {
  const query=$('#opportunity-search').value.trim().toLowerCase(),type=$('#opportunity-type').value;
  const selected=opportunities.filter(item=>(`${item.company} ${item.role} ${item.description} ${item.location}`.toLowerCase().includes(query))&&(type==='all'||String(item.type).toLowerCase()===type.toLowerCase()));
  $('#opportunities-content').innerHTML=selected.length?selected.map(item=>{const url=safeLink(item.url);return `<article class="card opportunity-card"><div class="opportunity-logo">${escape(String(item.company||'I').slice(0,1))}</div><h2>${escape(item.role)}</h2><div class="opportunity-company">${escape(item.company)}</div><div class="opportunity-tags"><span class="tag">${escape(item.location)}</span><span class="tag">${escape(item.type)}</span></div><p>${escape(item.description)}</p><div class="opportunity-status">${item.reviewStatus==='reviewed'?`Details reviewed${item.checkedAt?' · '+escape(dateLabel(item.checkedAt)):''}`:'Demo entry · not a verified vacancy'}</div>${list(item.checks).length?`<ul class="opportunity-checks">${item.checks.map(check=>`<li>${escape(typeof check==='string'?check:check.label||check.detail||'')}</li>`).join('')}</ul>`:''}${url?`<a href="${escape(url)}" target="_blank" rel="noopener noreferrer">Visit careers page <i>${icon('arrow-up-right')}</i></a>`:'<p class="opportunity-status">Application link unavailable</p>'}</article>`;}).join(''):emptyState('No matching opportunities.','Try another company name, role, or category.',false);
}

function openCommunityDialog(){if(!currentReport)return;$('#community-form').reset();$('#report-company').value=currentReport.company||'';$('#community-error').hidden=true;$('#community-dialog').showModal();}
async function submitCommunity(event){event.preventDefault();const form=new FormData(event.currentTarget);const button=$('#community-submit');if(button.disabled)return;button.disabled=true;$('#community-error').hidden=true;try{await api('/api/community',{method:'POST',body:JSON.stringify({company:form.get('company').trim(),reason:form.get('reason'),details:form.get('details').trim(),analysisId:currentReport?.id})});$('#community-dialog').close();toast('Offer submitted. It is private and pending review.');}catch(error){$('#community-error').textContent=error.message;$('#community-error').hidden=false;}finally{button.disabled=false;}}
function downloadReport(){if(!currentReport)return;const blob=new Blob([JSON.stringify(currentReport,null,2)],{type:'application/json'});const url=URL.createObjectURL(blob);const link=document.createElement('a');link.href=url;link.download=`internguard-report-${String(currentReport.id||'assessment').replace(/[^a-z0-9_-]/gi,'').slice(0,60)}.json`;document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);toast('Your report is ready to download.');}

hydrateIcons();
$('.form-tabs').addEventListener('keydown',event=>{if(['ArrowLeft','ArrowRight','Home','End'].includes(event.key)){event.preventDefault();setInputMode(event.key==='Home'?'paste':event.key==='End'?'details':inputMode==='paste'?'details':'paste',true);}});
$$('.form-tab').forEach(tab=>tab.addEventListener('click',()=>setInputMode(tab.dataset.input)));
$$('[data-example]').forEach(button=>button.addEventListener('click',()=>{setInputMode('paste');$('#offer-text').value=examples[button.dataset.example];$('#character-count').textContent=`${$('#offer-text').value.length.toLocaleString()} / 20,000`;$('#offer-text').focus();toast('Fictional example loaded. Select Analyze offer to see its assessment.');}));
$('#offer-text').addEventListener('input',event=>{$('#character-count').textContent=`${event.target.value.length.toLocaleString()} / 20,000`;});
$('#offer-form').addEventListener('submit',submitOffer);
$('#download-report').addEventListener('click',downloadReport);
$('#report-offer').addEventListener('click',openCommunityDialog);
$('#close-community').addEventListener('click',()=>$('#community-dialog').close());
$('#community-form').addEventListener('submit',submitCommunity);
$('#opportunity-search').addEventListener('input',renderOpportunities);
$('#opportunity-type').addEventListener('change',renderOpportunities);
window.addEventListener('hashchange',navigate);
setInputMode('paste');
navigate();

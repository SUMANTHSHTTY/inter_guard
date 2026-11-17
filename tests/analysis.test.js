import test from 'node:test';
import assert from 'node:assert/strict';
import { analyzeOffer } from '../src/analysis.js';
const normal = { company:'Example Labs', role:'Frontend engineering intern', senderEmail:'careers@example.com', companyWebsite:'https://example.com', applicationUrl:'https://careers.example.com/internships', text:'Build accessible web interfaces with our engineering team for three months. Selection includes a portfolio review and interview. No application fees are required.' };
const ids = report => report.signals.map(s=>s.id);

test('normal offer gets low score without suggesting authenticity is established',()=>{
 const report=analyzeOffer(normal);
 assert.equal(report.score,0); assert.equal(report.level,'Low'); assert.match(report.summary,/unverified/); assert.equal(report.checks.find(c=>c.label==='Company identity').status,'unknown');
});
test('payment, time pressure, guarantee and mismatched domains combine into high risk',()=>{
 const report=analyzeOffer({...normal,senderEmail:'recruiter@gmail.com',applicationUrl:'https://example.com.hiring-fees.net',text:'Congratulations! Guaranteed selection, no interview. Pay a registration fee of Rs 999 immediately to secure your internship. Send your Aadhaar and bank details today.'});
 assert.equal(report.level,'High'); assert.ok(report.score<=100); for(const id of ['payment','urgency','guarantee','email-mismatch','link-mismatch','sensitive-data']) assert.ok(ids(report).includes(id),id);
});
test('negated fee claims do not become payment signals',()=>{
 for(const phrase of ['No registration fee is required.','We never ask you to pay any fee.','You do not need to pay a registration fee.','Registration fees are not required.','There is no payment required.','We will not ask for any payment.']) assert.ok(!ids(analyzeOffer({...normal,text:normal.text+' '+phrase})).includes('payment'),phrase);
});
test('negative fee clause does not hide a contrasting payment request',()=>{
 const result=analyzeOffer({...normal,text:'No application fee, but pay a security deposit of Rs 1,000 to reserve your place. Build websites for three months after an interview.'});
 assert.ok(ids(result).includes('payment'));
});
test('all links in text are checked, including a dangerous second link',()=>{
 const result=analyzeOffer({...normal,applicationUrl:'',text:normal.text+' Visit https://example.com and then http://bit.ly/urgent-apply.'});
 assert.ok(ids(result).includes('short-link')); assert.ok(ids(result).includes('insecure-link')); assert.ok(ids(result).includes('link-mismatch')); assert.match(result.checks.find(c=>c.label==='Application links').detail,/2 unique/);
});
test('subdomains of common multi-part suffixes align; lookalike suffixes do not',()=>{
 const matching=analyzeOffer({...normal,senderEmail:'hr@jobs.example.co.in',companyWebsite:'https://www.example.co.in',applicationUrl:'https://careers.example.co.in/roles'});
 assert.ok(!ids(matching).includes('email-mismatch')); assert.ok(!ids(matching).includes('link-mismatch'));
 const spoof=analyzeOffer({...normal,senderEmail:'hr@notexample.co.in',companyWebsite:'https://example.co.in',applicationUrl:'https://example.co.in.evil.com/roles'});
 assert.ok(ids(spoof).includes('email-mismatch')); assert.ok(ids(spoof).includes('link-mismatch'));
});
test('userinfo, IP and punycode URLs are explained as suspicious structure',()=>{
 for(const link of ['https://example.com@evil.net/apply','https://127.0.0.1/apply','https://xn--exampl-gva.com/apply']) assert.ok(ids(analyzeOffer({...normal,applicationUrl:link})).includes('unusual-link'),link);
});
test('large monthly stipend is flagged but annual stipend and ordinary amount are not',()=>{
 assert.ok(ids(analyzeOffer({...normal,stipend:'₹1,50,000 per month'})).includes('stipend'));
 assert.ok(ids(analyzeOffer({...normal,stipend:'INR 1.5 lakh per month'})).includes('stipend'));
 assert.ok(!ids(analyzeOffer({...normal,stipend:'₹1,50,000 per year'})).includes('stipend'));
 assert.ok(!ids(analyzeOffer({...normal,stipend:'₹15,000 per month'})).includes('stipend'));
});
test('missing details remain unknown rather than being marked verified',()=>{
 const result=analyzeOffer({text:'We have an internship opening. Contact our team to know more.'});
 assert.equal(result.checks.find(c=>c.label==='Sender domain').status,'unknown'); assert.equal(result.checks.find(c=>c.label==='Application links').status,'unknown'); assert.ok(result.coverage.missing.includes('company')); assert.ok(ids(result).includes('vague-role'));
});
test('explicit bad URLs, oversized and non-string input are rejected',()=>{
 assert.throws(()=>analyzeOffer({text:'short'}),/30 characters/);
 assert.throws(()=>analyzeOffer({...normal,applicationUrl:'javascript:alert(1)'}),/http or https/);
 assert.throws(()=>analyzeOffer({...normal,companyWebsite:'not a URL'}),/http or https/);
 assert.throws(()=>analyzeOffer({...normal,text:'a'.repeat(20001)}),/too long/);
 assert.throws(()=>analyzeOffer({...normal,company:{name:'test'}}),/must be text/);
 assert.throws(()=>analyzeOffer({...normal,senderEmail:'broken@'}),/valid sender email/);
});
test('bare domain fields are accepted, malformed links in text do not crash',()=>{
 const report=analyzeOffer({...normal,companyWebsite:'example.com',applicationUrl:'careers.example.com',text:normal.text+' https://[invalid www..bad.test'});
 assert.equal(report.level,'Low');
});
test('report contains evidence, transparent score contribution, and useful next steps',()=>{
 const result=analyzeOffer({...normal,text:'Pay a registration fee of INR 999 immediately for guaranteed selection without any screening.'});
 assert.equal(result.score,Math.min(100,result.signals.reduce((n,s)=>n+s.points,0))); assert.ok(result.id); assert.ok(result.createdAt); for(const s of result.signals) for(const field of ['evidence','explanation','recommendation']) assert.ok(s[field]); assert.ok(result.recommendations.length);
});

test('conditional fee negation does not hide a later required fee',()=>{
 const result=analyzeOffer({...normal,text:'Do not pay until you are selected; afterward a registration fee is required. Work with our engineering team for three months.'});
 assert.ok(ids(result).includes('payment'));
});
test('negated guarantee and sensitive-data advice are not requests',()=>{
 const result=analyzeOffer({...normal,text:normal.text+' We cannot guarantee a position. You are not guaranteed selection. Never share your OTP or password.'});
 assert.ok(!ids(result).includes('guarantee')); assert.ok(!ids(result).includes('sensitive-data'));
});
test('protocol-relative links and bare shortened URLs are checked',()=>{
 const result=analyzeOffer({...normal,text:normal.text+' Apply at //evil.example/apply or bit.ly/promo.'});
 assert.ok(ids(result).includes('link-mismatch')); assert.ok(ids(result).includes('short-link'));
});

test('clear labels in pasted text populate report fields and comparisons',()=>{
 const result=analyzeOffer({text:'Company: Example Labs\nRole: Software intern\nContact: support@unrelated.test\nFrom: Hiring Team <careers@example.com>\nOfficial website: https://example.com\nApplication link: https://careers.example.com/jobs\nStipend: INR 150000 per month\nBuild software with engineers for three months after an interview.'});
 assert.equal(result.company,'Example Labs'); assert.equal(result.role,'Software intern'); assert.ok(ids(result).includes('stipend')); assert.ok(!ids(result).includes('email-mismatch')); assert.equal(result.checks.find(c=>c.label==='Sender domain').status,'pass');
});
test('explicit form fields override text labels and malformed labeled URLs do not throw',()=>{
 const result=analyzeOffer({...normal,text:'Company: Another Company\nRole: Product designer\nCompany website: javascript:alert(1)\nSender: hiring@another.test\nBuild software during a three month internship and interview.'});
 assert.equal(result.company,normal.company); assert.equal(result.role,normal.role); assert.equal(result.checks.find(c=>c.label==='Sender domain').status,'pass');
 assert.doesNotThrow(()=>analyzeOffer({text:'Company: Example Labs\nCompany website: not a URL\nBuild software over three months after an interview.'}));
});
test('unrelated negative claims do not hide payment and sensitive-data requests',()=>{
 assert.ok(ids(analyzeOffer({text:'No interview is required and pay a registration fee of ₹999 to join this internship.'})).includes('payment'));
 assert.ok(ids(analyzeOffer({text:'We do not charge a fee, and you must share your OTP and password to complete registration.'})).includes('sensitive-data'));
});
test('shared hosting tenants do not establish domain alignment',()=>{
 const report=analyzeOffer({...normal,senderEmail:'hr@legit.github.io',companyWebsite:'https://legit.github.io',applicationUrl:'https://attacker.github.io/apply'});
 assert.ok(ids(report).includes('link-mismatch'));
 const suffix=analyzeOffer({...normal,companyWebsite:'https://co.in'});
 assert.equal(suffix.checks.find(c=>c.label==='Sender domain').status,'unknown');
});

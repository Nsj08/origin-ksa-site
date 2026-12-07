'use strict';

const words = {
  en: {
    heading: 'Buyer session', intro: 'Use this on the moderator’s device. The buyer uses the site on a separate tab or device. Entries stay here until you download a CSV.',
    consentHeading: 'Participant consent', consentScript: 'Read aloud: “I’m testing the website. You can stop whenever you like. May I record anonymous task outcomes and times? Separately, may I include your results in pooled totals? Please leave out names and confidential purchasing details.”',
    consentYes: 'The participant agreed to anonymous session notes. Unchecking this clears this session.',
    shareYes: 'May these results be included in shared totals?', permitted: 'Yes, include anonymous totals', privateOnly: 'No permission to share; private session only', sessionDetails: 'Session details',
    codes: 'Use a new session code each time. Reuse the same anonymous business code for a returning business. Keep rehearsal downloads separate from real sessions.',
    sessionCode: 'Session code', businessCode: 'Business code', when: 'Session date', version: 'Version tested', locale: 'Buyer’s test language', device: 'Buyer’s device',
    choose: 'Choose…', phone: 'Phone', tablet: 'Tablet', desktop: 'Computer', taskHeading: 'Buyer tasks',
    scoring: 'Read each prompt without giving the answer. Start the timer as the buyer begins. Record independent success only when they meet the criterion without a hint. Leave timing blank if you missed it.',
    titles: ['Find the product group','Check the manufacturing evidence','Prepare a supplier enquiry'],
    prompts: ['“You need a two-inch check valve. Find the relevant group and tell me the code.”','“A customer wants a locally made gate valve. Show me the evidence and tell me what you still need from the supplier.”','“Prepare a message for a supplier asking for what you need to verify the model. Stop before sending it.”'],
    rubrics: ['Look for 848130 and an explanation of why it fits.','Look for a source about the Saudi facility and recognition that the exact model still needs evidence.','Look for a usable printed or copied request and at least one relevant document or factory detail.'],
    result: 'Observed outcome', success: 'Completed independently', assisted: 'Completed with help', blocked: 'Could not complete', skipped: 'Skipped',
    start: 'Start timer', stop: 'Stop timer', resetTime: 'Clear time', untimed: 'Time unrecorded', save: 'Download session CSV', clear: 'Clear session',
    clearConfirm: 'Discard the current entries and start a blank session?', stopped: 'Session cleared.', missing: 'Complete the highlighted field before saving.',
    tooLong:'Clear any timer longer than 24 hours and leave the time unrecorded.', stopFirst:'Stop the running timer before continuing.', saved: 'CSV download requested. Keep it in your private session folder. Start with a new session code next time.',
  },
  ar: {
    heading: 'جلسة تجربة مع مشترٍ', intro: 'افتح هذه الصفحة على جهازك بصفتك مدير الجلسة. يجرّب المشتري الموقع في تبويب آخر أو على جهازه. تبقى البيانات في هذه الصفحة حتى تنزّل ملف الجلسة.',
    consentHeading: 'موافقة المشارك', consentScript: 'اقرأ للمشارك: «أختبر الموقع، وتقدر توقف متى ما حبيت. هل تسمح أسجّل نتائج المهام والوقت من دون اسمك؟ وهل تسمح أدخل نتائجك ضمن الأرقام الإجمالية المنشورة؟ نرجو عدم ذكر الأسماء أو تفاصيل المشتريات السرية.»',
    consentYes: 'وافق المشارك على تدوين نتائج الجلسة دون اسمه. إلغاء هذا الخيار يمسح بيانات الجلسة الحالية.',
    shareYes: 'هل وافق المشارك على إدراج نتائجه ضمن الإجماليات المنشورة؟', permitted: 'نعم، وافق على مشاركة الإجماليات دون اسمه', privateOnly: 'لم يأذن بالنشر، تُحفظ الجلسة للاستخدام الخاص فقط', sessionDetails: 'بيانات الجلسة',
    codes: 'اختر رمزًا جديدًا لكل جلسة. إذا شاركت المنشأة مرة أخرى، استخدم رمزها السابق دون ذكر اسمها. احفظ ملفات التدريب منفصلة عن الجلسات الفعلية.',
    sessionCode: 'رمز الجلسة', businessCode: 'رمز المنشأة', when: 'تاريخ الجلسة', version: 'نسخة الموقع المختبرة', locale: 'لغة تجربة المشتري', device: 'جهاز المشتري',
    choose: 'اختر…', phone: 'جوّال', tablet: 'جهاز لوحي', desktop: 'حاسب', taskHeading: 'مهام المشتري',
    scoring: 'اقرأ المطلوب دون تلميح للإجابة. ابدأ التوقيت عندما يبدأ المشتري. سجّل «أكمل المهمة دون مساعدة» فقط إذا تحقّق المطلوب دون تلميح. اترك الوقت فارغًا إذا فاتك قياسه.',
    titles: ['تحديد فئة المنتج','التحقق من دليل التصنيع','تجهيز استفسار للمورّد'],
    prompts: ['«تحتاج صمام عدم رجوع مقاس بوصتين. ابحث عن الفئة المناسبة واذكر رمزها.»','«يطلب عميل صمامًا بوابيًا مصنوعًا في السعودية. أرني الدليل واذكر ماذا تحتاج أن تطلب من المورّد.»','«جهّز رسالة تطلب فيها من المورّد ما تحتاجه للتحقّق من الطراز. توقّف قبل الإرسال.»'],
    rubrics: ['تحقّق من الوصول إلى الرمز 848130 وشرح سبب الاختيار.','تحقّق من الوصول إلى مصدر عن المصنع السعودي، ومن إدراك أن الطراز المحدد يحتاج إلى إثبات.','تحقّق من تجهيز طلب قابل للنسخ أو الطباعة يتضمن مستندًا مناسبًا واحدًا على الأقل أو معلومات عن المصنع.'],
    result: 'ما الذي حدث؟', success: 'أكمل المهمة دون مساعدة', assisted: 'أكمل المهمة بمساعدة', blocked: 'تعذّر عليه إكمال المهمة', skipped: 'تجاوز المهمة',
    start: 'بدء التوقيت', stop: 'إيقاف التوقيت', resetTime: 'مسح الوقت', untimed: 'لم يُسجّل الوقت', save: 'تنزيل ملف الجلسة', clear: 'مسح الجلسة',
    clearConfirm: 'هل تريد مسح هذه البيانات والبدء بجلسة فارغة؟', stopped: 'مُسحت بيانات الجلسة.', missing: 'أكمل الحقل المحدّد قبل الحفظ.',
    tooLong:'امسح أي توقيت تجاوز 24 ساعة واترك الوقت غير مسجّل.', stopFirst: 'أوقف المؤقّت الجاري أولًا.', saved: 'طُلب تنزيل ملف الجلسة. احفظه في مجلد الجلسات الخاص واستخدم رمزًا جديدًا للجلسة التالية.',
  },
};

const byId = id => document.getElementById(id);
const outcomes = ['success','assisted','blocked','skipped'];
let language = 'en';
let changed = false;
let statusKey = '';
function element(tag, className) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  return node;
}
function button(action) {
  const node = element('button');
  node.type = 'button';
  node.addEventListener('click', action);
  return node;
}
function option(value) {
  const node = element('option');
  node.value = value;
  return node;
}
function say(key) {
  statusKey = key;
  byId('status').textContent = words[language][key] || '';
}
function localDate() {
  const today = new Date();
  return [today.getFullYear(),String(today.getMonth()+1).padStart(2,'0'),String(today.getDate()).padStart(2,'0')].join('-');
}
const tasks = Array.from({length:3}, (_,i) => {
  const block = element('div','task');
  const title = element('h3'), prompt = element('p'), criterion = element('p','hint');
  const label = element('label','control'), labelText = element('span');
  const select = element('select');
  select.required = true;
  select.id = 'task' + (i+1);
  labelText.id = select.id + '-label';
  title.id = select.id + '-title';
  select.setAttribute('aria-labelledby',title.id+' '+labelText.id);
  select.append(...['',...outcomes].map(option));
  label.append(labelText,select);
  const timing = element('div','timing'), time = element('output');
  const timer = button(() => {
    if (task.started === null) {
      if (tasks.some(t => t.started !== null)) return say('stopFirst');
      task.started = performance.now();
    } else {
      task.seconds = Math.max(1,Math.round((performance.now()-task.started)/1000));
      task.started = null;
    }
    changed = true;
    say('');
    paintTimes();
  });
  const erase = button(() => { task.seconds=null; changed=true; paintTimes(); });
  const task = {title,prompt,criterion,labelText,select,time,timer,erase,started:null,seconds:null};
  select.addEventListener('change', () => {
    if (select.value === 'skipped') { task.started=null; task.seconds=null; }
    paintTimes();
  });
  timing.append(task.timer,task.erase,time);
  block.append(title,prompt,criterion,label,timing);
  byId('task-list').append(block);
  return task;
});
function paintTimes() {
  const t=words[language];
  for (const row of tasks) {
    const running=row.started !== null;
    row.timer.textContent=running ? t.stop : t.start;
    row.timer.disabled=row.select.value==='skipped' || (!running && (row.seconds!==null || tasks.some(other=>other.started!==null)));
    row.timer.setAttribute('aria-label',row.title.textContent+' · '+row.timer.textContent);
    row.erase.textContent=t.resetTime;
    row.erase.setAttribute('aria-label',row.title.textContent+' · '+t.resetTime);
    row.erase.disabled=running || row.seconds===null;
    const sec=running ? Math.floor((performance.now()-row.started)/1000) : row.seconds;
    row.time.textContent=sec===null ? t.untimed : Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0');
  }
}
function translate() {
  const t=words[language];
  document.documentElement.lang=language;
  document.documentElement.dir=language==='ar' ? 'rtl' : 'ltr';
  document.title='Origin KSA · '+t.heading;
  for (const node of document.querySelectorAll('[data-text]')) node.textContent=t[node.dataset.text];
  byId('language').lang=language==='ar' ? 'en' : 'ar';
  byId('language').textContent=language==='ar' ? 'English' : 'العربية';
  tasks.forEach((task,i)=>{
    task.title.textContent=t.titles[i];
    task.prompt.textContent=t.prompts[i];
    task.criterion.textContent=t.rubrics[i];
    task.labelText.textContent=t.result;
    for(const opt of task.select.options) opt.textContent=t[opt.value||'choose'];
  });
  paintTimes();
  say(statusKey);
}
function gate() {
  const locked=!byId('consent').checked;
  for(const id of ['share','session','tasks','save']) byId(id).disabled=locked;
}
function clearAll() {
  for(const id of ['sid','bid','locale','device']) byId(id).value='';
  byId('date').max=localDate();
  byId('date').value=byId('date').max;
  byId('version').value='pilot-1';
  byId('consent').checked=false;
  byId('share').value='';
  for(const task of tasks) { task.select.value=''; task.started=null; task.seconds=null; }
  changed=false;
  gate(); paintTimes(); say('stopped');
}
byId('consent').addEventListener('change',()=>{ if(byId('consent').checked){gate();say('');}else{clearAll();} });
byId('clear').addEventListener('click',()=>{ if(!changed||window.confirm(words[language].clearConfirm)) clearAll(); });
byId('language').addEventListener('click',()=>{language=language==='en'?'ar':'en';translate();});
document.addEventListener('input',()=>{changed=true; say('');});
window.addEventListener('beforeunload',event=>{if (changed && byId('consent').checked) event.preventDefault();});
byId('save').addEventListener('click',()=>{
  if(!byId('consent').checked) return;
  if(tasks.some(t=>t.started!==null)) return say('stopFirst');
  if(tasks.some(t=>t.seconds!==null && t.seconds>86400)) return say('tooLong');
  const inputs=[byId('share'),...document.querySelectorAll('#session input, #session select, #tasks select')];
  for(const input of inputs) {
    if(!input.reportValidity()) { input.focus(); say('missing'); return; }
  }
  const header=['session_id','business_id','date','version','locale','device','consent','share_aggregate','task1','task1_seconds','task2','task2_seconds','task3','task3_seconds','notes'];
  const values=['sid','bid','date','version','locale','device'].map(id=>byId(id).value);
  values.push('yes',byId('share').value);
  tasks.forEach(task=>values.push(task.select.value,task.seconds??''));
  values.push('');
  const file=new Blob([header.join(',')+'\r\n'+values.join(',')+'\r\n'],{type:'text/csv;charset=utf-8'});
  const link=element('a');
  link.href=URL.createObjectURL(file);
  link.download=byId('sid').value+'.csv';
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(()=>URL.revokeObjectURL(link.href),5000);
  changed=false; say('saved');
});
setInterval(()=>{ if(tasks.some(t=>t.started!==null)) paintTimes(); },1000);
clearAll(); say(''); translate();

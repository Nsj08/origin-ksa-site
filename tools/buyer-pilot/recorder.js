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
    heading: 'جلسة تجربة الموقع مع المشتري', intro: 'افتح هذه الصفحة على جهازك لإدارة الجلسة. يجرّب المشتري الموقع في تبويب آخر أو على جهاز آخر. تبقى الملاحظات في هذه الصفحة إلى أن تنزّلها في ملف CSV.',
    consentHeading: 'موافقة المشارك', consentScript: 'اقرأ للمشارك: «أنا أختبر الموقع، وتقدر توقف متى ما حبيت. تسمح لي أدوّن نتيجة كل مهمة وكم أخذت منك، من دون ما أسجّل اسمك؟» ثم اسأله على حدة: «تسمح لي أضمّ نتائجك لنتائج بقية المشاركين وأنشر الأرقام الإجمالية؟ ما راح أذكر اسمك أو اسم المنشأة. خلّنا نستخدم أمثلة ما فيها أسماء أو تفاصيل مشتريات سرّية.»',
    consentYes: 'وافق المشارك على تدوين نتائج الجلسة من دون اسمه. إذا أزلت علامة الاختيار، تُمسح بيانات هذه الجلسة.',
    shareYes: 'هل وافق المشارك على إدراج نتائجه ضمن الأرقام الإجمالية المنشورة؟', permitted: 'نعم، وافق على إدراج نتائجه من دون اسمه', privateOnly: 'لا، تبقى نتائج الجلسة خاصة', sessionDetails: 'تفاصيل الجلسة',
    codes: 'اختر رمزًا جديدًا لكل جلسة. إذا شاركت المنشأة مرة أخرى، فاستخدم رمزها السابق. احتفظ بملفات التدريب في مجلد منفصل عن ملفات الجلسات الفعلية.',
    sessionCode: 'رمز الجلسة', businessCode: 'رمز المنشأة', when: 'تاريخ الجلسة', version: 'نسخة الموقع المستخدمة', locale: 'اللغة التي اختارها المشتري', device: 'جهاز المشتري',
    choose: 'اختر…', phone: 'جوّال', tablet: 'جهاز لوحي', desktop: 'حاسوب', taskHeading: 'مهام المشتري',
    scoring: 'اقرأ المطلوب من دون تلميح إلى الإجابة. شغّل المؤقّت عندما يبدأ المشتري المهمة. اختر «أكمل المهمة دون مساعدة» إذا حقق المشتري المطلوب من دون تلميح. إذا فاتك قياس الوقت، فاتركه فارغًا.',
    titles: ['العثور على فئة المنتج','التحقق من دليل التصنيع','إعداد استفسار للمورّد'],
    prompts: ['«تحتاج صمام عدم رجوع مقاس بوصتين. وين تلقى فئته في الموقع؟ ووش رمزها؟»','«عميل يبي صمام بوابي مصنوع في السعودية. ورّني وش تقدر تتحقق منه هنا، ووش باقي تحتاج تطلبه من المورّد؟»','«جهّز رسالة للمورّد تطلب فيها اللي تحتاجه عشان تتحقق من الطراز المعروض. إذا جهزت الرسالة، وقف قبل ما ترسلها.»'],
    rubrics: ['يصل المشتري إلى الرمز 848130 ويشرح سبب اختياره هذه الفئة.','يعثر المشتري على مصدر عن المصنع في السعودية، ويوضّح أنه يحتاج إلى دليل يخصّ الطراز المطلوب.','يجهّز المشتري استفسارًا يصلح للإرسال وينسخه أو يطبعه. يطلب فيه مستندًا مناسبًا أو معلومة محددة عن المصنع على الأقل.'],
    result: 'نتيجة المهمة', success: 'أكمل المهمة دون مساعدة', assisted: 'أكمل المهمة بمساعدة', blocked: 'تعذّر عليه إكمال المهمة', skipped: 'تخطّى المهمة',
    start: 'بدء التوقيت', stop: 'إيقاف التوقيت', resetTime: 'مسح الوقت', untimed: 'لم يُسجّل الوقت', save: 'تنزيل ملف الجلسة بصيغة CSV', clear: 'مسح بيانات الجلسة',
    clearConfirm: 'هل تريد مسح بيانات الجلسة الحالية والبدء من جديد؟', stopped: 'مُسحت بيانات الجلسة.', missing: 'أكمل الحقل المحدّد قبل الحفظ.',
    tooLong: 'إذا تجاوز الوقت المسجّل 24 ساعة، فامسحه واترك وقت المهمة فارغًا.', stopFirst: 'أوقف المؤقّت أولًا.', saved: 'بعد اكتمال التنزيل، احفظ الملف في مجلد الجلسات الخاص بك. استخدم رمزًا جديدًا في الجلسة التالية.',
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
  const version=byId('version');
  version.value=version.defaultValue;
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

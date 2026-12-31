window.DEFAULT_LOGO_SRC = './assets/nea-logo.png';

const ELDERLY_WHEELCHAIR_SVG = `
  <svg viewBox="0 0 80 150" class="w-full h-full">
    <path d="M24 62v38h32l8 26" stroke="#0f2942" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
    <circle cx="32" cy="116" r="21" fill="#e2e8f0" stroke="#0f2942" stroke-width="6"/>
    <circle cx="32" cy="116" r="4" fill="#0f2942"/>
    <circle cx="62" cy="130" r="8" fill="#cbd5e1" stroke="#0f2942" stroke-width="3.5"/>
    <path d="M26 52c0-4 5-6 14-6s14 2 14 6l2 42H24l2-42z" fill="#64748b"/>
    <path d="M27 56l-6 26" stroke="#64748b" stroke-width="7" stroke-linecap="round"/>
    <path d="M53 56l7 28" stroke="#64748b" stroke-width="7" stroke-linecap="round"/>
    <circle cx="40" cy="30" r="12.5" fill="#eab676"/>
    <path d="M27.5 27c0-8 5-12 12.5-12s12.5 4 12.5 12c-3-3-6-4.5-12.5-4.5s-9.5 1.5-12.5 4.5z" fill="#e2e8f0"/>
    <rect x="31" y="27.5" width="7" height="4.5" rx="1.2" fill="none" stroke="#334155" stroke-width="1.3"/>
    <rect x="42" y="27.5" width="7" height="4.5" rx="1.2" fill="none" stroke="#334155" stroke-width="1.3"/>
    <path d="M38 29.5h4" stroke="#334155" stroke-width="1.3"/>
    <path d="M34 36q6 3.5 12 0" fill="#f8fafc"/>
  </svg>`;

const CHARACTERS = [
  {
    id: 'male', name: 'ذكر', tag: 'المسار القياسي', tagClass: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    desc: 'يبدأ من طابور المقر الانتخابي بالخارج، ثم يدخل اللجنة لتسليم الهوية والتصويت خلف الساتر والحبر الفسفوري.',
    badgeTitle: 'الناخب الواعي', badgeDesc: 'أتم جميع الخطوات داخل المقر الانتخابي واللجنة بترتيب صحيح.',
    isNiqabi: false, isPriority: false, isAccessible: false,
    fullSvg: `<svg viewBox="0 0 80 150" class="w-full h-full"><rect x="28" y="96" width="10" height="42" rx="4" fill="#1e293b"/><rect x="42" y="96" width="10" height="42" rx="4" fill="#1e293b"/><ellipse cx="32" cy="140" rx="8" ry="4" fill="#0f172a"/><ellipse cx="48" cy="140" rx="8" ry="4" fill="#0f172a"/><path d="M22 50c0-4 6-7 18-7s18 3 18 7l3 48H19l3-48z" fill="#0f2942"/><path d="M35 43l5 12 5-12" fill="#e2e8f0"/><rect x="13" y="50" width="9" height="36" rx="4.5" fill="#0f2942"/><rect x="58" y="50" width="9" height="36" rx="4.5" fill="#0f2942"/><circle cx="17.5" cy="88" r="4.5" fill="#f1c27d"/><circle cx="62.5" cy="88" r="4.5" fill="#f1c27d"/><circle cx="40" cy="26" r="14" fill="#f1c27d"/><path d="M25 26c0-11 6-17 15-17s15 6 15 17c-2-5-6-8-14-8-5 0-9 2-11 8z" fill="#1e293b"/><circle cx="35" cy="26" r="1.8" fill="#0f172a"/><circle cx="45" cy="26" r="1.8" fill="#0f172a"/><path d="M35 33q5 3.5 10 0" stroke="#7c2d12" stroke-width="1.8" fill="none" stroke-linecap="round"/></svg>`
  },
  {
    id: 'female', name: 'أنثى', tag: 'المسار القياسي', tagClass: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    desc: 'تبدأ من خارج المقر الانتخابي في الطابور ثم تُكمل التصويت داخل اللجنة بانتظام.',
    badgeTitle: 'مشاركة فعّالة', badgeDesc: 'التزمت بكل خطوات السرية والنظام داخل وخارج اللجنة.',
    isNiqabi: false, isPriority: false, isAccessible: false,
    fullSvg: `<svg viewBox="0 0 80 150" class="w-full h-full"><path d="M18 36c0-18 9-28 22-28s22 10 22 28c0 11 2 18 4 27-5 3-10 3-14 1v-8H28v8c-4 2-9 2-14-1 2-9 4-16 4-27z" fill="#2c1608"/><rect x="30" y="102" width="8" height="36" rx="4" fill="#1e293b"/><rect x="42" y="102" width="8" height="36" rx="4" fill="#1e293b"/><ellipse cx="33" cy="140" rx="7" ry="4" fill="#0f172a"/><ellipse cx="47" cy="140" rx="7" ry="4" fill="#0f172a"/><path d="M23 48c0-4 6-6 17-6s17 2 17 6l5 56H18l5-56z" fill="#0f766e"/><path d="M33 42l7 10 7-10" fill="#f5cba7"/><rect x="14" y="49" width="8" height="34" rx="4" fill="#0f766e"/><rect x="58" y="49" width="8" height="34" rx="4" fill="#0f766e"/><circle cx="18" cy="85" r="4" fill="#f5cba7"/><circle cx="62" cy="85" r="4" fill="#f5cba7"/><rect x="36" y="37" width="8" height="7" rx="2" fill="#f5cba7"/><circle cx="40" cy="27" r="12.5" fill="#f5cba7"/><path d="M26 27c0-10 6-17 14-17s14 7 14 17c-2-5-6-8-12-8-3 0-6 1-8 3-2-1-4-1-6 1-1 1.2-1.6 2.6-2 4z" fill="#3b2314"/><path d="M24 25c-1 9-1 17 1 25l5-2c-1-7-1-14 0-21z" fill="#3b2314"/><path d="M56 25c1 9 1 17-1 25l-5-2c1-7 1-14 0-21z" fill="#3b2314"/><path d="M31 15c5-3 13-3 18 0" stroke="#5a3825" stroke-width="1.8" fill="none" stroke-linecap="round"/><circle cx="35.5" cy="27.5" r="1.7" fill="#0f172a"/><circle cx="44.5" cy="27.5" r="1.7" fill="#0f172a"/><path d="M36 33.5q4 3 8 0" stroke="#9f1239" stroke-width="1.8" fill="none" stroke-linecap="round"/></svg>`
  },
  {
    id: 'niqabi', name: 'سيدة منتقبة', tag: 'فرع تحقق نسائي خاص 🔒', tagClass: 'bg-purple-50 text-purple-800 border-purple-200',
    desc: 'بعد رئيس اللجنة تتجه إلى ركن التحقق النسائي مع أمين لجنة لمطابقة الهوية في خصوصية تامة.',
    badgeTitle: 'حارسة الخصوصية', badgeDesc: 'أتممت التحقق النسائي الخاص وأدليت بصوتك بنجاح.',
    isNiqabi: true, isPriority: false, isAccessible: false,
    fullSvg: `<svg viewBox="0 0 80 150" class="w-full h-full"><path d="M20 48c0-5 8-7 20-7s20 2 20 7l6 92H14l6-92z" fill="#1e1b4b"/><ellipse cx="32" cy="142" rx="7" ry="3.5" fill="#020617"/><ellipse cx="48" cy="142" rx="7" ry="3.5" fill="#020617"/><rect x="13" y="51" width="9" height="35" rx="4.5" fill="#1e1b4b"/><rect x="58" y="51" width="9" height="35" rx="4.5" fill="#1e1b4b"/><circle cx="17.5" cy="88" r="4" fill="#312e81"/><circle cx="62.5" cy="88" r="4" fill="#312e81"/><path d="M20 46c0-20 8-33 20-33s20 13 20 33v30H20V46z" fill="#312e81"/><rect x="29" y="25" width="22" height="9" rx="4" fill="#f5cba7"/><circle cx="35.5" cy="29.5" r="1.7" fill="#0f172a"/><circle cx="44.5" cy="29.5" r="1.7" fill="#0f172a"/><path d="M25 33h30v26H25z" fill="#1e1b4b"/></svg>`
  },
  {
    id: 'elderly', name: 'كبار السن', tag: 'كرسي متحرك + مرافقة رئيس اللجنة ⚖️', tagClass: 'bg-amber-50 text-amber-800 border-amber-200',
    desc: 'خارج المقر الانتخابي يضعه المنظم على كرسي متحرك ويتجاوز الطابور من اليمين؛ وداخلاً يرافقه رئيس اللجنة مع مسافة سرية تامة.',
    badgeTitle: 'قدوة في المشاركة — بدعم رئيس اللجنة', badgeDesc: 'تجاوزت الطابور بأولوية ومرافقة كاملة مع حفظ سرية صوتك.',
    isNiqabi: false, isPriority: true, isAccessible: true,
    fullSvg: `<svg viewBox="0 0 80 150" class="w-full h-full"><rect x="27" y="96" width="10" height="42" rx="4" fill="#475569"/><rect x="41" y="96" width="10" height="42" rx="4" fill="#475569"/><ellipse cx="31" cy="140" rx="8" ry="4" fill="#1e293b"/><ellipse cx="47" cy="140" rx="8" ry="4" fill="#1e293b"/><path d="M68 84v56" stroke="#7c2d12" stroke-width="4" stroke-linecap="round"/><path d="M62 84c0-4 6-4 6 0" stroke="#7c2d12" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M21 50c0-4 6-7 18-7s18 3 18 7l3 48H18l3-48z" fill="#64748b"/><rect x="13" y="51" width="9" height="35" rx="4" fill="#64748b"/><rect x="56" y="51" width="9" height="35" rx="4" fill="#64748b"/><circle cx="62" cy="86" r="4.2" fill="#eab676"/><circle cx="39" cy="27" r="13.5" fill="#eab676"/><path d="M26 24c0-8 5-13 13-13s13 5 13 13c-3-3-6-5-13-5s-10 2-13 5z" fill="#e2e8f0"/><rect x="30" y="24" width="7" height="5" rx="1.5" fill="none" stroke="#334155" stroke-width="1.4"/><rect x="41" y="24" width="7" height="5" rx="1.5" fill="none" stroke="#334155" stroke-width="1.4"/><path d="M37 26.5h4" stroke="#334155" stroke-width="1.4"/><path d="M33 34q6 4 12 0" fill="#f8fafc"/></svg>`
  },
  {
    id: 'disability', name: 'ذوو الهمم', tag: 'مسار إتاحة + مرافقة رئيس اللجنة ♿', tagClass: 'bg-sky-50 text-sky-800 border-sky-200',
    desc: 'يستخدم مسار الإتاحة على اليمين بالخارج لتجاوز الطابور برفقة المنظم؛ وداخلاً يرافقه رئيس اللجنة مع مسافة سرية تامة.',
    badgeTitle: 'الإتاحة حق للجميع — بدعم رئيس اللجنة', badgeDesc: 'استخدمت مسار الإتاحة مع مساعدة رئيس اللجنة المباشرة وبكل سرية.',
    isNiqabi: false, isPriority: true, isAccessible: true,
    fullSvg: `<svg viewBox="0 0 80 150" class="w-full h-full"><path d="M24 62v38h32l8 26" stroke="#0f2942" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"/><circle cx="32" cy="116" r="21" fill="#e2e8f0" stroke="#0f2942" stroke-width="6"/><circle cx="32" cy="116" r="4" fill="#0f2942"/><circle cx="62" cy="130" r="8" fill="#cbd5e1" stroke="#0f2942" stroke-width="3.5"/><path d="M26 52c0-4 5-6 14-6s14 2 14 6l2 42H24l2-42z" fill="#0284c7"/><path d="M27 56l-6 26" stroke="#0284c7" stroke-width="7" stroke-linecap="round"/><path d="M53 56l7 28" stroke="#0284c7" stroke-width="7" stroke-linecap="round"/><circle cx="21" cy="84" r="4" fill="#f1c27d"/><circle cx="40" cy="30" r="12.5" fill="#f1c27d"/><path d="M27.5 27c0-8 5-12 12.5-12s12.5 4 12.5 12c-3-3-6-4.5-12.5-4.5s-9.5 1.5-12.5 4.5z" fill="#0f172a"/><circle cx="35.5" cy="30" r="1.6" fill="#0f172a"/><circle cx="44.5" cy="30" r="1.6" fill="#0f172a"/><path d="M36 36q4 3 8 0" stroke="#7c2d12" stroke-width="1.6" fill="none"/></svg>`
  },
  {
    id: 'blind',
    name: 'ذوو الإعاقة البصرية',
    tag: 'مرافقة + شرح صوتي 🔊',
    tagClass: 'bg-indigo-50 text-indigo-800 border-indigo-200',
    desc: 'يرافقه مرافق من الباب حتى الخروج مع شرح صوتي لكل محطة وقراءة حيادية للأسماء والرموز مع حفظ السرية التامة.',
    welcomeText: 'أهلًا بك؛ سيرافقك مرافق يشرح كل خطوة صوتيًا مع حفظ سرية اختيارك.',
    badgeTitle: 'صوت واعي ومستقل',
    badgeDesc: 'أتممت التصويت بشرح صوتي كامل للخطوات والرموز مع الحفاظ على سرية الاختيار.',
    category: 'visual_impairment',
    isNiqabi: false,
    isPriority: true,
    isAccessible: true,
    isVisualImpaired: true,
    needsCompanion: true,
    fullSvg: `<svg viewBox="0 0 80 150" class="w-full h-full" aria-hidden="true"><rect x="28" y="96" width="10" height="42" rx="4" fill="#1e293b"/><rect x="42" y="96" width="10" height="42" rx="4" fill="#1e293b"/><ellipse cx="32" cy="140" rx="8" ry="4" fill="#0f172a"/><ellipse cx="48" cy="140" rx="8" ry="4" fill="#0f172a"/><path d="M22 50c0-4 6-7 18-7s18 3 18 7l3 48H19l3-48z" fill="#1e3a5f"/><path d="M35 43l5 12 5-12" fill="#e2e8f0"/><rect x="13" y="50" width="9" height="36" rx="4.5" fill="#1e3a5f"/><rect x="58" y="50" width="9" height="36" rx="4.5" fill="#1e3a5f"/><circle cx="17.5" cy="88" r="4.5" fill="#f1c27d"/><circle cx="62.5" cy="88" r="4.5" fill="#f1c27d"/><circle cx="40" cy="26" r="14" fill="#f1c27d"/><rect x="26" y="21" width="28" height="9" rx="4.5" fill="#0f172a"/><line x1="62" y1="88" x2="75" y2="144" stroke="#e2e8f0" stroke-width="3.2" stroke-linecap="round"/><circle cx="75" cy="144" r="3" fill="#ef4444"/><path d="M35 35q5 3 10 0" stroke="#7c2d12" stroke-width="1.8" fill="none" stroke-linecap="round"/></svg>`
  }
];

window.CHARACTERS = CHARACTERS;

const OUTSIDE_COORDS = {
  start:       { left: '84%', top: '88%' },
  startQueue:  { left: '78%', top: '72%' },
  organizer:   { left: '48%', top: '80%' },
  school_gate: { left: '50%', top: '54%' }
};

const INSIDE_COORDS = {
  start:    { left: '89%', top: '94%' },
  entrance: { left: '82%', top: '86%' },
  judge:    { left: '54%', top: '53%' },
  female:   { left: '79%', top: '56%' },
  booth:    { left: '22%', top: '70%' },
  box:      { left: '50%', top: '88%' },
  ink:      { left: '34%', top: '52%' },
  exit:     { left: '14%', top: '88%' }
};
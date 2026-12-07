// تشغيل: node tests/run-all.js  (يحمّل المنطق الحقيقي من ../index.html ويخرج برمز 1 عند أي فشل)
const fs=require('fs'),path=require('path');
const src=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
const a=src.indexOf('// ===== المنطق'),b=src.indexOf('// ===== الواجهة');
const L=new Function(src.slice(a,b)+';return{validate,metrics,parse,checkReport,quoteOK,quoteStats,clean,masc,DEMO}')();
let pass=0,fail=0;const ok=(n,c)=>{c?pass++:fail++;if(!c)console.log("FAIL",n)};
const W=n=>Array(n).fill("كلمة").join(" "),V={stage:"متوسط",subj:"علوم",goal:"هدف"};
// 1) وحدات
const m=L.metrics(L.DEMO);ok("demo metrics",m.teacherPct===96&&m.open===1&&m.closed===1&&m.maxRun===39);
ok("empty",L.metrics("").words===0);
ok("29 words rejected",L.validate({...V,text:"م: "+W(29)}).includes("قصير"));ok("30 words accepted",L.validate({...V,text:"م: "+W(30)})==="");
ok("3001 rejected",L.validate({...V,text:"م: "+W(3001)}).includes("طويل"));ok("english rejected",L.validate({...V,text:"hello world ".repeat(30)}).includes("بالعربية"));
ok("no stage",L.validate({...V,stage:"",text:"م: "+W(30)})!=="");ok("no goal",L.validate({...V,goal:" ",text:"م: "+W(30)})!=="");ok("long goal",L.validate({...V,goal:"ا".repeat(151),text:"م: "+W(30)})!=="");
const P=L.parse("م: كيف؟\nيا بنات\nط: لا أعرف\nتكملة");ok("speaker inheritance",P[1].who==="م"&&P[3].who==="ط");
ok("alt prefixes",L.parse("المعلمة: كيف؟\nالطالبات: نعم")[1].who==="ط");
ok("dialect open",L.metrics("م: ليش تحتاج الخلية نواة؟").open===1);ok("ascii ?",L.metrics("م: كيف تعمل الخلية?").open===1);
ok("quote diacritics",L.quoteOK("أيضًا","وهي أيضا موجودة"));ok("fabricated quote",!L.quoteOK("جملة غير موجودة","نص آخر"));
ok("report shape bad",!L.checkReport({strengths:[]}));
// 1ب) تنظيف تفريغ يوتيوب (علامات الوقت) ورسالة الطول
let yt=[];for(let i=0;i<300;i++){yt.push(Math.floor(i/6)+":"+String((i%6)*10).padStart(2,"0"));yt.push("جملة من الشرح فيها سبع كلمات تقريبا هنا")}
const ytRaw=yt.join("\n"),cl=L.clean(ytRaw),cw=L.parse(cl.text).reduce((s,x)=>s+x.t.split(/\s+/).length,0);
ok("youtube timestamps removed",cl.removed===300);ok("clean words under limit",cw<=3000&&L.validate({...V,text:cl.text})==="");
ok("inline timestamp stripped",L.clean("0:05 مرحبا بكم").text==="مرحبا بكم");ok("normal text untouched",L.clean("م: درس الساعة الثالثة").removed===0);
ok("long message shows count",L.validate({...V,text:"م: "+W(3100)}).includes("(3100 كلمة)"));
// 2) مجموعة حتمية: نصوص بأعداد معروفة سلفًا
const mk=(tw,tl,sw,o,c)=>{let R=[];for(let i=0;i<tl;i++){let q="";for(let j=0;j<(i==0?o:0);j++)q+=" لماذا "+W(2)+"؟";for(let j=0;j<(i==1?c:0);j++)q+=" هل "+W(2)+"؟";R.push("م: "+W(tw)+q)}if(sw)R.push("ط: "+W(sw));return R.join("\n")};
const det=[[30,3,10,2,1],[20,4,40,3,2],[50,2,5,0,0],[25,5,60,5,0],[15,6,30,0,4],[40,3,0,1,1],[35,4,20,4,3],[60,2,15,2,2]];let dv=0,dm=0;
for(const [tw,tl,sw,o,c] of det){const t=mk(tw,tl,sw,o,c);if(L.validate({...V,text:t})==="")dv++;const mm=L.metrics(t),T=L.parse(t).filter(x=>x.who==="م").reduce((s,x)=>s+x.t.split(/\s+/).length,0),S=L.parse(t).filter(x=>x.who==="ط").reduce((s,x)=>s+x.t.split(/\s+/).length,0);
 if(mm.open===o&&mm.closed===c&&mm.teacherPct===Math.round(T*100/(T+S)))dm++}
ok("deterministic accepted 8/8",dv===8);ok("deterministic metrics 8/8",dm===8);
// 3) حصص الذكاء الاصطناعي (تقارير مولَّدة يدويًا بنفس الأمر)
const C=JSON.parse(fs.readFileSync(path.join(__dirname,'ai-cases.json'),'utf8'));let full=0,qa=0,qt=0,det2=0;
for(const c of C){const acc=L.validate({stage:c.stage,subj:c.subj,goal:c.goal,text:c.text})==="";const s=L.quoteStats(c.rep,c.text);qa+=s.ok;qt+=s.t;
 const sh=c.rep.strengths.length===3&&c.rep.weaknesses.length===3&&c.rep.do.length===3&&c.rep.dont.length===2;if(acc&&sh&&L.checkReport(c.rep)&&s.ok===s.t)full++;
 const bad=JSON.parse(JSON.stringify(c.rep));bad.strengths[0].quote="جملة مختلقة لا وجود لها في الحصة";const s2=L.quoteStats(bad,c.text);if(s2.ok===s2.t-1)det2++}
console.log(`حصص الذكاء الاصطناعي: نجاح كامل ${full}/${C.length} | اقتباسات مطابقة ${qa}/${qt} | اقتباس مختلق مكتشف ${det2}/${C.length}`);
ok("ai full success",full===C.length);ok("ai quotes",qa===qt);ok("fabricated detected",det2===C.length);

// 4) إصلاحات هذا الإصدار: لا مطابقة جزئية داخل الكلمات، ومطابقة الاقتباس مع اختلاف علامات الترقيم
ok("«عليه» ليست سؤالًا مفتوحًا",L.metrics("م: هل تتفق عليه؟").open===0&&L.metrics("م: هل تتفق عليه؟").closed===1);
ok("«تكيّف» ليست «كيف»",L.metrics("م: هل تكيّف النبات مع البيئة؟").open===0);
ok("«ما رأيكم» مفتوح",L.metrics("م: ما رأيكم في الحل؟").open===1);
ok("«وكيف» بحرف العطف مفتوح",L.metrics("م: وكيف نحسبها؟").open===1);
ok("«كيف» في جملة سابقة لا تُحسب",(()=>{const k=L.metrics("م: أوضحت كيف تعمل الخلية. هل فهمتم؟");return k.open===0&&k.closed===1})());
ok("اقتباس يختلف في الترقيم",L.quoteOK("ممتاز لماذا تظنون","ممتاز. لماذا تظنون أن الخلية؟")&&L.quoteOK("هل فهمتم؟","م: هل فهمتم؟"));
// 5) المذكر: بادئات المتحدث، وشبكة الأمان للأسماء، وفحص كل المحتوى
ok("بادئات المذكر",L.parse("المعلم: كيف؟\nالطلاب: نعم")[1].who==="ط"&&L.parse("أستاذ: كيف؟\nطالب: نعم")[1].who==="ط");
ok("masc: ماضٍ مؤنث بالكسرة",L.masc("طرحتِ سؤالًا")==="طرحتَ سؤالًا"&&L.masc("طرحتِ، ثم")==="طرحتَ، ثم");
ok("masc: أسماء",L.masc("صوت الطالبات")==="صوت الطلاب"&&L.masc("للطالبات")==="للطلاب"&&L.masc("أحسنت المعلمة")==="أحسنت المعلم"&&L.masc("من طالبة")==="من طالب");
ok("masc: لا يمس المذكر",L.masc("اطلب من الطالب شرح الخطوات")==="اطلب من الطالب شرح الخطوات");
const FEM=/(الطالبات|طالبات|الطالبة|طالبة|المعلمة|معلمة|أستاذة|يا بنات|\u062A\u0650|(?<![\u0621-\u064A])(?:اكتبن|عليكن|دفاترهن|منهن|فهمتنّ|فهمتن)(?![\u0621-\u064A])|(?<![\u0621-\u064A])ت[\u0621-\u064A]{2,6}ين(?![\u0621-\u064A]))/;
let femHits=[];const chk=(w,s)=>{const m=String(s).match(FEM);if(m)femHits.push(w+": "+m[0])};
chk("DEMO",L.DEMO);for(const c of C){chk("goal",c.goal);chk("text",c.text);for(const k of["strengths","weaknesses","do","dont"])for(const i of c.rep[k]){chk("note",i.note);chk("quote",i.quote)}}
const SR=JSON.parse(fs.readFileSync(path.join(__dirname,'sample-report.json'),'utf8'));for(const k in SR)for(const i of SR[k]){chk("sample note",i.note);chk("sample quote",i.quote)}
if(femHits.length)console.log("صيغ مؤنثة متبقية:",femHits.slice(0,10));
ok("لا صيغ مؤنثة في الواجهة والبيانات",femHits.length===0);
const bodyHtml=src.slice(src.indexOf("<body>"),a),uiJs=src.slice(b);
ok("الواجهة (HTML) خالية من المؤنث",!/(المعلمة|الطالبات|للمعلمة|الطالبة)/.test(bodyHtml));
ok("المؤشرات والأمر بصيغة المذكر",uiJs.includes("نسبة حديث المعلم\"")&&uiJs.includes("بصيغة المذكر دائمًا")&&!uiJs.includes("لمعلمة مرحلة"));
console.log(`PASS ${pass} | FAIL ${fail}`);process.exit(fail?1:0);

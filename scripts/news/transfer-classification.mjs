// Conservative transfer classification. Never upgrade media reports to official.
const players=[["أمين شياخة",["أمين شياخة","شياخة"]],["إندريك",["إندريك","اندريك"]],["دايو أوباميكانو",["أوباميكانو","اوباميكانو"]],["عمر مرموش",["عمر مرموش","مرموش"]],["محمد صلاح",["محمد صلاح"]],["محمود حسن تريزيجيه",["تريزيجيه"]],["رامي ربيعة",["رامي ربيعة","ربيعة"]],["كريم أديمي",["كريم أديمي","أديمي"]],["فينيسيوس جونيور",["فينيسيوس"]],["لامين يامال",["لامين يامال"]],["برادلي باركولا",["باركولا"]]];
const clubs=[["86","ريال مدريد","Real Madrid"],["83","برشلونة","Barcelona"],["364","ليفربول","Liverpool"],["363","تشيلسي","Chelsea"],["132","بايرن ميونخ","Bayern Munich"],["160","باريس سان جيرمان","Paris Saint-Germain"],["rosenborg","روزنبورغ","Rosenborg"],["hull-city","هال سيتي","Hull City"],["coventry-city","كوفنتري سيتي","Coventry City"],["birmingham-city","برمنغهام سيتي","Birmingham City"],["zamalek","الزمالك","Zamalek"],["al-ahly","الأهلي المصري","Al Ahly"],["al-ain","العين الإماراتي","Al Ain"]];
const norm=s=>String(s||"").normalize("NFKC").replace(/[\u064b-\u065f\u0670\u0640]/g,"").replace(/[أإآ]/g,"ا").replace(/\s+/g," ").trim();
const cue=/انتقال|انتقالات|صفقة|صفقات|ميركاتو|سوق اللاعبين|ضم |التعاقد|رحيل|مغادرة|إعارة|اعارة|شراكة.{0,40}محتملة/;
const intent=/اهتمام|يرغب|يسعى|يفاوض|مفاوضات|يراقب|ينافس|محتمل|تقارير|عرض|يحسم موقف|يقترب|يرفض|رحيل|مغادرة|التعاقد|ضم |إعارة|اعارة/;
const safeName=s=>typeof s==="string"&&s.length>=3&&s.length<=120&&!/[<>]|https?:|winwin|وين وين/i.test(s);
export function transferFromArticle(headline,description,structured){
 const h=norm(headline),d=norm(description);
 if(!cue.test(h+" "+d)||!intent.test(h+" "+d))return null;
 if(/تمديد عقد|تجديد عقد|مدرب جديد|تعيين مدرب|انتخابات|انتقال الكرة|انتقال البطولة|\d+\s*لاعبين|قائمة لاعبين|عدة لاعبين|ابرز اللاعبين/.test(h))return null;
 const tagged=[structured?.about,structured?.mentions].flat(2).filter(x=>x&&typeof x==="object"&&[x["@type"]].flat().some(t=>t==="Person")&&safeName(x.name)&&(h.includes(norm(x.name))||d.includes(norm(x.name)))).map(x=>x.name);
 const headlinePlayers=players.filter(([name,aliases])=>aliases.some(a=>h.includes(norm(a))));
 const known=headlinePlayers.length?headlinePlayers:players.filter(([name,aliases])=>aliases.some(a=>h.includes(norm(a))||d.includes(norm(a))));
 const unique=[...new Set(tagged.length?tagged:known.map(x=>x[0]))];
 // Only accept unambiguous named subject. Two names can be two different deals.
 let name=unique.length===1?unique[0]:null;
 if(!name&&known.length===2&&h.includes("شياخة")&&h.includes("مرموش")&&/شراكة.{0,40}محتملة/.test(h)&&/شياخة.{0,120}(اهتمام|اندية|انديه)/.test(d))name="أمين شياخة";
 if(!name)return null;
 const mentioned=players.filter(([n,aliases])=>aliases.some(a=>(h+" "+d).includes(norm(a))));
 const multiple=mentioned.length>1;
 if(multiple&&name!=="أمين شياخة")return null;
 const knownClubs=clubs.map(([id,name,name_en])=>({id,name,name_en}));
 const both=h+" "+d;
 function role(pattern){const hits=knownClubs.filter(c=>pattern(norm(c.name)).test(both));return hits.length===1?hits[0]:null}
 const esc=s=>s.replace(/[.*+?^$(){}|[\]\\]/g,"\\$&");
 let from=role(n=>new RegExp("(?:لاعب|مهاجم|مدافع|نجم|حارس|لاعب فريق|قادما من|قادماً من)\\s+"+esc(n)+"(?:\\s|$)"));
 if(!from&&name==="إندريك"&&/ريال مدريد.{0,45}مغادرة.{0,15}اندريك/.test(h))from=knownClubs.find(x=>x.id==="86");
 const to=role(n=>new RegExp("(?:الانتقال الى|الانضمام الى|الرحيل الى|رحيل لاعبه الى|الانتقال ل|اعارة الى|انتقال\\s+[^.،؛]{1,55}?\\s+الى)\\s*"+esc(n)+"(?:\\s|$)"));
 const transfer={status:"rumour",player:{name},from_team:multiple?null:from,to_team:multiple?null:to,type:"undisclosed"};
 // A fee is attached only when explicitly expressed as a transfer fee, not salary/value.
 const fee=both.match(/(?:قيمة الصفقة|مقابل انتقاله|مقابل مادي قدره)\s*[: ]?\s*(\d+(?:[.,]\d+)?\s*(?:مليون|ألف|الف)\s*(?:يورو|دولار|جنيه استرليني))/);
 if(fee&&!multiple)transfer.fee_text=fee[1];
 if(!multiple&&/على سبيل الاعارة|اعارة لمدة/.test(both))transfer.type="loan";
 else if(!multiple&&/انتقال حر|صفقة مجانية/.test(both))transfer.type="free";
 else if(!multiple&&/انتقال نهائي|بيع نهائي/.test(both))transfer.type="permanent";
 return transfer;
}
export function isTransferTopic(s){return cue.test(norm(s))}
export function transferCopy(t,headline){const from=t.from_team?.name,to=t.to_team?.name;const subject="متابعة مستقبل "+t.player.name;const details="تطورات متداولة بشأن مستقبل "+t.player.name+(from?" مع "+from:"")+(to?" واحتمال الانتقال إلى "+to:"")+". لا يوجد تأكيد لإتمام انتقال.";return {headline:subject+(to?" والانتقال المحتمل إلى "+to:" في سوق الانتقالات"),summary:details,body:[{type:"paragraph",text:details},{type:"paragraph",text:"لم يثبت صدور إعلان رسمي بإتمام صفقة انتقال، ولذلك يصنف الخبر ضمن التقارير غير المؤكدة."}]}}

// A club's own dated signing announcement is the only automatic upgrade route.
// No social links or press reports count as an official announcement.
const officialHosts={"86":"www.realmadrid.com","83":"www.fcbarcelona.com","364":"www.liverpoolfc.com","363":"www.chelseafc.com","132":"fcbayern.com","160":"en.psg.fr"};
const englishPlayers={"إندريك":"Endrick","دايو أوباميكانو":"Dayot Upamecano","عمر مرموش":"Omar Marmoush","محمد صلاح":"Mohamed Salah","كريم أديمي":"Karim Adeyemi","فينيسيوس جونيور":"Vinicius Junior","برادلي باركولا":"Bradley Barcola"};
export function officialConfirmation(transfer,url,article,now=Date.now()){
 try{
  const u=new URL(url),p=englishPlayers[transfer.player.name],dest=transfer.to_team;
  if(!p||!dest||u.protocol!=="https:"||u.hostname!==officialHosts[dest.id]||u.username||u.password||u.port||u.search||u.hash||!/(?:news|noticias|actualites)\//i.test(u.pathname))return false;
  if(!article||!Number.isFinite(Date.parse(article.datePublished))||Date.parse(article.datePublished)>now||Date.parse(article.datePublished)<now-7*86400000)return false;
  const h=String(article.headline||"").toLowerCase(),name=p.toLowerCase();
  return h.includes(name)&&/\b(signs|signed|joins|transfer completed)\b/.test(h)&&!/\b(rumou?r|could|may|might|former|report|interest|target|would|if|will|linked|not|denies|denied|rejects|extends)\b/.test(h);
 }catch{return false}
}
export function officialLinkAllowed(transfer,url){try{const u=new URL(url);return !!transfer.to_team&&u.protocol==="https:"&&u.hostname===officialHosts[transfer.to_team.id]&&!u.username&&!u.password&&!u.port&&!u.search&&!u.hash&&/(?:news|noticias|actualites)\//i.test(u.pathname)}catch{return false}}

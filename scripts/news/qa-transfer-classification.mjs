import assert from "node:assert/strict";
import {transferFromArticle,isTransferTopic,officialConfirmation,officialLinkAllowed} from "./transfer-classification.mjs";
let t=transferFromArticle("تقارير عن انتقال إندريك إلى باريس سان جيرمان","لاعب ريال مدريد قد ينتقل على سبيل الإعارة",{});
assert.equal(t.status,"rumour");assert.equal(t.player.name,"إندريك");assert.equal(t.from_team.name,"ريال مدريد");assert.equal(t.to_team.name,"باريس سان جيرمان");assert.equal(t.type,"loan");
assert.equal(transferFromArticle("رسميا انتقال إندريك إلى باريس سان جيرمان","إعلان إعلامي عن انتقال اللاعب",{}),null);
assert.equal(transferFromArticle("انتقال الكرة إلى منطقة الجزاء","",{}),null);
assert.equal(transferFromArticle("مفاوضات انتقال محمد صلاح وعمر مرموش","",{}),null);
assert.equal(transferFromArticle("تمديد عقد محمد صلاح","انتقالات",{}),null);
assert.equal(transferFromArticle("تقارير انتقال لاعب مجهول","",{}),null);
assert.equal(isTransferTopic("سوق الانتقالات"),true);
console.log("TRANSFER_CLASSIFICATION_PASS");

const now=Date.now(),confirmed={headline:"Endrick signs for Paris Saint-Germain",datePublished:new Date(now-10000).toISOString()};
const official="https://en.psg.fr/news/first-team/endrick-signs";
assert.equal(officialLinkAllowed(t,official),true);
assert.equal(officialConfirmation(t,official,confirmed,now),true);
assert.equal(officialConfirmation(t,"https://www.winwin.com/news/endrick",confirmed,now),false);
assert.equal(officialConfirmation(t,official,{...confirmed,headline:"Endrick could sign"},now),false);
console.log("OFFICIAL_TRANSFER_GUARD_PASS");

assert.equal(transferFromArticle("وكيل تريزيجيه وربيعة يحسم موقفهما من العودة للأهلي","رامي ربيعة لاعب العين الإماراتي، تريزيجيه لاعب الرياض، انتقالات",{}),null);
assert.equal(transferFromArticle("5 لاعبين يراقبهم برشلونة","انتقالات محتملة: كريم أديمي",{}),null);
console.log("AMBIGUOUS_TRANSFER_REJECTION_PASS");

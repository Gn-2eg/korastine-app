import assert from "node:assert/strict";
import fs from "node:fs";
import {auditIdentity} from "./fixture-identity.mjs";
import {pendingName} from "./data-guardian.mjs";
const cases=[
  {
    "comp": "egy",
    "day": "2026-12-08",
    "date": 1796742000000,
    "home": "National Bank",
    "away": "El Gouna FC",
    "displayedHome": "National Bank of Egypt",
    "displayedAway": "El Gouna FC"
  },
  {
    "comp": "egy",
    "day": "2026-12-08",
    "date": 1796742000000,
    "home": "Tala'ea El Gaish",
    "away": "Wadi Degla FC",
    "displayedHome": "El Geish",
    "displayedAway": "Wadi Degla"
  },
  {
    "comp": "egy",
    "day": "2026-12-08",
    "date": 1796752800000,
    "home": "Al Ittihad Alexandria",
    "away": "Al Sharkeyah-ENPPI",
    "displayedHome": "Al Ittihad",
    "displayedAway": "Enppi"
  },
  {
    "comp": "egy",
    "day": "2026-12-09",
    "date": 1796828400000,
    "home": "Petrojet-Suez",
    "away": "Pyramids FC",
    "displayedHome": "Petrojet",
    "displayedAway": "Pyramids FC"
  },
  {
    "comp": "egy",
    "day": "2026-12-09",
    "date": 1796839200000,
    "home": "Zamalek SC",
    "away": "Al Masry SC",
    "displayedHome": "Zamalek SC",
    "displayedAway": "AL Masry"
  },
  {
    "comp": "egy",
    "day": "2026-12-10",
    "date": 1796925600000,
    "home": "Abo Qir Semad",
    "away": "Smouha SC",
    "displayedHome": "Abu Qair Semad",
    "displayedAway": "Smouha SC"
  },
  {
    "comp": "egy",
    "day": "2026-12-10",
    "date": 1796925600000,
    "home": "Ghazl Al Mahalla",
    "away": "Al Ahly SC",
    "displayedHome": "Ghazl El Mehalla",
    "displayedAway": "Al Ahly"
  },
  {
    "comp": "uefa.champions",
    "day": "2026-12-08",
    "date": 1796751900000,
    "home": "Viking",
    "away": "Feyenoord",
    "displayedHome": "Viking FK",
    "displayedAway": "Feyenoord Rotterdam"
  },
  {
    "comp": "uefa.champions",
    "day": "2026-12-08",
    "date": 1796760000000,
    "home": "Bayern München",
    "away": "Slavia Prague",
    "displayedHome": "Bayern Munich",
    "displayedAway": "Slavia Prague"
  },
  {
    "comp": "uefa.champions",
    "day": "2026-12-09",
    "date": 1796846400000,
    "home": "Borussia Dortmund",
    "away": "Inter",
    "displayedHome": "Borussia Dortmund",
    "displayedAway": "Internazionale"
  },
  {
    "comp": "uefa.champions",
    "day": "2026-12-09",
    "date": 1796846400000,
    "home": "LASK",
    "away": "Fenerbahçe",
    "displayedHome": "LASK Linz",
    "displayedAway": "Fenerbahce"
  },
  {
    "comp": "uefa.europa",
    "day": "2026-12-10",
    "date": 1796924700000,
    "home": "AZ Alkmaar",
    "away": "Sturm Graz",
    "displayedHome": "AZ Alkmaar",
    "displayedAway": "SK Sturm Graz"
  },
  {
    "comp": "uefa.europa",
    "day": "2026-12-10",
    "date": 1796924700000,
    "home": "Hapoel Beer Sheva",
    "away": "Juventus",
    "displayedHome": "Hapoel Be'er",
    "displayedAway": "Juventus"
  },
  {
    "comp": "uefa.europa",
    "day": "2026-12-10",
    "date": 1796924700000,
    "home": "Jagiellonia Białystok",
    "away": "Crystal Palace",
    "displayedHome": "Jagiellonia Bialystok",
    "displayedAway": "Crystal Palace"
  },
  {
    "comp": "uefa.europa",
    "day": "2026-12-10",
    "date": 1796924700000,
    "home": "Rennes",
    "away": "Dinamo Zagreb",
    "displayedHome": "Stade Rennais",
    "displayedAway": "Dinamo Zagreb"
  },
  {
    "comp": "uefa.europa",
    "day": "2026-12-10",
    "date": 1796932800000,
    "home": "Milan",
    "away": "Sunderland",
    "displayedHome": "AC Milan",
    "displayedAway": "Sunderland"
  },
  {
    "comp": "uefa.europa",
    "day": "2026-12-10",
    "date": 1796932800000,
    "home": "Levski Sofia",
    "away": "Lillestrøm",
    "displayedHome": "Levski Sofia",
    "displayedAway": "Lillestrom"
  },
  {
    "comp": "uefa.europa",
    "day": "2026-12-10",
    "date": 1796932800000,
    "home": "Salzburg",
    "away": "Sparta Prague",
    "displayedHome": "RB Salzburg",
    "displayedAway": "Sparta Prague"
  },
  {
    "comp": "uefa.europa.conf",
    "day": "2026-12-10",
    "date": 1796924700000,
    "home": "Brann",
    "away": "Braga",
    "displayedHome": "SK Brann",
    "displayedAway": "Braga"
  },
  {
    "comp": "uefa.europa.conf",
    "day": "2026-12-10",
    "date": 1796924700000,
    "home": "FC København",
    "away": "Lugano",
    "displayedHome": "F.C. København",
    "displayedAway": "FC Lugano"
  },
  {
    "comp": "uefa.europa.conf",
    "day": "2026-12-10",
    "date": 1796924700000,
    "home": "Getafe",
    "away": "Inter Club d'Escaldes",
    "displayedHome": "Getafe",
    "displayedAway": "Inter D'Escaldes"
  },
  {
    "comp": "uefa.europa.conf",
    "day": "2026-12-10",
    "date": 1796924700000,
    "home": "Iberia 1999",
    "away": "FK Crvena Zvezda",
    "displayedHome": "Iberia 1999",
    "displayedAway": "Red Star Belgrade"
  },
  {
    "comp": "uefa.europa.conf",
    "day": "2026-12-10",
    "date": 1796924700000,
    "home": "KuPS",
    "away": "CSKA Sofia",
    "displayedHome": "KuPS Kuopio",
    "displayedAway": "CSKA Sofia"
  },
  {
    "comp": "uefa.europa.conf",
    "day": "2026-12-10",
    "date": 1796924700000,
    "home": "Lincoln Red Imps FC",
    "away": "FC Midtjylland",
    "displayedHome": "Lincoln Red Imps",
    "displayedAway": "FC Midtjylland"
  },
  {
    "comp": "uefa.europa.conf",
    "day": "2026-12-10",
    "date": 1796932800000,
    "home": "Egnatia",
    "away": "FK Kauno Žalgiris",
    "displayedHome": "Egnatia",
    "displayedAway": "Kauno Zalgiris"
  },
  {
    "comp": "uefa.europa.conf",
    "day": "2026-12-10",
    "date": 1796932800000,
    "home": "Hajduk Split",
    "away": "Nordsjælland",
    "displayedHome": "Hajduk Split",
    "displayedAway": "FC Nordsjælland"
  },
  {
    "comp": "uefa.europa.conf",
    "day": "2026-12-10",
    "date": 1796932800000,
    "home": "Mjällby",
    "away": "Pafos FC",
    "displayedHome": "Mjällby AIF",
    "displayedAway": "Pafos"
  },
  {
    "comp": "uefa.europa.conf",
    "day": "2026-12-10",
    "date": 1796932800000,
    "home": "St.Truiden",
    "away": "Ajax",
    "displayedHome": "Sint-Truidense",
    "displayedAway": "Ajax Amsterdam"
  },
  {
    "comp": "uefa.europa.conf",
    "day": "2026-12-10",
    "date": 1796932800000,
    "home": "Thun",
    "away": "Gent",
    "displayedHome": "FC Thun",
    "displayedAway": "KAA Gent"
  },
  {
    "comp": "afc.champions",
    "day": "2026-12-08",
    "date": 1796745600000,
    "home": "Al-Gharafa",
    "away": "Al Nassr FC",
    "displayedHome": "Al-Gharafa",
    "displayedAway": "Al Nassr"
  },
  {
    "comp": "afc.champions",
    "day": "2026-12-08",
    "date": 1796753700000,
    "home": "Al Ahli",
    "away": "Shabab Al-Ahli Dubai FC",
    "displayedHome": "Al Ahli",
    "displayedAway": "Shabab Al Ahli"
  },
  {
    "comp": "uefa.champions",
    "day": "2026-12-09",
    "date": 1796846400000,
    "home": "Lens",
    "away": "Bodø/Glimt",
    "displayedHome": "Lens",
    "displayedAway": "Bodo/Glimt"
  }
];
const src=fs.readFileSync("live.js","utf8");
const L=new Function("window","localStorage",src+";return window.KS_LIVE")({}, {getItem:()=>null,setItem:()=>{}});
const map=(comp,n)=>L.teamIn(comp,n);
for(const c of cases){
 const expected={comp:c.comp,day:c.day,date:c.date,home:c.home,away:c.away,status:"upcoming"};
 const actual={...expected,home:map(c.comp,c.displayedHome),away:map(c.comp,c.displayedAway),homeRaw:c.displayedHome,awayRaw:c.displayedAway};
 assert.equal(auditIdentity([expected],[actual],map).matched,1,c.home+" vs "+c.away);
 assert.equal(auditIdentity([expected],[{...actual,date:c.date+3600000}],map).matched,0,"wrong kickoff accepted");
 assert.equal(auditIdentity([expected],[{...actual,away:"Unrelated FC",awayRaw:"Unrelated FC"}],map).matched,0,"wrong opponent accepted");
}
for(const n of ["Bodø/Glimt","Bodo/Glimt"])assert.equal(pendingName(n),false,n);
for(const n of ["Winner QF 1","Winner QF 2","Winner QF 3","Winner QF 4","St. Louis City/Los Angeles FC"])assert.equal(pendingName(n),true,n);
console.log("REVIEWED_IDENTITY_CASES_PASS",JSON.stringify({matched:cases.length,negativeTests:cases.length*2,unresolvedBracketSlots:2}));

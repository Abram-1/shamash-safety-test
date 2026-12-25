// Reading of a document: from recognised text to proposals for the form. Pure functions, no network, nothing is stored.
// Every value is a proposal. The manager compares it with the original and decides.
const A2='AD AE AF AG AI AL AM AO AQ AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ BR BS BT BV BW BY BZ CA CC CD CF CG CH CI CK CL CM CN CO CR CU CV CW CX CY CZ DE DJ DK DM DO DZ EC EE EG EH ER ES ET FI FJ FK FM FO FR GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GS GT GU GW GY HK HM HN HR HT HU ID IE IL IM IN IO IQ IR IS IT JE JM JO JP KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MF MG MH MK ML MM MN MO MP MQ MR MS MT MU MV MW MX MY MZ NA NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM PN PR PS PT PW PY QA RE RO RS RU RW SA SB SC SD SE SG SH SI SJ SK SL SM SN SO SR SS ST SV SX SY SZ TC TD TF TG TH TJ TK TL TM TN TO TR TT TV TW TZ UA UG UM US UY UZ VA VC VE VG VI VN VU WF WS YE YT ZA ZM ZW'.split(' ')
const A3='AND ARE AFG ATG AIA ALB ARM AGO ATA ARG ASM AUT AUS ABW ALA AZE BIH BRB BGD BEL BFA BGR BHR BDI BEN BLM BMU BRN BOL BES BRA BHS BTN BVT BWA BLR BLZ CAN CCK COD CAF COG CHE CIV COK CHL CMR CHN COL CRI CUB CPV CUW CXR CYP CZE DEU DJI DNK DMA DOM DZA ECU EST EGY ESH ERI ESP ETH FIN FJI FLK FSM FRO FRA GAB GBR GRD GEO GUF GGY GHA GIB GRL GMB GIN GLP GNQ GRC SGS GTM GUM GNB GUY HKG HMD HND HRV HTI HUN IDN IRL ISR IMN IND IOT IRQ IRN ISL ITA JEY JAM JOR JPN KEN KGZ KHM KIR COM KNA PRK KOR KWT CYM KAZ LAO LBN LCA LIE LKA LBR LSO LTU LUX LVA LBY MAR MCO MDA MNE MAF MDG MHL MKD MLI MMR MNG MAC MNP MTQ MRT MSR MLT MUS MDV MWI MEX MYS MOZ NAM NCL NER NFK NGA NIC NLD NOR NPL NRU NIU NZL OMN PAN PER PYF PNG PHL PAK POL SPM PCN PRI PSE PRT PLW PRY QAT REU ROU SRB RUS RWA SAU SLB SYC SDN SWE SGP SHN SVN SJM SVK SLE SMR SEN SOM SUR SSD STP SLV SXM SYR SWZ TCA TCD ATF TGO THA TJK TKL TLS TKM TUN TON TUR TTO TUV TWN TZA UKR UGA UMI USA URY UZB VAT VCT VEN VGB VIR VNM VUT WLF WSM YEM MYT ZAF ZMB ZWE'.split(' ')
if(A2.length!==A3.length)throw Error('COUNTRIES')
export const country=c=>{const s=c.replace(/<+$/,'');if(s==='D')return 'DE';return A2[A3.indexOf(s)]||''}

// ---- Machine lines of passports and cards (ICAO 9303) with their check digits
const value=c=>c==='<'?0:/\d/.test(c)?+c:c.charCodeAt(0)-55
export const digit=s=>[...s].reduce((n,c,i)=>n+value(c)*[7,3,1][i%3],0)%10
const toNumber={O:'0',Q:'0',D:'0',U:'0',I:'1',L:'1',Z:'2',S:'5',G:'6',B:'8',T:'7',A:'4'},toLetter={0:'O',1:'I',2:'Z',5:'S',6:'G',8:'B'}
const numeric=s=>s.replace(/[OQDUILZSGBTA]/g,c=>toNumber[c]),letters=s=>s.replace(/[012568]/g,c=>toLetter[c])
// The number of a document mixes letters and digits: a doubtful sign is changed only when the check digit then agrees, and only if one reading agrees.
function mend(s,check){
 const k=numeric(check);if(!/^\d$/.test(k))return ''
 if(digit(s)===+k)return s
 const spots=[...s].map((c,i)=>[i,toNumber[c]||toLetter[c]]).filter(x=>x[1]),hits=new Set()
 for(const [i,c] of spots){const x=s.slice(0,i)+c+s.slice(i+1);if(digit(x)===+k)hits.add(x)}
 return hits.size===1?[...hits][0]:''
}
const today=()=>new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Jerusalem',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date())
const real=d=>/^\d{4}-\d\d-\d\d$/.test(d)&&!Number.isNaN(Date.parse(d))&&new Date(d).toISOString().slice(0,10)===d
const until=s=>{const d='20'+s.slice(0,2)+'-'+s.slice(2,4)+'-'+s.slice(4,6);return real(d)?d:''}
// Empty places at the end are often misread as K, L or C: only what stands before the second gap is a name.
const names=s=>{const [a,b='']=s.split(/<{2,}/);return [b,a].map(x=>letters(x).split('<').filter((w,i)=>w.length>1||i===0&&w).join(' ')).filter(Boolean).join(' ')}
// The signs between the names are misread as K, C or L and stick to the next name ("<<TEST" as "KTEST"). These readings only help to find the name of the card.
const also=s=>s.split(/<+/).map(letters).flatMap(w=>{const n=/^[KCL]*/.exec(w)[0].length;return Array.from({length:Math.min(n,3)},(_,i)=>w.slice(i+1)).filter(x=>x.length>1)}).join(' ')
function lines(text){return text.toUpperCase().split(/\n/).map(l=>l.replace(/[«‹＜]/g,'<').replace(/\s/g,'').replace(/[^A-Z0-9<]/g,'')).filter(l=>l.length>=20)}
const fit=(l,n)=>l.length>=n?l.slice(0,n):l.padEnd(n,'<')
export function machine(text){
 const all=lines(text);let best=null
 const offer=x=>{if(x&&x.number&&(!best||x.sure>best.sure))best=x}
 for(let i=0;i<all.length;i++)for(const [n,row] of [[44,2],[36,2],[30,3]]){
  const g=all.slice(i,i+row);if(g.length<row||(n===30?g.slice(0,2):[g[1]]).some(l=>l.length<n-3-(n===44?9:0)||l.length>n+6))continue
  if(n===30){
   const [a,b,c]=g.map(l=>fit(l,30));if(!/^[ACI1]/.test(a))continue
   const number=mend(a.slice(5,14),a[14]),e=numeric(b.slice(8,14)),end=digit(e)===+numeric(b[14])?until(e):''
   offer({type:'ID_CARD',country:country(letters(a.slice(2,5))),number:number.replace(/</g,''),expires:end,name:names(c),also:also(c),sure:(number?2:0)+(end?1:0)})
  }else{
   const [a,b]=g.map(l=>fit(l,n)),kind=a[0];if(!/[PACIV]/.test(kind)&&!/^.<[A-Z]{3}/.test(a))continue
   // The second line proves itself: the birth date must agree with its own digit, else these are not machine lines.
   const born=numeric(b.slice(13,19));if(digit(born)!==+numeric(b[19]))continue
   const number=mend(b.slice(0,9),b[9]),e=numeric(b.slice(21,27)),end=digit(e)===+numeric(b[27])?until(e):''
   offer({type:n===44&&kind!=='V'?'PASSPORT':kind==='P'?'PASSPORT':kind==='V'?'':'ID_CARD',visa:kind==='V',country:country(letters(a.slice(2,5)))||country(letters(b.slice(10,13))),number:number.replace(/</g,''),expires:end,name:names(a.slice(5)),also:also(a.slice(5)),sure:(number?2:0)+(end?1:0)})
  }
 }
 return best
}

// ---- Certificates and permits: words from words.json, so a new kind of document needs no new program
const plain=s=>s.normalize('NFKC').replace(/[\u0591-\u05C7\u200e\u200f\u202a-\u202e\u2066-\u2069]/g,'').replace(/[״”“„]/g,'"').replace(/[׳’‘`]/g,"'").toLowerCase()
const has=(text,word)=>text.replace(/\s+/g,' ').includes(plain(word))
const MONTHS='jan feb mar apr may jun jul aug sep oct nov dec'.split(' ')
function dates(line){
 const out=[],put=(at,len,y,m,d)=>{y=+y;if(y<100)y+=2000;const v=y+'-'+String(m).padStart(2,'0')+'-'+String(d).padStart(2,'0');if(real(v)&&y>=1930&&y<2100)out.push({at,len,v})}
 for(const m of line.matchAll(/(?<!\d)(\d{4})[-./](\d{1,2})[-./](\d{1,2})(?!\d)/g))put(m.index,m[0].length,m[1],m[2],m[3])
 for(const m of line.matchAll(/(?<![\d./-])(\d{1,2})\s?[-./]\s?(\d{1,2})\s?[-./]\s?(\d{4}|\d{2})(?!\d)/g))if(!out.some(o=>m.index>=o.at&&m.index<o.at+o.len))put(m.index,m[0].length,m[3],m[2],m[1])
 for(const m of line.matchAll(/(?<!\d)(\d{1,2})[\s-]+([a-z]{3})[a-z]*\.?[\s,-]+(\d{4})/g)){const k=MONTHS.indexOf(m[2]);if(k>=0)put(m.index,m[0].length,m[3],k+1,m[1])}
 return out
}
export function israeliId(s){return /^\d{9}$/.test(s)&&s!=='000000000'&&[...s].reduce((n,c,i)=>{const x=+c*(i%2+1);return n+(x>9?x-9:x)},0)%10===0}
export function paper(text,words){
 const rows=plain(text).split('\n').map(s=>s.trim()).filter(Boolean),all=rows.join(' '),out={cats:[]}
 const score=Object.entries(words.kinds).map(([id,k])=>[id,k.words.filter(w=>has(all,w)).length]).filter(x=>x[1]).sort((a,b)=>b[1]-a[1]);if(score.length)out.kind=score[0][0]
 if(out.kind)out.cats=Object.entries(words.kinds[out.kind].cats||{}).filter(([,w])=>w.some(x=>has(all,x))).map(x=>x[0])
 else{const own=Object.entries(words.titled||{}).find(([,list])=>list.some(w=>has(all,w)));if(own)out.titled=own[0]}
 // A word that fits several categories marks none of them: the manager is told and chooses.
 const ask=(words.kinds[out.kind]?.ask||[]).filter(a=>a.words.some(w=>has(all,w))&&!a.cats.some(c=>out.cats.includes(c))).flatMap(a=>a.cats);if(ask.length)out.ask=ask
 // A date belongs to the nearest label before it in the same row, or alone in the row before.
 const label=s=>{let best='',at=-1;for(const [k,list] of Object.entries(words.dates))for(const w of list){const i=s.lastIndexOf(plain(w));if(i>at){at=i;best=k}}return best}
 const found=[]
 rows.forEach((row,i)=>{let from=0;const list=dates(row).sort((a,b)=>a.at-b.at);for(const d of list){const before=row.slice(from,d.at),after=row.slice(d.at+d.len);found.push({v:d.v,k:label(before)||(list.length===1?label(after):'')||(list.length===1&&i&&!dates(rows[i-1]).length?label(rows[i-1]):'')});from=d.at+d.len}})
 const pick=k=>{const v=[...new Set(found.filter(f=>f.k===k).map(f=>f.v))];return v.length===1?v[0]:''},free=found.filter(f=>!f.k).map(f=>f.v).sort()
 out.expires=pick('expires');out.issued=pick('issued')
 if(!out.expires&&!found.some(f=>f.k==='expires')){const v=free.filter(x=>x>=today());if(new Set(v).size===1)out.expires=v[0]}
 if(!out.issued&&!found.some(f=>f.k==='issued')){const v=free.filter(x=>x<today());if(new Set(v).size===1)out.issued=v[0]}
 if(out.issued&&out.expires&&out.issued>out.expires)out.issued=out.expires=''
 // Number of the document: next to its label. A personal number is never offered as the number of a certificate.
 const token=/[a-z0-9][a-z0-9./-]{2,28}[a-z0-9]/g,personal=words.personal.map(plain)
 search:for(const [i,row] of rows.entries())for(const w of words.number){
  const at=row.indexOf(plain(w));if(at<0)continue
  for(const part of [row.slice(at+plain(w).length),row.slice(0,at),rows[i+1]||'']){
   if(personal.some(p=>part.slice(0,24).includes(p)))continue
   const hit=(part.match(token)||[]).find(x=>/\d.*\d/.test(x)&&!dates(x).length&&!israeliId(x));if(hit){out.number=hit.toUpperCase();break search}
  }
 }
 const raw=text.normalize('NFKC').split('\n').map(s=>s.trim()).filter(Boolean)
 for(const row of raw){const low=plain(row),w=words.issuer.map(plain).find(x=>low.startsWith(x));if(!w)continue;const v=row.slice(w.length).replace(/^[\s:.\-–]+/,'').trim();if(v.length>=2&&v.length<=80&&!dates(plain(v)).length){out.issuer=v;break}}
 return out
}
// Is the person of the card named on the document? Unknown ("null") when the scripts differ.
export function sameName(name,text){
 const parts=plain(name).split(/[^\p{L}]+/u).filter(x=>x.length>1);if(!parts.length)return null
 const script=s=>/[a-z]/.test(s)?'L':/[\u05d0-\u05ea]/.test(s)?'H':'?',body=plain(text),scripts=new Set(['L','H'].filter(k=>k==='L'?(body.match(/[a-z]{3,}/g)||[]).length>1:(body.match(/[\u05d0-\u05ea]{2,}/g)||[]).length>1))
 if(!scripts.has(script(parts[0])))return null
 const seen=body.split(/[^\p{L}]+/u),near=(a,b)=>{if(a===b)return true;if(a.length<5||Math.abs(a.length-b.length)>1)return false;let i=0,j=0,miss=0;while(i<a.length&&j<b.length){if(a[i]===b[j]){i++;j++}else{if(++miss>1)return false;if(a.length>=b.length)i++;if(b.length>=a.length)j++}}return true}
 return parts.filter(p=>seen.some(s=>near(p,s))).length>=Math.min(2,parts.length)
}

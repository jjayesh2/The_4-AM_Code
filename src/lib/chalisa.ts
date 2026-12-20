import { toDateKey } from "@/lib/streak";
import type { DailyLog } from "@/lib/daily";

// Goswami Tulsidas, 16th century — public-domain text.
export const OPENING_DOHA = [
  "श्रीगुरु चरन सरोज रज निज मनु मुकुरु सुधारि ।\nबरनउँ रघुबर बिमल जसु जो दायकु फल चारि ॥",
  "बुद्धिहीन तनु जानिके सुमिरौं पवन-कुमार ।\nबल बुद्धि बिद्या देहु मोहिं हरहु कलेस बिकार ॥",
];

export const CHAUPAI: string[] = [
  "जय हनुमान ज्ञान गुन सागर ।\nजय कपीस तिहुँ लोक उजागर ॥",
  "रामदूत अतुलित बल धामा ।\nअंजनि-पुत्र पवनसुत नामा ॥",
  "महाबीर बिक्रम बजरंगी ।\nकुमति निवार सुमति के संगी ॥",
  "कंचन बरन बिराज सुबेसा ।\nकानन कुंडल कुंचित केसा ॥",
  "हाथ बज्र औ ध्वजा बिराजै ।\nकाँधे मूँज जनेऊ साजै ॥",
  "शंकर सुवन केसरीनंदन ।\nतेज प्रताप महा जग बंदन ॥",
  "बिद्यावान गुनी अति चातुर ।\nराम काज करिबे को आतुर ॥",
  "प्रभु चरित्र सुनिबे को रसिया ।\nराम लखन सीता मन बसिया ॥",
  "सूक्ष्म रूप धरि सियहिं दिखावा ।\nबिकट रूप धरि लंक जरावा ॥",
  "भीम रूप धरि असुर सँहारे ।\nरामचंद्र के काज सँवारे ॥",
  "लाय सजीवन लखन जियाये ।\nश्रीरघुबीर हरषि उर लाये ॥",
  "रघुपति कीन्ही बहुत बड़ाई ।\nतुम मम प्रिय भरतहि सम भाई ॥",
  "सहस बदन तुम्हरो जस गावैं ।\nअस कहि श्रीपति कंठ लगावैं ॥",
  "सनकादिक ब्रह्मादि मुनीसा ।\nनारद सारद सहित अहीसा ॥",
  "जम कुबेर दिगपाल जहाँ ते ।\nकबि कोबिद कहि सके कहाँ ते ॥",
  "तुम उपकार सुग्रीवहिं कीन्हा ।\nराम मिलाय राज पद दीन्हा ॥",
  "तुम्हरो मंत्र बिभीषन माना ।\nलंकेश्वर भए सब जग जाना ॥",
  "जुग सहस्र जोजन पर भानू ।\nलील्यो ताहि मधुर फल जानू ॥",
  "प्रभु मुद्रिका मेलि मुख माहीं ।\nजलधि लाँघि गये अचरज नाहीं ॥",
  "दुर्गम काज जगत के जेते ।\nसुगम अनुग्रह तुम्हरे तेते ॥",
  "राम दुआरे तुम रखवारे ।\nहोत न आज्ञा बिनु पैसारे ॥",
  "सब सुख लहै तुम्हारी सरना ।\nतुम रक्षक काहू को डर ना ॥",
  "आपन तेज सम्हारो आपै ।\nतीनों लोक हाँक तें काँपै ॥",
  "भूत पिसाच निकट नहिं आवै ।\nमहाबीर जब नाम सुनावै ॥",
  "नासै रोग हरै सब पीरा ।\nजपत निरंतर हनुमत बीरा ॥",
  "संकट तें हनुमान छुड़ावै ।\nमन क्रम बचन ध्यान जो लावै ॥",
  "सब पर राम तपस्वी राजा ।\nतिन के काज सकल तुम साजा ॥",
  "और मनोरथ जो कोई लावै ।\nसोई अमित जीवन फल पावै ॥",
  "चारों जुग परताप तुम्हारा ।\nहै परसिद्ध जगत उजियारा ॥",
  "साधु-संत के तुम रखवारे ।\nअसुर निकंदन राम दुलारे ॥",
  "अष्ट सिद्धि नौ निधि के दाता ।\nअस बर दीन जानकी माता ॥",
  "राम रसायन तुम्हरे पासा ।\nसदा रहो रघुपति के दासा ॥",
  "तुम्हरे भजन राम को पावै ।\nजनम-जनम के दुख बिसरावै ॥",
  "अंत काल रघुबर पुर जाई ।\nजहाँ जन्म हरि-भक्त कहाई ॥",
  "और देवता चित्त न धरई ।\nहनुमत सेइ सर्ब सुख करई ॥",
  "संकट कटै मिटै सब पीरा ।\nजो सुमिरै हनुमत बलबीरा ॥",
  "जै जै जै हनुमान गोसाईं ।\nकृपा करहु गुरुदेव की नाईं ॥",
  "जो सत बार पाठ कर कोई ।\nछूटहि बंदि महा सुख होई ॥",
  "जो यह पढ़ै हनुमान चलीसा ।\nहोय सिद्धि साखी गौरीसा ॥",
  "तुलसीदास सदा हरि चेरा ।\nकीजै नाथ हृदय मँह डेरा ॥",
];

export const CLOSING_DOHA = "पवन तनय संकट हरन, मंगल मूरति रूप ।\nराम लखन सीता सहित, हृदय बसहु सुर भूप ॥";

const toDev = (n: number) => String(n).replace(/\d/g, (d) => "०१२३४५६७८९"[Number(d)]!);
export const devNumber = toDev;

export interface ChalisaStats {
  total: number;
  today: number;
  week: number;
  streak: number;
  best: number;
  lastRead: string | null;
}

const addDays = (key: string, n: number) => {
  const d = new Date(`${key}T12:00:00`);
  d.setDate(d.getDate() + n);
  return toDateKey(d);
};

/** Reading stats derived from per-day counts (a day counts toward the streak if read at least once). */
export function chalisaStats(logs: Record<string, DailyLog>, today: string): ChalisaStats {
  const read = (k: string) => (logs[k]?.chalisa_count ?? 0) > 0;
  const keys = Object.keys(logs).filter(read).sort();
  const total = keys.reduce((n, k) => n + (logs[k]?.chalisa_count ?? 0), 0);

  // Current streak: run of consecutive days ending today — or yesterday, if today isn't read yet.
  let cursor = read(today) ? today : addDays(today, -1);
  let streak = 0;
  while (read(cursor)) {
    streak++;
    cursor = addDays(cursor, -1);
  }

  let best = 0, run = 0, prev: string | null = null;
  for (const k of keys) {
    run = prev && addDays(prev, 1) === k ? run + 1 : 1;
    best = Math.max(best, run);
    prev = k;
  }

  let week = 0;
  for (let i = 0; i < 7; i++) week += logs[addDays(today, -i)]?.chalisa_count ?? 0;

  return { total, today: logs[today]?.chalisa_count ?? 0, week, streak, best, lastRead: keys[keys.length - 1] ?? null };
}

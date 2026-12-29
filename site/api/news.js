// GET /api/news : 네이버 뉴스 검색 (NAVER API HUB). 키가 없으면 live:false
const ENDPOINT = 'https://naverapihub.apigw.ntruss.com/search/v1/news';
const AFFILIATES = /삼성\s?(SDI|SDS|전기|물산|생명|화재|중공업|바이오|증권|카드|E&A|웰스토리|라이온즈|디스플레이)/i;
const PRESS = {
    'yna.co.kr': '연합뉴스', 'hankyung.com': '한국경제', 'mk.co.kr': '매일경제', 'chosun.com': '조선일보',
    'biz.chosun.com': '조선비즈', 'donga.com': '동아일보', 'joongang.co.kr': '중앙일보', 'hani.co.kr': '한겨레',
    'khan.co.kr': '경향신문', 'zdnet.co.kr': '지디넷코리아', 'newsis.com': '뉴시스', 'etnews.com': '전자신문',
    'sedaily.com': '서울경제', 'mt.co.kr': '머니투데이', 'edaily.co.kr': '이데일리', 'kbs.co.kr': 'KBS'
};

const clean = (s) => String(s || '')
    .replace(/<[^>]*>/g, '')
    .replace(/&quot;/g, '"').replace(/&apos;|&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&')
    .trim();

function category(title) {
    if (/성과급|OPI|TAI|PSU|상여/i.test(title)) return '성과급';
    if (/파운드리/.test(title)) return '파운드리';
    if (/2나노/.test(title)) return '2나노';
    if (/S\.?LSI|시스템LSI|비메모리/i.test(title)) return 'S.LSI';
    if (/HBM/i.test(title)) return 'HBM';
    if (/갤럭시|모바일|폴더블|스마트폰/.test(title)) return '모바일';
    if (/반도체|D램|메모리|낸드/.test(title)) return '반도체';
    return '삼성전자';
}

// 제목의 두 글자 조각이 많이 겹치면 같은 기사로 본다
function bigrams(s) {
    const t = s.replace(/[^0-9a-z가-힣]/gi, '').toLowerCase();
    return new Set(Array.from({ length: Math.max(t.length - 1, 0) }, (_, i) => t.slice(i, i + 2)));
}

function similar(a, b) {
    let shared = 0;
    a.forEach((g) => { if (b.has(g)) shared++; });
    return shared / (a.size + b.size - shared || 1) > 0.5;
}

function source(url) {
    try {
        const host = new URL(url).hostname.replace(/^www\./, '');
        const hit = Object.keys(PRESS)
            .sort((a, b) => b.length - a.length)
            .find((d) => host === d || host.endsWith('.' + d));
        return hit ? PRESS[hit] : host;
    } catch {
        return '';
    }
}

function dateLabel(ms) {
    const k = new Date(ms + 9 * 3600000);
    const two = (n) => String(n).padStart(2, '0');
    return `${k.getUTCMonth() + 1}월 ${k.getUTCDate()}일 ${two(k.getUTCHours())}:${two(k.getUTCMinutes())}`;
}

function selectItems(raw, now) {
    const seen = [];
    return raw
        .map((r) => ({ ...r, title: clean(r.title), time: Date.parse(r.pubDate) }))
        .filter((r) => /^https:\/\/(n\.)?news\.naver\.com\//.test(r.link || ''))
        .filter((r) => now - r.time <= 48 * 3600000)
        .filter((r) => r.title.includes('삼성전자') && !AFFILIATES.test(r.title))
        .sort((a, b) => b.time - a.time)
        .filter((r) => {
            const g = bigrams(r.title);
            if (seen.some((s) => similar(s, g))) return false;
            seen.push(g);
            return true;
        })
        .slice(0, 15)
        .map((r) => ({
            title: r.title,
            summary: clean(r.description),
            link: r.link,
            category: category(r.title),
            source: source(r.originallink),
            dateLabel: dateLabel(r.time)
        }));
}

async function handler(req, res) {
    const id = process.env.NAVER_CLIENT_ID;
    const secret = process.env.NAVER_CLIENT_SECRET;
    res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=600');
    if (!id || !secret) return res.status(200).json({ live: false, items: [] });
    try {
        const r = await fetch(`${ENDPOINT}?query=${encodeURIComponent('삼성전자')}&display=100&sort=date`, {
            headers: { 'X-NCP-APIGW-API-KEY-ID': id, 'X-NCP-APIGW-API-KEY': secret },
            signal: AbortSignal.timeout(8000)
        });
        if (!r.ok) throw new Error(`naver ${r.status}`);
        const data = await r.json();
        const now = Date.now();
        res.status(200).json({ live: true, fetchedAt: new Date(now).toISOString(), items: selectItems(data.items || [], now) });
    } catch (err) {
        console.error(err.message);
        res.setHeader('Cache-Control', 'no-store');
        res.status(502).json({ live: false, items: [] });
    }
}

module.exports = handler;
Object.assign(module.exports, { clean, category, selectItems });

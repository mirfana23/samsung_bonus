// GET /api/price : 완료된 거래일 기준 VWAP 주가 + 2026E 전사 컨센서스 (출처: 네이버 증권)
const CHART = 'https://api.finance.naver.com/siseJson.naver?symbol=005930&requestType=1&timeframe=day';
const STOCK = 'https://m.stock.naver.com/api/stock/005930/';
const DAY = 86400000;

const iso = (d) => d.toISOString().slice(0, 10);
const num = (s) => {
    const n = Number(String(s ?? '').replace(/,/g, ''));
    return String(s ?? '').trim() && Number.isFinite(n) ? n : null;
};

// [날짜, 시가, 고가, 저가, 종가, 거래량, ...]
function parseRows(text) {
    const rows = [];
    const re = /\["(\d{4})(\d{2})(\d{2})",\s*\d+,\s*\d+,\s*\d+,\s*(\d+),\s*(\d+)/g;
    let m;
    while ((m = re.exec(text))) rows.push({ date: `${m[1]}-${m[2]}-${m[3]}`, close: +m[4], volume: +m[5] });
    return rows;
}

// 장중인 당일은 제외 (KST 16시 이후에만 포함)
function completedRows(rows, now) {
    const kst = new Date(now.getTime() + 9 * 3600000);
    const today = iso(kst);
    return rows.filter((r) => r.volume > 0 && (r.date < today || (r.date === today && kst.getUTCHours() >= 16)));
}

function monthsBefore(date, n) {
    const [y, m, d] = date.split('-').map(Number);
    const last = new Date(Date.UTC(y, m - n, 0)).getUTCDate();
    return iso(new Date(Date.UTC(y, m - 1 - n, Math.min(d, last))));
}

// 종가 × 거래량 가중평균
function vwap(rows) {
    const volume = rows.reduce((s, r) => s + r.volume, 0);
    return Math.round(rows.reduce((s, r) => s + r.close * r.volume, 0) / volume);
}

function summarize(rows) {
    if (rows.length < 20) throw new Error('not enough price rows');
    const last = rows[rows.length - 1];
    const weekStart = iso(new Date(Date.parse(last.date) - 7 * DAY));
    const windows = [weekStart, monthsBefore(last.date, 1), monthsBefore(last.date, 2)]
        .map((from) => rows.filter((r) => r.date >= from));
    const [w, m1, m2] = windows.map(vwap);
    return {
        base_date: last.date,
        latest_date: last.date,
        latest_close: last.close,
        vwap_1w: w,
        vwap_1m: m1,
        vwap_2m: m2,
        psu_price: Math.round((w + m1 + m2) / 3),
        days_1w: windows[0].length,
        days_1m: windows[1].length,
        days_2m: windows[2].length
    };
}

// 네이버 금액 단위는 억원
function parseConsensus(annual, integration) {
    const info = annual && annual.financeInfo;
    const col = info && info.trTitleList.find((t) => t.isConsensus === 'Y');
    if (!col) return null;
    const value = (title) => num(info.rowList.find((r) => r.title === title)?.columns?.[col.key]?.value);
    const target = (integration && integration.consensusInfo) || {};
    const out = {
        date: target.createDate || null,
        year: Number(col.key.slice(0, 4)),
        revenue: value('매출액'),
        op: value('영업이익'),
        net: value('당기순이익'),
        eps: value('EPS'),
        targetPrice: num(target.priceTargetMean),
        opinion: num(target.recommMean)
    };
    // 날짜가 없으면 표시하지 않는다. 빠진 항목은 null 로 두고 나머지는 사용
    const hasValue = Object.keys(out).some((k) => k !== 'date' && k !== 'year' && out[k] !== null);
    return out.date && hasValue ? out : null;
}

async function get(url, as) {
    const res = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0' }, signal: AbortSignal.timeout(8000) });
    if (!res.ok) throw new Error(`${res.status} ${url}`);
    return res[as]();
}

async function handler(req, res) {
    try {
        const now = new Date();
        const range = `&startTime=${iso(new Date(now - 100 * DAY)).replace(/-/g, '')}&endTime=${iso(new Date(now.getTime() + DAY)).replace(/-/g, '')}`;
        const [chart, consensus] = await Promise.all([
            get(CHART + range, 'text'),
            Promise.all([get(STOCK + 'finance/annual', 'json'), get(STOCK + 'integration', 'json')])
                .then(([a, i]) => parseConsensus(a, i))
                .catch(() => null)
        ]);
        const body = { updated_at: now.toISOString(), ...summarize(completedRows(parseRows(chart), now)), consensus };
        res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=600');
        res.status(200).json(body);
    } catch (err) {
        console.error(err);
        res.setHeader('Cache-Control', 'no-store');
        res.status(502).json({ error: 'price source unavailable' });
    }
}

module.exports = handler;
Object.assign(module.exports, { parseRows, completedRows, monthsBefore, vwap, summarize, parseConsensus });

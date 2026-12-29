const test = require('node:test');
const assert = require('node:assert');
const price = require('../site/api/price.js');
const news = require('../site/api/news.js');

test('parseRows reads Naver chart rows and skips the header', () => {
    const text = "[['날짜','시가'],\n[\"20261228\", 180800, 182600, 178500, 179100, 19618779, 45.54],\n]";
    assert.deepStrictEqual(price.parseRows(text), [{ date: '2026-12-28', close: 179100, volume: 19618779 }]);
});

test('today counts only from 16:00 KST', () => {
    const rows = [{ date: '2026-12-28', volume: 1 }, { date: '2026-12-29', volume: 1 }];
    assert.strictEqual(price.completedRows(rows, new Date('2026-12-29T05:00:00Z')).length, 1);
    assert.strictEqual(price.completedRows(rows, new Date('2026-12-29T07:00:00Z')).length, 2);
});

test('monthsBefore clamps month ends', () => {
    assert.strictEqual(price.monthsBefore('2026-12-31', 1), '2026-11-30');
    assert.strictEqual(price.monthsBefore('2027-04-30', 2), '2027-02-28');
    assert.strictEqual(price.monthsBefore('2027-01-15', 2), '2026-11-15');
});

test('vwap weights closes by volume', () => {
    assert.strictEqual(price.vwap([{ close: 100, volume: 1 }, { close: 200, volume: 3 }]), 175);
});

test('consensus follows the estimate year and keeps the fields it has', () => {
    const annual = { financeInfo: {
        trTitleList: [{ key: '202612', isConsensus: 'N' }, { key: '202712', isConsensus: 'Y' }],
        rowList: [{ title: '영업이익', columns: { 202712: { value: '4,000,000' } } }]
    } };
    const out = price.parseConsensus(annual, { consensusInfo: { createDate: '2027-03-02', priceTargetMean: '400,000' } });
    assert.strictEqual(out.year, 2027);
    assert.strictEqual(out.op, 4000000);
    assert.strictEqual(out.targetPrice, 400000);
    assert.strictEqual(out.eps, null);
    assert.strictEqual(price.parseConsensus(annual, {}), null);
});

test('news keeps recent Naver Samsung Electronics stories once', () => {
    const now = Date.parse('2026-12-29T12:00:00+09:00');
    const item = (title, over = {}) => ({
        title, link: 'https://n.news.naver.com/mnews/article/1/1', originallink: 'https://biz.chosun.com/x',
        description: 'a &amp; b', pubDate: 'Tue, 29 Dec 2026 10:00:00 +0900', ...over
    });
    const out = news.selectItems([
        item('<b>삼성전자</b> HBM4 공급 확대'),
        item('삼성전자 HBM4 공급 확대 나서'),
        item('삼성전자·삼성SDI 동반 상승'),
        item('삼성전자 오래된 기사', { pubDate: 'Sat, 26 Dec 2026 10:00:00 +0900' }),
        item('삼성전자 외부 링크', { link: 'https://example.com/a' })
    ], now);
    assert.strictEqual(out.length, 1);
    assert.strictEqual(out[0].title, '삼성전자 HBM4 공급 확대');
    assert.strictEqual(out[0].summary, 'a & b');
    assert.strictEqual(out[0].source, '조선비즈');
});

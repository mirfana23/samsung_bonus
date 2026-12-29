const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

// 페이지에 실린 계산 코드를 그대로 읽어 검사
const html = fs.readFileSync(path.join(__dirname, '../site/index.html'), 'utf8');
const core = html.match(/TAX-CORE:START[^\n]*\n([\s\S]*?)\/\/ ===== TAX-CORE:END/)[1];
const { settle, salaryNet, ratesFor, bonusInsRate } = vm.runInNewContext(
    `${core}\n({ settle: settleBonusCore, salaryNet, ratesFor, bonusInsRate })`);

// 페이지 기본 연봉 5,600만, 2026E 중위 전망, 주가 185,467원
const base = { year: 2026, annualPay: 5600, opiPre: 2800, spPre: 46919, stockPx: 185467, scheme: 'flat' };
const near = (a, b, tol = 1) => assert.ok(Math.abs(a - b) <= tol, `${a} != ${b}`);

test('rates follow the year the money is received', () => {
    assert.strictEqual(ratesFor(2026).flat, 0.209);
    assert.strictEqual(ratesFor(2027).flat, 0.231);
    assert.strictEqual(ratesFor(2030).flat, 0.231);
    near(bonusInsRate(2027), 0.050947, 1e-6);
});

test('foreigner reference case', () => {
    const s = settle(base);
    assert.strictEqual(s.shares, 1148);
    near(s.stVal, 21292);
    near(s.opi, 2153);
    near(s.refund, 12387);
    near(s.total, 35832, 2);
});

test('Korean reference case', () => {
    const s = settle({ ...base, scheme: 'prog' });
    assert.strictEqual(s.shares, 1148);
    near(s.opi, 1670);
    near(s.refund, 4297, 2);
    near(s.total, 27260, 3);
});

test('share count does not depend on tax scheme or manual rate', () => {
    const shares = [base, { ...base, scheme: 'prog' }, { ...base, overridePct: 30 }, { ...base, overridePct: 60 }].map(x => settle(x).shares);
    assert.deepStrictEqual(shares, [1148, 1148, 1148, 1148]);
});

test('every won of the gross is accounted for, and total tax equals the final rate', () => {
    for (const x of [base, { ...base, scheme: 'prog' }, { ...base, annualPay: 12000, scheme: 'prog' }, { ...base, overridePct: 60 }]) {
        const s = settle(x), gross = x.opiPre + x.spPre;
        near((x.opiPre - s.opi) + s.withheld - s.refund, gross * s.rate, 2);
        const fraction = x.spPre - s.withheld - s.insurance - s.stVal;
        assert.ok(fraction >= -1 && fraction <= x.stockPx / 10000 + 1);
        near(s.total + gross * s.rate + s.insurance + fraction, gross, 2);
    }
});

test('OPI1 cash gets the final rate only', () => {
    assert.strictEqual(settle({ ...base, spPre: 0 }).opi, Math.round(2800 * 0.769));
});

test('no OPI2 means no shares and no refund', () => {
    const s = settle({ ...base, spPre: 0 });
    assert.deepStrictEqual([s.shares, s.stVal, s.refund], [0, 0, 0]);
    assert.strictEqual(settle({ ...base, opiPre: 0, spPre: 0, scheme: 'prog' }).total, 0);
});

test('a final rate above 49.5% turns the refund into extra tax', () => {
    near(settle({ ...base, overridePct: 60 }).refund, -46919 * 0.105);
});

test('progressive tax beats the flat rate at low pay and loses at high pay', () => {
    const small = { ...base, annualPay: 4000, opiPre: 1000, spPre: 2000 };
    assert.ok(settle({ ...small, scheme: 'prog' }).rate < settle(small).rate);
    assert.ok(settle({ ...base, scheme: 'prog' }).rate > settle(base).rate);
});

test('salary uses the chosen scheme and the rates of its own year', () => {
    near(salaryNet(2026, 5600, 'flat'), 5600 * (1 - 0.209 - 0.0475 - 0.009 - 0.03595 * 1.1314));
    near(salaryNet(2027, 5600, 'flat'), 5600 * (1 - 0.231 - 0.05 - 0.010 - 0.03595 * 1.139));
    assert.ok(salaryNet(2026, 5600, 'prog') > salaryNet(2026, 5600, 'flat'));
});

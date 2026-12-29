import { gatewayFee, parseFeeRule } from './gateway-fee.util';

const PAYMOB = { fixedMinor: 300, rateBps: 275 };

describe('gatewayFee', () => {
  it('adds the fixed part and the rate on the amount', () => {
    expect(gatewayFee(50_000, PAYMOB)).toBe(1_675);
  });

  it('rounds the rate to the nearest piaster', () => {
    expect(gatewayFee(1_001, PAYMOB)).toBe(328);
  });

  it('is zero for nothing to pay', () => {
    expect(gatewayFee(0, PAYMOB)).toBe(0);
    expect(gatewayFee(-5, PAYMOB)).toBe(0);
    expect(gatewayFee(10.5, PAYMOB)).toBe(0);
  });

  it('is zero when we absorb it', () => {
    expect(gatewayFee(50_000, { fixedMinor: 0, rateBps: 0 })).toBe(0);
  });
});

describe('parseFeeRule', () => {
  it('reads fixed:bps', () => {
    expect(parseFeeRule('250 : 300', PAYMOB)).toEqual({ fixedMinor: 250, rateBps: 300 });
    expect(parseFeeRule('0:0', PAYMOB)).toEqual({ fixedMinor: 0, rateBps: 0 });
  });

  it('falls back on anything else', () => {
    expect(parseFeeRule(undefined, PAYMOB)).toEqual(PAYMOB);
    expect(parseFeeRule('3%', PAYMOB)).toEqual(PAYMOB);
    expect(parseFeeRule('-1:2', PAYMOB)).toEqual(PAYMOB);
  });
});

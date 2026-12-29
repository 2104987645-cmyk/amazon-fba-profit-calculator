(function (root, factory) {
  const api = factory(typeof module === 'object' && module.exports ? require('./calculator.js') : root.ProfitEngine);
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.TargetPrice = api;
})(globalThis, function (engine) {
  function solveTargetPrice(input, targetMargin) {
    const target = Number(targetMargin);
    if (!Number.isFinite(target) || target < 0 || target >= 100) return { price: null, reason: '目标净利率须在 0% 至 100% 之间。' };
    const x = engine.normalize(input);
    if (x.adMode === 'cpc' && x.cvr <= 0) return { price: null, reason: 'CPC 模式需要有效的 CVR。' };
    const zero = engine.calculate({ ...x, sellingPrice: 0 });
    const one = engine.calculate({ ...x, sellingPrice: 1 });
    const surplus = r => r.netProfit - r.netRevenue * target / 100;
    const slope = surplus(one) - surplus(zero);
    if (!(slope > 1e-12)) return { price: null, reason: '当前费用和折扣下无法达到目标净利率。' };
    let price = Math.max(0.01, Math.ceil((-surplus(zero) / slope) * 100 - 1e-9) / 100);
    if (!Number.isFinite(price)) return { price: null, reason: '无法计算有效售价。' };
    const result = engine.calculate({ ...x, sellingPrice: price });
    return { price, netMargin: result.netMargin, netProfit: result.netProfit, reason: '' };
  }
  return { solveTargetPrice };
});

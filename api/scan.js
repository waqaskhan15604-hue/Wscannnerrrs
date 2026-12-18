
const SOURCES = {
 Binance: "https://data-api.binance.vision/api/v3/ticker/bookTicker",
 MEXC: "https://api.mexc.com/api/v3/ticker/bookTicker",
 WEEX: "https://api-spot.weex.com/api/v3/market/ticker/bookTicker",
 Bitget: "https://api.bitget.com/api/v3/market/tickers?category=SPOT"
};

function getRows(x) {
 if (Array.isArray(x)) return x;
 if (Array.isArray(x?.data)) return x.data;
 if (Array.isArray(x?.result)) return x.result;
 return [];
}

function normalize(name, payload) {
 return getRows(payload).map(r => {
  let symbol = r.symbol || r.s || r.instId || r.inst_id;

  if (name === "WEEX" && symbol) {
   symbol = symbol.replace(/_?SPBL$/, "").replace("_", "");
  }

  if (name === "Bitget" && symbol) {
   symbol = symbol.replace("_", "");
  }

  const bid = Number(
   r.bidPrice ?? r.bidPr ?? r.bid ??
   r.bestBid ?? r.b
  );

  const ask = Number(
   r.askPrice ?? r.askPr ?? r.ask ??
   r.bestAsk ?? r.a
  );

  if (
   !symbol ||
   !symbol.endsWith("USDT") ||
   !(bid > 0) ||
   !(ask > 0)
  ) return null;

  return { symbol, bid, ask };
 }).filter(Boolean);
}

async function fetchOne(name, url) {
 try {
  const resp = await fetch(url, {
   headers: { accept: "application/json" },
   signal: AbortSignal.timeout(10000)
  });

  if (!resp.ok) throw Error("HTTP " + resp.status);

  const payload = await resp.json();
  const rows = normalize(name, payload);

  if (!rows.length) {
   throw Error("No supported USDT quotes in API response");
  }

  return { name, ok: true, rows };

 } catch (e) {
  return {
   name,
   ok: false,
   rows: [],
   error: String(e.message || e).slice(0, 90)
  };
 }
}

module.exports = async function(req, res) {
 res.setHeader(
  "Cache-Control",
  "s-maxage=3, stale-while-revalidate=5"
 );

 if (req.method !== "GET") {
  return res.status(405).json({
   error: "Method not allowed"
  });
 }

 const results = await Promise.all(
  Object.entries(SOURCES).map(([n, u]) =>
   fetchOne(n, u)
  )
 );

 const bySymbol = {};

 for (const ex of results) {
  for (const q of ex.rows) {
   (bySymbol[q.symbol] ??= []).push({
    exchange: ex.name,
    ...q
   });
  }
 }

 const opportunities = [];

 for (const [symbol, quotes] of Object.entries(bySymbol)) {
  if (quotes.length < 2) continue;

  const buy = [...quotes].sort(
   (a, b) => a.ask - b.ask
  )[0];

  const sell = [...quotes].sort(
   (a, b) => b.bid - a.bid
  )[0];

  if (
   buy.exchange === sell.exchange ||
   sell.bid <= buy.ask
  ) continue;

  opportunities.push({
   symbol,
   buyExchange: buy.exchange,
   buyAsk: buy.ask,
   sellExchange: sell.exchange,
   sellBid: sell.bid
  });
 }

 return res.status(200).json({
  timestamp: new Date().toISOString(),

  summary: {
   online: results.filter(x => x.ok).length,
   common: Object.values(bySymbol).filter(
    x => x.length >= 2
   ).length
  },

  exchanges: Object.fromEntries(
   results.map(x => [
    x.name,
    {
     ok: x.ok,
     count: x.rows.length,
     error: x.error || null
    }
   ])
  ),

  opportunities
 });
};

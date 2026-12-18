# W Love Arbitrage Pro
Vercel-hosted read-only spot arbitrage scanner for Binance, MEXC, WEEX and Bitget.

## Upload
Upload `index.html`, `vercel.json`, `README.md`, and the entire `api` folder to the root of your new GitHub repository. Keep the folder name `api` and file name `scan.js`.

## Deploy
Import this repository in Vercel. Choose Framework Preset `Other`, Root Directory `./`, and leave build/output commands empty. Deploy.

## Included
- Public spot best-bid/best-ask snapshots for four exchanges.
- Matching USDT symbols and buy-low/sell-high comparison.
- Minimum gross spread filter (default 1%).
- Editable taker fee assumptions and estimated net profit.
- Manual links to exchange spot markets and withdrawal pages.

## Important limitations
- Exchange APIs may change or block requests; status is shown per exchange and unsupported responses are reported.
- Fee inputs are estimates and must be set to the user's actual fee tier.
- Withdrawal network availability and withdrawal fees are not reliably available from all exchanges without authenticated/private endpoints. This version links to exchange withdrawal pages but does not verify a network is open.
- Net estimate excludes slippage, order-book depth, withdrawal/network fees and transfer delay.
- Semi-automatic only: no exchange keys, account access, order placement or fund movement.
- Vercel serverless functions do not run a permanent 24/7 scanner.

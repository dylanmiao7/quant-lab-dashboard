# Quant Lab

[Overview](https://qntlab.pages.dev/) · [SPY Trend](https://qntlab.pages.dev/#/s/spy-20d) · [Research](https://qntlab.pages.dev/#/research) · [Paper trading](https://qntlab.pages.dev/#/paper)

This repository supplies the frontend for [qntlab.pages.dev](https://qntlab.pages.dev/). The Cloudflare Pages project is `qntlab` (Direct Upload). Its production deployment records reference this repository and the deployed commit. Data updates do not require a new deployment.

## Git-connected site

[Overview](https://qnt-lab.pages.dev/) · [Strategies](https://qnt-lab.pages.dev/#/strategies) · [Research](https://qnt-lab.pages.dev/#/research) · [Paper trading](https://qnt-lab.pages.dev/#/paper) · [Methodology](https://qnt-lab.pages.dev/#/methodology)

Cloudflare Pages builds the separate `qnt-lab` project directly from this repository’s `main` branch. The site serves static files from the repository root. Both sites read the same public data snapshots at page load. Neither site submits orders.

The dashboard shows active strategies alongside SPY buy and hold. Strategy curves on the overview are historical backtests. The paper trading page shows orders and returns using virtual funds. Click a strategy for its rules and parameters.

- `series.js` contains the original SPY Trend and SPY buy-and-hold histories through December 29, 2026.
- `backtest.json` extends the histories and supplies the active strategy catalog.
- `paper.json` contains orders, fills and normalized closing values by strategy.

GitHub Actions updates the public data snapshots independently. Cloudflare Pages hosts the interface. Updates may be delayed. Results are unaudited and do not represent real-money performance.

点击「中文」切换语言。策略总览展示历史回测，灰色虚线为同期买入并持有 SPY 的基准。点击策略查看详细参数，模拟盘按策略展示虚拟资金的交易记录和收益。


## Research

[Research](https://qntlab.pages.dev/#/research) uses a fixed historical sample from 2022-01-03 through 2026-12-29. The overview can include newer closes. Use the parameter map to change lookback and review interval, then compare exposure, slippage and the effects of changing the start day. The share link preserves the selected parameters. Research changes cannot submit orders.

The original SPY sample is stored in spy-research.json. The research directory indexes additional public studies. All figures use a hypothetical $20,000 starting value. Backtest results are in-sample and unaudited.

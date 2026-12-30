# Quant Lab

[Strategy overview](https://quantlab-dm.pages.dev/) · [Paper trading](https://quantlab-dm.pages.dev/#/paper)

The bilingual dashboard compares SPY trend strategies against buy and hold. It opens in English and remembers your language selection.

- `series.js` contains historical backtests through December 29, 2026.
- `backtest.json` extends each series after the market closes.
- `paper.json` contains SPY daily strategy orders, fills and normalized closing values from Alpaca Paper.

GitHub Actions publishes the two data files independently. The Cloudflare Pages site reads them directly. Orders and fills use virtual funds. Results are unaudited and do not represent real-money performance.

[策略总览](https://quantlab-dm.pages.dev/)展示历史回测，[模拟盘](https://quantlab-dm.pages.dev/#/paper)展示虚拟资金的交易记录、收盘收益和同期对比。点击右上角「中文」切换语言。数据按交易日定时更新，可能延迟。

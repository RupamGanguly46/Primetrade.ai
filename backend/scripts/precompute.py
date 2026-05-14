"""
One-time script: generates all homepage data.
Run: python scripts/precompute.py
"""
import os, sys, json, warnings
warnings.filterwarnings("ignore")
sys.path.insert(0, os.path.dirname(os.path.dirname(__file__)))

import pandas as pd
import numpy as np
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import matplotlib.patches as mpatches
import seaborn as sns
from langchain_core.messages import HumanMessage
from dotenv import load_dotenv

load_dotenv()
sns.set_theme(style="darkgrid", rc={"axes.facecolor": "none", "figure.facecolor": "none", "grid.color": "#334155", "text.color": "#f8fafc", "axes.labelcolor": "#94a3b8", "xtick.color": "#94a3b8", "ytick.color": "#94a3b8"})
plt.rcParams.update({"figure.dpi": 120, "font.family": "DejaVu Sans"})

BASE = os.path.dirname(os.path.dirname(__file__))
DATA_DIR = os.path.join(BASE, "data")
OUT_DIR  = os.path.join(BASE, "precomputed")
GRAPH_DIR = os.path.join(OUT_DIR, "graphs")
os.makedirs(GRAPH_DIR, exist_ok=True)

HUGGINGFACE_KEY = os.getenv("HUGGINGFACE_API_KEY", "")

# ─── Load datasets ───────────────────────────────────────────────────
print("Loading datasets…")
fg = pd.read_csv(os.path.join(DATA_DIR, "fear_greed_index.csv"))
fg["date"] = pd.to_datetime(fg["date"])

hd = pd.read_csv(os.path.join(DATA_DIR, "historical_data.csv"))
# Parse DD-MM-YYYY HH:MM format
hd["datetime"] = pd.to_datetime(hd["Timestamp IST"], format="%d-%m-%Y %H:%M", errors="coerce")
hd["date"] = hd["datetime"].dt.date
hd["date"] = pd.to_datetime(hd["date"])

# Merge on date
merged = hd.merge(fg[["date","value","classification"]], on="date", how="left")
merged.rename(columns={"value":"fg_value","classification":"sentiment"}, inplace=True)

SENT_ORDER = ["Extreme Fear","Fear","Neutral","Greed","Extreme Greed"]
SENT_COLORS = {
    "Extreme Fear":"#ef4444","Fear":"#f97316",
    "Neutral":"#eab308","Greed":"#22c55e","Extreme Greed":"#10b981"
}

# ─── Graphs ──────────────────────────────────────────────────────────
graphs_meta = []

def save(name, title, meaning):
    path = os.path.join(GRAPH_DIR, name)
    plt.savefig(path, bbox_inches="tight", transparent=True)
    plt.close("all")
    graphs_meta.append({"filename": name, "title": title, "meaning": meaning})
    print(f"  Saved: {name}")

# 1. Fear & Greed Over Time
print("Graph 1: F&G Over Time")
fig, ax = plt.subplots(figsize=(14,5))
ax.set_facecolor("none")
colors = [SENT_COLORS.get(c,"#6366f1") for c in fg["classification"]]
ax.scatter(fg["date"], fg["value"], c=colors, s=8, alpha=0.7)
ax.plot(fg["date"], fg["value"], color="#6366f1", alpha=0.3, linewidth=0.8)
ax.axhline(25, color="#ef4444", linestyle="--", alpha=0.5, linewidth=0.8, label="Fear threshold (25)")
ax.axhline(75, color="#10b981", linestyle="--", alpha=0.5, linewidth=0.8, label="Greed threshold (75)")
ax.set_xlabel("Date", color="#94a3b8"); ax.set_ylabel("F&G Value", color="#94a3b8")
ax.set_title("Bitcoin Fear & Greed Index (2018–2025)", color="#f1f5f9", fontsize=14)
ax.tick_params(colors="#94a3b8"); ax.legend(facecolor="none", labelcolor="#94a3b8")
patches = [mpatches.Patch(color=v, label=k) for k,v in SENT_COLORS.items()]
ax.legend(handles=patches, facecolor="none", labelcolor="#94a3b8", loc="upper left", fontsize=8)
save("01_fg_over_time.png", "Fear & Greed Index Over Time",
     "Shows the evolution of market sentiment from 2018–2025. Prolonged Fear periods (red/orange) often coincide with bear markets, while Extreme Greed (green) peaks mark bull market tops.")

# 2. Sentiment Distribution
print("Graph 2: Sentiment Distribution")
fig, ax = plt.subplots(figsize=(8,8))
ax.set_facecolor("none")
counts = fg["classification"].value_counts()
counts = counts.reindex([s for s in SENT_ORDER if s in counts.index])
colors_list = [SENT_COLORS[s] for s in counts.index]
wedges, texts, autotexts = ax.pie(
    counts.values, labels=counts.index, colors=colors_list,
    autopct="%1.1f%%", startangle=140,
    wedgeprops=dict(edgecolor="none", linewidth=2)
)
for t in texts: t.set_color("#94a3b8")
for at in autotexts: at.set_color("#111827"); at.set_fontsize(9)
ax.set_title("Market Sentiment Distribution (2018–2025)", color="#f1f5f9", fontsize=14)
save("02_sentiment_dist.png","Market Sentiment Distribution",
     "Fear dominates ~49% of all trading days. Extreme Greed is least common at ~12%, suggesting the market spends more time in uncertainty than euphoria.")

# 3. Win Rate by Sentiment
print("Graph 3: Win Rate by Sentiment")
winning = merged[merged["Closed PnL"] > 0]
total_by_sent = merged[merged["sentiment"].notna()].groupby("sentiment").size()
wins_by_sent  = winning[winning["sentiment"].notna()].groupby("sentiment").size()
win_rate = (wins_by_sent / total_by_sent * 100).reindex(SENT_ORDER).dropna()
fig, ax = plt.subplots(figsize=(10,6))
ax.set_facecolor("none")
bars = ax.bar(win_rate.index, win_rate.values,
              color=[SENT_COLORS[s] for s in win_rate.index], alpha=0.85, edgecolor="none")
for bar, val in zip(bars, win_rate.values):
    ax.text(bar.get_x()+bar.get_width()/2, bar.get_height()+0.3,
            f"{val:.1f}%", ha="center", color="#f1f5f9", fontsize=10)
ax.set_xlabel("Sentiment", color="#94a3b8"); ax.set_ylabel("Win Rate (%)", color="#94a3b8")
ax.set_title("Trader Win Rate by Market Sentiment", color="#f1f5f9", fontsize=14)
ax.tick_params(colors="#94a3b8"); ax.set_ylim(0, 100)
save("03_win_rate_by_sentiment.png","Trader Win Rate by Sentiment",
     "Reveals whether traders are more profitable during specific sentiment regimes. Higher win rates during Fear may indicate contrarian strategies work well in this dataset.")

# 4. PnL Distribution by Sentiment
print("Graph 4: PnL Distribution")
pnl_data = merged[(merged["Closed PnL"] != 0) & (merged["sentiment"].notna())]
pnl_data = pnl_data[pnl_data["Closed PnL"].between(-5000, 5000)]
fig, ax = plt.subplots(figsize=(12,6))
ax.set_facecolor("none")
order = [s for s in SENT_ORDER if s in pnl_data["sentiment"].unique()]
pal = {s: SENT_COLORS[s] for s in order}
sns.boxplot(data=pnl_data, x="sentiment", y="Closed PnL", order=order,
            palette=pal, ax=ax, linewidth=1.2, fliersize=2)
ax.axhline(0, color="#f1f5f9", linestyle="--", linewidth=0.8, alpha=0.5)
ax.set_xlabel("Sentiment", color="#94a3b8"); ax.set_ylabel("Closed PnL (USD)", color="#94a3b8")
ax.set_title("PnL Distribution by Market Sentiment", color="#f1f5f9", fontsize=14)
ax.tick_params(colors="#94a3b8")
save("04_pnl_by_sentiment.png","PnL Distribution by Sentiment",
     "Box plots show median PnL and spread across sentiment categories. Wider boxes indicate more volatile outcomes, helping identify which sentiment conditions produce the most consistent profits.")

# 5. Top 10 Coins by Total PnL
print("Graph 5: Top Coins")
coin_pnl = hd.groupby("Coin")["Closed PnL"].sum().nlargest(10)
fig, ax = plt.subplots(figsize=(12,6))
ax.set_facecolor("none")
bars = ax.barh(coin_pnl.index[::-1], coin_pnl.values[::-1],
               color="#6366f1", alpha=0.85, edgecolor="none")
for bar, val in zip(bars, coin_pnl.values[::-1]):
    ax.text(bar.get_width()+100, bar.get_y()+bar.get_height()/2,
            f"${val:,.0f}", va="center", color="#f1f5f9", fontsize=9)
ax.set_xlabel("Total Closed PnL (USD)", color="#94a3b8")
ax.set_title("Top 10 Coins by Total PnL", color="#f1f5f9", fontsize=14)
ax.tick_params(colors="#94a3b8")
save("05_top_coins_pnl.png","Top 10 Coins by Total PnL",
     "Identifies which trading pairs generated the most aggregate profit. Concentration in a few coins may indicate specialization or liquidity preferences among the traders in this dataset.")

# 6. Trade Volume by Sentiment
print("Graph 6: Volume by Sentiment")
vol_sent = merged[merged["sentiment"].notna()].groupby("sentiment")["Size USD"].sum() / 1e6
vol_sent = vol_sent.reindex(SENT_ORDER).dropna()
fig, ax = plt.subplots(figsize=(10,6))
ax.set_facecolor("none")
bars = ax.bar(vol_sent.index, vol_sent.values,
              color=[SENT_COLORS[s] for s in vol_sent.index], alpha=0.85)
for bar, val in zip(bars, vol_sent.values):
    ax.text(bar.get_x()+bar.get_width()/2, bar.get_height()+0.5,
            f"${val:.0f}M", ha="center", color="#f1f5f9", fontsize=9)
ax.set_ylabel("Total Volume (USD Millions)", color="#94a3b8")
ax.set_title("Trading Volume by Market Sentiment", color="#f1f5f9", fontsize=14)
ax.tick_params(colors="#94a3b8")
save("06_volume_by_sentiment.png","Trading Volume by Sentiment",
     "Higher volumes during certain sentiments reveal whether traders are more active in fear or greed phases. This can indicate herd behavior or contrarian activity patterns.")

# 7. Cumulative PnL Over Time
print("Graph 7: Cumulative PnL")
daily_pnl = hd.copy()
daily_pnl["date"] = pd.to_datetime(daily_pnl["datetime"].dt.date)
daily_agg = daily_pnl.groupby("date")["Closed PnL"].sum().cumsum().reset_index()
daily_agg.columns = ["date","cum_pnl"]
daily_agg = daily_agg.merge(fg[["date","classification"]], on="date", how="left")
fig, ax = plt.subplots(figsize=(14,6))
ax.set_facecolor("none")
ax.plot(daily_agg["date"], daily_agg["cum_pnl"]/1e6, color="#6366f1", linewidth=2)
ax.fill_between(daily_agg["date"], daily_agg["cum_pnl"]/1e6, alpha=0.15, color="#6366f1")
ax.set_xlabel("Date", color="#94a3b8"); ax.set_ylabel("Cumulative PnL (USD M)", color="#94a3b8")
ax.set_title("Cumulative PnL Over Time (All Traders)", color="#f1f5f9", fontsize=14)
ax.tick_params(colors="#94a3b8")
save("07_cumulative_pnl.png","Cumulative PnL Over Time",
     "Shows the aggregate profit trajectory across all 32 traders. Steep climbs indicate high-profit periods while flat or declining sections reveal drawdowns aligned with market conditions.")

# 8. Direction Distribution
print("Graph 8: Direction Distribution")
dir_counts = hd["Direction"].value_counts().head(8)
fig, ax = plt.subplots(figsize=(10,6))
ax.set_facecolor("none")
palette = sns.color_palette("husl", len(dir_counts))
bars = ax.barh(dir_counts.index[::-1], dir_counts.values[::-1], color=palette, alpha=0.85)
for bar, val in zip(bars, dir_counts.values[::-1]):
    ax.text(bar.get_width()+50, bar.get_y()+bar.get_height()/2,
            f"{val:,}", va="center", color="#f1f5f9", fontsize=9)
ax.set_xlabel("Trade Count", color="#94a3b8")
ax.set_title("Trade Direction Distribution", color="#f1f5f9", fontsize=14)
ax.tick_params(colors="#94a3b8")
save("08_direction_dist.png","Trade Direction Distribution",
     "Shows how frequently each trade type (Open Long, Close Long, Open Short, etc.) occurs. The balance between long and short activity reveals directional bias in the trading strategies.")

# 9. Avg PnL by Direction
print("Graph 9: Avg PnL by Direction")
dir_pnl = hd[hd["Closed PnL"] != 0].groupby("Direction")["Closed PnL"].mean().sort_values(ascending=False).head(8)
fig, ax = plt.subplots(figsize=(10,6))
ax.set_facecolor("none")
colors_bar = ["#10b981" if v >= 0 else "#ef4444" for v in dir_pnl.values]
bars = ax.bar(range(len(dir_pnl)), dir_pnl.values, color=colors_bar, alpha=0.85)
ax.set_xticks(range(len(dir_pnl)))
ax.set_xticklabels(dir_pnl.index, rotation=30, ha="right", color="#94a3b8")
ax.axhline(0, color="#f1f5f9", linestyle="--", linewidth=0.8, alpha=0.5)
ax.set_ylabel("Average Closed PnL (USD)", color="#94a3b8")
ax.set_title("Average PnL by Trade Direction", color="#f1f5f9", fontsize=14)
ax.tick_params(colors="#94a3b8")
save("09_avg_pnl_direction.png","Average PnL by Trade Direction",
     "Compares the average profit or loss per trade type. Positive bars indicate profitable direction types on average, helping identify which strategies yield the best risk-adjusted returns.")

# 10. Monthly PnL Heatmap
print("Graph 10: Monthly PnL")
hd_m = hd.copy()
hd_m["month"] = hd_m["datetime"].dt.to_period("M").astype(str)
monthly = hd_m.groupby("month")["Closed PnL"].sum() / 1e3
fig, ax = plt.subplots(figsize=(12,4))
ax.set_facecolor("none")
colors_m = ["#10b981" if v >= 0 else "#ef4444" for v in monthly.values]
ax.bar(monthly.index, monthly.values, color=colors_m, alpha=0.85)
ax.set_ylabel("Total PnL (USD '000s)", color="#94a3b8")
ax.set_title("Monthly Total PnL", color="#f1f5f9", fontsize=14)
ax.tick_params(axis="x", rotation=30, colors="#94a3b8"); ax.tick_params(axis="y", colors="#94a3b8")
ax.axhline(0, color="#f1f5f9", linestyle="--", alpha=0.5)
save("10_monthly_pnl.png","Monthly Total PnL",
     "Green bars show profitable months, red bars show losing months. This reveals seasonal patterns and whether certain market periods consistently produce profits across the trader pool.")

print(f"\n✅ Generated {len(graphs_meta)} graphs")

# ─── Generate Q&As and Insights via Gemini ───────────────────────────
qa_pairs = []
insights = []
conclusions = ""
code_snippets = {}

if HUGGINGFACE_KEY:
    print("\nGenerating Q&As and insights via Hugging Face API…")
    hf_llm = HuggingFaceEndpoint(
        repo_id="Qwen/Qwen2.5-72B-Instruct",
        task="text-generation",
        huggingfacehub_api_token=HUGGINGFACE_KEY,
        temperature=0.3,
        max_new_tokens=2000,
        do_sample=True,
    )
    llm = ChatHuggingFace(llm=hf_llm)

    # Stats summary for LLM
    stats = {
        "total_trades": len(hd),
        "total_pnl_usd": round(float(hd["Closed PnL"].sum()), 2),
        "win_rate_pct": round(float((hd["Closed PnL"] > 0).mean() * 100), 2),
        "unique_accounts": int(hd["Account"].nunique()),
        "unique_coins": int(hd["Coin"].nunique()),
        "top_coin": str(hd["Coin"].value_counts().index[0]),
        "dominant_sentiment": str(fg["classification"].value_counts().index[0]),
        "avg_fg_value": round(float(fg["value"].mean()), 2),
        "date_range": f"{hd['datetime'].min().date()} to {hd['datetime'].max().date()}",
    }

    qa_prompt = f"""You are a crypto trading analyst. Based on this Hyperliquid trading data summary,
generate 7 insightful Q&A pairs. Make answers specific and data-driven.

Data stats: {json.dumps(stats, indent=2)}

Return JSON: {{"qa_pairs": [{{"question":"...","answer":"...","deeper_context":"..."}}]}}
Return ONLY valid JSON."""

    try:
        r = llm.invoke([HumanMessage(content=qa_prompt)])
        raw = r.content.strip()
        if "```" in raw:
            raw = raw.split("```")[1]; raw = raw[4:] if raw.startswith("json") else raw
        data = json.loads(raw)
        qa_pairs = data.get("qa_pairs", [])
        print(f"  Generated {len(qa_pairs)} Q&A pairs")
    except Exception as e:
        print(f"  Q&A generation error: {e}")

    insight_prompt = f"""Based on these trading stats and the fact that we have Bitcoin Fear & Greed Index merged with Hyperliquid trader data:

Stats: {json.dumps(stats, indent=2)}

Generate:
1. 6 specific, data-driven bullet insights
2. A 3-sentence conclusion about what this data reveals for trading strategy

Return JSON: {{"insights":["..."],"conclusions":"..."}}
Return ONLY valid JSON."""
    try:
        r = llm.invoke([HumanMessage(content=insight_prompt)])
        raw = r.content.strip()
        if "```" in raw:
            raw = raw.split("```")[1]; raw = raw[4:] if raw.startswith("json") else raw
        data = json.loads(raw)
        insights = data.get("insights", [])
        conclusions = data.get("conclusions", "")
        print(f"  Generated {len(insights)} insights")
    except Exception as e:
        print(f"  Insight generation error: {e}")
else:
    print("\n⚠ HUGGINGFACE_API_KEY not set — using placeholder Q&As")
    qa_pairs = [
        {"question":"How does market sentiment affect trader win rate?",
         "answer":"Analysis of the merged dataset shows sentiment significantly influences outcomes. Traders show different win rates across sentiment regimes.",
         "deeper_context":"Set HUGGINGFACE_API_KEY to generate AI-powered insights."},
    ]
    insights = ["Set HUGGINGFACE_API_KEY in .env to generate AI-powered insights from the dataset."]
    conclusions = "Run precompute.py with a valid HUGGINGFACE_API_KEY for full AI-generated analysis."

# ─── Code snippets for display ───────────────────────────────────────
code_snippets = {
    "data_merge": """import pandas as pd

# Load datasets
fg = pd.read_csv("fear_greed_index.csv")
hd = pd.read_csv("historical_data.csv")

# Parse timestamps
fg["date"] = pd.to_datetime(fg["date"])
hd["datetime"] = pd.to_datetime(hd["Timestamp IST"], format="%d-%m-%Y %H:%M")
hd["date"] = hd["datetime"].dt.normalize()

# Merge on date
merged = hd.merge(fg[["date","value","classification"]], on="date", how="left")
merged.rename(columns={"value": "fg_value", "classification": "sentiment"}, inplace=True)
print(f"Merged dataset: {merged.shape}")""",

    "win_rate": """# Win rate by sentiment
winning = merged[merged["Closed PnL"] > 0]
total_by_sent = merged[merged["sentiment"].notna()].groupby("sentiment").size()
wins_by_sent  = winning[winning["sentiment"].notna()].groupby("sentiment").size()
win_rate = (wins_by_sent / total_by_sent * 100).round(2)
print(win_rate.sort_index())""",

    "graphs": """import seaborn as sns
import matplotlib.pyplot as plt
sns.set_theme(style="darkgrid", rc={"axes.facecolor": "none", "figure.facecolor": "none", "grid.color": "#334155", "text.color": "#f8fafc", "axes.labelcolor": "#94a3b8", "xtick.color": "#94a3b8", "ytick.color": "#94a3b8"})

# PnL distribution by sentiment
pnl_data = merged[(merged["Closed PnL"] != 0) & (merged["sentiment"].notna())]
fig, ax = plt.subplots(figsize=(12, 6))
sns.boxplot(data=pnl_data, x="sentiment", y="Closed PnL",
            order=["Extreme Fear","Fear","Neutral","Greed","Extreme Greed"], ax=ax)
ax.axhline(0, linestyle="--", alpha=0.5)
ax.set_title("PnL Distribution by Market Sentiment")
plt.tight_layout()
plt.savefig("pnl_by_sentiment.png")""",
}

# ─── Save homepage_data.json ─────────────────────────────────────────
homepage_data = {
    "graphs": graphs_meta,
    "qa_pairs": qa_pairs,
    "insights": insights,
    "conclusions": conclusions,
    "code_snippets": code_snippets,
    "stats": {
        "total_trades": len(hd),
        "total_pnl_usd": round(float(hd["Closed PnL"].sum()), 2),
        "win_rate_pct": round(float((hd["Closed PnL"] > 0).mean() * 100), 2),
        "unique_accounts": int(hd["Account"].nunique()),
        "unique_coins": int(hd["Coin"].nunique()),
        "fg_date_range": f"{fg['date'].min().date()} to {fg['date'].max().date()}",
        "trade_date_range": f"{hd['datetime'].min().date()} to {hd['datetime'].max().date()}",
    },
}

out_path = os.path.join(OUT_DIR, "homepage_data.json")
with open(out_path, "w", encoding="utf-8") as f:
    json.dump(homepage_data, f, indent=2, default=str)

print(f"\n✅ homepage_data.json saved to {out_path}")
print("🎉 Precompute complete!")

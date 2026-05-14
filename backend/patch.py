import re

path = 'e:/Primetrade.ai/backend/scripts/precompute.py'
with open(path, 'r', encoding='utf-8') as f:
    code = f.read()

# Remove unused import
code = re.sub(r'from langchain_google_genai import ChatGoogleGenerativeAI\n', '', code)

# Make facecolors transparent/none for better glass UI blending
code = code.replace(', facecolor="#111827"', '')
code = code.replace('ax.set_facecolor("#1f2937")', 'ax.set_facecolor("none")')
code = code.replace('facecolor="#111827"', 'transparent=True')
code = code.replace('facecolor="#1f2937"', 'facecolor="none"')
code = code.replace('edgecolor="#111827"', 'edgecolor="none"')
code = code.replace('plt.savefig(path, bbox_inches="tight")', 'plt.savefig(path, bbox_inches="tight", transparent=True)')

# Update overall seaborn theme
code = code.replace('sns.set_theme(style="darkgrid", palette="husl")', 'sns.set_theme(style="darkgrid", rc={"axes.facecolor": "none", "figure.facecolor": "none", "grid.color": "#334155", "text.color": "#f8fafc", "axes.labelcolor": "#94a3b8", "xtick.color": "#94a3b8", "ytick.color": "#94a3b8"})')

with open(path, 'w', encoding='utf-8') as f:
    f.write(code)

print('Patched precompute.py successfully')

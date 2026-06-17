import re

with open('index.html', 'r', encoding='utf-8') as f:
    content = f.read()

match = re.search(r'<div class="team-diamond">(.*?)</div>\s*</section>', content, re.DOTALL)
if not match:
    print('Not found')
    exit(1)

diamond_html = match.group(1)

# Extract all team-card divs
cards = re.split(r'(?=<!-- [A-Z]+ -->)', diamond_html)
cards = [c.strip() for c in cards if c.strip()]

# Filter out the <div class="team-row row-X"> and </div> parts
clean_cards = []
for c in cards:
    # A card block starts with <!-- NAME --> and ends with </div> (multiple times)
    # Actually, it's safer to just extract the raw <div class="team-card" ... to its matching closing </div>
    pass

# Better approach: Extract all team cards from the diamond_html
cards = re.findall(r'(<!-- [A-Z]+ -->\s*<div class="team-card" data-member=".*?">.*?</div[^>]*>\s*</div[^>]*>\s*</div[^>]*>\s*</div[^>]*>)', diamond_html, re.DOTALL)

new_grid = '<div class="team-grid">\n'
for card in cards:
    new_grid += '                ' + card + '\n'
new_grid += '            </div>'

new_content = content[:match.start()] + new_grid + '\n        </section>' + content[match.end()+10:]
with open('index.html', 'w', encoding='utf-8') as f:
    f.write(new_content)
print('Done!')

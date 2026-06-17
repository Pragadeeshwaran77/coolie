import re

with open('index.html', 'r', encoding='utf-8') as f:
    content = f.read()

# Extract the team-grid portion
match = re.search(r'<div class="team-grid">(.*?)</div>\s*</section>', content, re.DOTALL)
if not match:
    print('Not found')
    exit(1)

grid_html = match.group(1)

# Split by <!-- NAME -->
cards = re.split(r'(?=<!-- [A-Z]+ -->)', grid_html)
cards = [c.strip() for c in cards if c.strip()]

card_dict = {}
for c in cards:
    m = re.search(r'<!-- ([A-Z]+) -->', c)
    if m:
        card_dict[m.group(1)] = c

new_grid = """<div class="team-diamond">
    <div class="team-row row-1">
        """ + card_dict.get('AJAYKUMAR', '') + """
    </div>
    <div class="team-row row-2">
        """ + card_dict.get('BALA', '') + """
        """ + card_dict.get('RIJI', '') + """
    </div>
    <div class="team-row row-3">
        """ + card_dict.get('STEFAN', '') + """
        """ + card_dict.get('KAMAL', '') + """
    </div>
    <div class="team-row row-4">
        """ + card_dict.get('VASANTHAKUMAR', '') + """
        """ + card_dict.get('THAYA', '') + """
    </div>
    <div class="team-row row-5">
        """ + card_dict.get('PRAGADEESH', '') + """
    </div>
</div>"""

new_content = content[:match.start()] + new_grid + '\n        </section>' + content[match.end()+10:]
with open('index.html', 'w', encoding='utf-8') as f:
    f.write(new_content)
print('Done!')

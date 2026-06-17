import re

with open('index.html', 'r', encoding='utf-8') as f:
    content = f.read()

coolie_map = {
    'AJAYKUMAR': '010',
    'BALA': '002',
    'RIJI': '011',
    'STEFAN': '033',
    'KAMAL': '020',
    'VASANTHAKUMAR': '006',
    'THAYA': '012',
    'PRAGADEESH': '007'
}

def replace_member(match):
    name = match.group(1)
    tag = f'<div class="coolie-no">COOLIE NO: {coolie_map[name]}</div>\n                            <h3 class="member-name">{name}</h3>'
    return tag

new_content = re.sub(r'<h3 class="member-name">([A-Z]+)</h3>', replace_member, content)

with open('index.html', 'w', encoding='utf-8') as f:
    f.write(new_content)

with open('style.css', 'a', encoding='utf-8') as f:
    f.write('''
.coolie-no {
    font-size: 0.85rem;
    color: var(--gold-primary);
    font-weight: 700;
    letter-spacing: 2px;
    margin-bottom: 5px;
    text-shadow: 0 0 5px rgba(212, 175, 55, 0.5);
    background: rgba(212, 175, 55, 0.1);
    padding: 3px 10px;
    border-radius: 4px;
    display: inline-block;
    border: 1px solid rgba(212, 175, 55, 0.3);
}
''')

print('Done!')

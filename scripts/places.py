"""Brings the map data behind "Which shop?" up to date: python3 scripts/places.py

It needs Python with `pip install pyarrow requests`, and takes about half a minute. It reads the newest Overture Maps release
and rewrites two things in src/places.json: the streets, and where each chain has shops. The malls and areas there were picked
by hand, the busiest first, so a new mall is added to that list by hand, at the end, before this runs.
A new chain is added to CHAINS below. Look at the difference before you commit it.
"""
import collections, concurrent.futures, io, json, pathlib, re, unicodedata
import pyarrow as pa, pyarrow.compute as pc, pyarrow.parquet as pq, requests

OUT = pathlib.Path(__file__).parent.parent / 'src' / 'places.json'
BUCKET = 'https://overturemaps-us-west-2.s3.amazonaws.com/'
WEST, SOUTH, EAST, NORTH = 103.59, 1.15, 104.10, 1.48
COLUMNS = ['names', 'addresses', 'confidence', 'bbox', 'operating_status']
# The name to show, and how its shops are called in the map data, in small letters without signs
CHAINS = '''FairPrice|(ntuc )?fairprice( supermarket| singapore)?
FairPrice Finest|(ntuc )?fairprice finest.*
FairPrice Xtra|(ntuc )?fairprice xtra.*
Sheng Siong|sheng siong( supermarket.*| hypermarket.*)?
Giant|giant( super| supermarket.*| hypermarket.*| express.*| singapore)?
Cold Storage|cold storage.*
CS Fresh|cs fresh.*
Prime Supermarket|prime supermarket.*
HAO Mart|hao ?mart.*
U Stars Supermarket|u ?stars?( supermarket.*)?
Ang Mo Supermarket|ang mo supermarket.*
Fortune Supermarket|fortune supermarket.*
Scarlett Supermarket|scarlett( supermarket.*)?
Don Don Donki|don don donki.*
Little Farms|little farms.*
Mustafa Centre|mustafa cent.*
Shine Korea|shine korea.*
Kuriya Japanese Market|kuriya japanese.*
Song Fish|song fish.*
Phoon Huat|(redman by )?phoon huat.*
Surrey Hills Grocer|surrey hills.*
7-Eleven|7 eleven.*
Cheers|cheers( singapore| store.*)?
Buzz|buzz
Choices|choices
Guardian|guardian( health.*| pharmacy.*| singapore)?
Watsons|watsons.*
Unity|unity( pharmacy| ntuc.*)?
Welcia-BHG|welcia.*
Venus Beauty|venus beauty.*
Hockhua Tonic|hock ?hua.*
Eu Yan Sang|eu yan sang.*
The Body Shop|the body shop.*
Sephora|sephora.*
Daiso|daiso.*
Valu$|valu( dollar)?|valudollar.*
Japan Home|japan home.*
ABC Bargain Centre|abc bargain.*
Miniso|miniso.*
Mr DIY|mr d ?i ?y.*
Selffix DIY|selffix.*
Horme Hardware|horme.*
Nippon Home|nippon home.*
myCK|myck.*
Muji|muji.*
IKEA|ikea.*
Marks & Spencer|marks (and )?spencer.*
Takashimaya|takashimaya.*
Popular Bookstore|popular( bookstore.*| book.*)?
Books Kinokuniya|(books )?kinokuniya.*
Evergreen Stationery|evergreen stationery.*
Smiggle|smiggle.*
Typo|typo( singapore)?
Art Friend|art friend.*
Toys R Us|toys ?r ?us.*
Kiddy Palace|kiddy palace.*
LEGO|lego( store.*| certified.*)?
Pet Lovers Centre|pet lovers centre.*
Challenger|challenger( .*)?
Courts|courts.*
Harvey Norman|harvey norman.*
Best Denki|best denki.*
Gain City|gain city.*
iStudio|istudio.*
Decathlon|decathlon.*
Uniqlo|uniqlo.*
H&M|h m
Cotton On|cotton on( .*)?
Bata|bata( .*)?
Nike|nike( .*)?
Adidas|adidas( .*)?'''
# Other names of a mall in an address
ALSO = {'imm building': 'IMM', 'lot one shoppers mall': 'Lot One', 'ion': 'ION Orchard', 'clementi mall': 'The Clementi Mall', 'seletar mall': 'The Seletar Mall'}


class Remote(io.RawIOBase):
    """A file on the web of which only the needed parts are fetched."""
    def __init__(self, key, size): self.key, self.size, self.at = key, size, 0
    def readable(self): return True
    def seekable(self): return True
    def tell(self): return self.at
    def seek(self, to, whence=0):
        self.at = to + (0, self.at, self.size)[whence]
        return self.at
    def read(self, count=-1):
        count = self.size - self.at if count < 0 else min(count, self.size - self.at)
        if count <= 0: return b''
        answer = requests.get(BUCKET + self.key, headers={'Range': f'bytes={self.at}-{self.at + count - 1}'}, timeout=120)
        answer.raise_for_status()
        self.at += len(answer.content)
        return answer.content


def listing(**what): return requests.get(BUCKET, params={'list-type': 2, **what}, timeout=60).text


def part(file):
    data = pq.ParquetFile(Remote(file[0], int(file[1])))
    meta = data.metadata
    column = {meta.schema.column(i).path: i for i in range(meta.num_columns)}
    def near(group):
        edge = lambda name: meta.row_group(group).column(column['bbox.' + name]).statistics
        return edge('xmin').min <= EAST and edge('xmax').max >= WEST and edge('ymin').min <= NORTH and edge('ymax').max >= SOUTH
    groups = [g for g in range(meta.num_row_groups) if near(g)]
    if not groups: return None
    table = data.read_row_groups(groups, columns=COLUMNS)
    box = table['bbox'].combine_chunks()
    x, y = pc.struct_field(box, 'xmin'), pc.struct_field(box, 'ymin')
    return table.filter(pc.and_(pc.and_(pc.greater(x, WEST), pc.less(x, EAST)), pc.and_(pc.greater(y, SOUTH), pc.less(y, NORTH))))


def n(text): return re.sub(r'[^a-z0-9]+', ' ', unicodedata.normalize('NFKD', re.sub("['’]", '', text or '')).lower()).strip()


release = sorted(re.findall(r'<Prefix>(release/[\d.-]+/)</Prefix>', listing(prefix='release/', delimiter='/')))[-1]
files = re.findall(r'<Key>(.*?)</Key>.*?<Size>(\d+)</Size>', listing(prefix=f'{release}theme=places/type=place/'))
with concurrent.futures.ThreadPoolExecutor(8) as pool:
    rows = pa.concat_tables([t for t in pool.map(part, files) if t is not None]).to_pylist()
t = [r for r in rows if (r['addresses'] or [{}])[0].get('country') == 'SG' and r['operating_status'] not in ('permanently_closed', 'temporarily_closed')]
old = json.loads(OUT.read_text())
places = old['places']

# Streets that stand in at least 12 addresses, the busiest first
W=dict(rd='Road',road='Road',st='Street',street='Street',str='Street',ave='Avenue',avenue='Avenue',av='Avenue',dr='Drive',drive='Drive',cres='Crescent',crescent='Crescent',ln='Lane',lane='Lane',way='Way',link='Link',pl='Place',place='Place',cl='Close',close='Close',walk='Walk',wk='Walk',terrace='Terrace',ter='Terrace',loop='Loop',ring='Ring',blvd='Boulevard',boulevard='Boulevard',central='Central',ctrl='Central',quay='Quay',grove='Grove',view='View',rise='Rise')
PRE=dict(upp='Upper',upper='Upper',jln='Jalan',jalan='Jalan',lor='Lorong',lorong='Lorong',bt='Bukit',tg='Tanjong',kg='Kampong',nth='North',sth='South',mt='Mount',saint='Saint')
st=collections.Counter()
rx=re.compile(r"\b\d+[A-Z]?,? ((?:[A-Z][A-Za-z'’]+ ){1,4}?)(Rd|Road|St|Street|Ave|Avenue|Dr|Drive|Cres|Crescent|Ln|Lane|Way|Link|Pl|Place|Close|Walk|Terrace|Loop|Ring|Blvd|Boulevard|Central|Quay|Grove|View|Rise)\b\.?(?: (East|West|North|South)\b)?(?: (\d{1,3})\b)?(?!\s*[A-Z][a-z]+ (?:Road|Rd|St|Ave))")
rj=re.compile(r"\b\d+[A-Z]?,? ((?:Jalan|Jln|Lorong|Lor)\.? (?:\d+ )?(?:[A-Z][a-z]+ ?){1,3})(?=,|$)")
for r in t:
    a=r['addresses'][0]['freeform'] or ''
    m=rx.search(a)
    if m:
        w=m[1].split(); 
        if w[0].lower() in('blk','block','singapore','level','unit','the'):continue
        st[' '.join([PRE.get(x.lower(),x) for x in w]+[W[m[2].lower()]]+([m[3]] if m[3] else [])+([m[4]] if m[4] else []))]+=1
    else:
        m=rj.search(a)
        if m: st[' '.join(PRE.get(x.lower().strip('.'),x) for x in m[1].split())]+=1
known = {n(p) for p in places}
streets = []
for name, count in st.most_common():
    if count >= 12 and n(name) not in known and not name.startswith('Singapore') and ' Ind ' not in name:
        known.add(n(name))
        streets.append(name)

# A shop is at the mall that its name or address says, or else in the area with the longest name there
keys = sorted(((i not in old['malls'], -len(n(p)), n(p), i) for i, p in enumerate(places)))
CH = {name: re.compile(f'(?:{rule})$') for name, rule in (line.split('|', 1) for line in CHAINS.split('\n'))}
branches = {name: set() for name in CH}
for r in t:
    name, address = n(r['names']['primary']), n(r['addresses'][0]['freeform'])
    for chain, rule in CH.items():
        if r['confidence'] < .6 or not rule.match(name): continue
        where = f' {address}  {name} '
        also = next((places.index(mall) for words, mall in ALSO.items() if f' {words} ' in where), None)
        at = also if also is not None else next((i for _, _, words, i in keys if f' {words} ' in where and words != n(chain)), None)
        if at is not None: branches[chain].add(at)

new = {'shops': list(CH), 'places': places, 'malls': old['malls'], 'streets': streets, 'branches': {name: sorted(at) for name, at in branches.items()}}
OUT.write_text(json.dumps(new, ensure_ascii=False, separators=(',', ':')) + '\n')
print(release, len(t), 'places in Singapore;', len(streets), 'streets;', sum(map(len, branches.values())), 'shops of', len(CH), 'chains')

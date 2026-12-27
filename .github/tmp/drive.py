import subprocess,re,time,base64,io,html
from PIL import Image
def sh(c,b=False):
    r=subprocess.run(['adb']+c,capture_output=True,timeout=60); return r.stdout if b else r.stdout.decode(errors='replace')
def nodes():
    sh(['shell','uiautomator','dump','/sdcard/u.xml']); x=sh(['shell','cat','/sdcard/u.xml']); out=[]
    for m in re.finditer(r'<node [^>]*>',x):
        n=dict(re.findall(r'([\w-]+)="([^"]*)"',m[0])); b=list(map(int,re.findall(r'-?\d+',n['bounds']))); out.append((html.unescape(n['text'] or n['content-desc']),n['class'],b))
    return out
def find(t):
    for i in range(8):
        for n in nodes():
            if t in n[0] or t in n[1]: return n[2]
        time.sleep(2)
    print('NOTFOUND',t,[n[0][:40] for n in nodes() if n[0]]); return [0,0,2,2]
def tap(t):
    b=find(t); sh(['shell','input','tap',str((b[0]+b[2])//2),str((b[1]+b[3])//2)])
def shot(n):
    im=Image.open(io.BytesIO(sh(['exec-out','screencap','-p'],True))).convert('RGB'); im.thumbnail((400,900)); f=io.BytesIO(); im.save(f,'JPEG',quality=60)
    print(f'IMG:{n}:'+base64.b64encode(f.getvalue()).decode(),flush=True)
def log(l):
    time.sleep(3); o=sh(['logcat','-d','-s','ReactNativeJS']); sh(['logcat','-c'])
    print('##',l,'|',[m for m in re.findall(r'LOC (.*)',o)][-3:],[x[-200:] for x in o.splitlines() if 'LOC' not in x and 'ReactNativeJS' in x][-3:],flush=True)
def seen(l):
    print('  text',l,[n[0][:70] for n in nodes() if n[0]][:14],flush=True)
P='com.bookreaderapp.next'
def start(): sh(['shell','am','start','-n',P+'/.MainActivity']); time.sleep(8)
def typ(t): sh(['shell','input','text',t.replace(' ','%s')]); time.sleep(2)
def key(k): sh(['shell','input','keyevent',k]); time.sleep(3)
start(); seen('first start'); sh(['shell','am','force-stop',P]); print(sh(['root'])); time.sleep(5); sh(['wait-for-device'])
DB=f'/data/data/{P}/files/SQLite/words.db'
OLD="""PRAGMA journal_mode=DELETE; DROP TABLE saved_words; CREATE TABLE saved_words (id INTEGER PRIMARY KEY, original TEXT NOT NULL, translation TEXT NOT NULL, source TEXT NOT NULL, sentence TEXT NOT NULL, bookTitle TEXT NOT NULL, savedAt INTEGER NOT NULL, UNIQUE (source, original, translation)); INSERT INTO saved_words VALUES (7,'Zug','train','de','Der Zug kam.','Lindau',123); PRAGMA user_version=2;"""
open('/tmp/old.sql','w').write(OLD); sh(['push','/tmp/old.sql','/data/local/tmp/old.sql'])
def sql(c): r=subprocess.run(['adb','shell',c],capture_output=True,text=True); print('sql',r.stdout,r.stderr,flush=True)
sql(f'sqlite3 {DB} < /data/local/tmp/old.sql; chown $(stat -c %u:%g /data/data/{P}/files) {DB}*; restorecon {DB}*; ls -lZ {DB}*')
start(); shot('library'); tap('Saved words'); time.sleep(2); seen('words after upgrade'); key('BACK')
tap('Translate'); time.sleep(3); shot('empty'); typ('Feierabend'); key('ENTER'); seen('no code'); shot('nocode')
tap('Enter your access code'); time.sleep(2); typ('test'); tap('Save'); time.sleep(4); seen('with code'); shot('done')
tap('Save'); time.sleep(2); seen('saved'); shot('saved')
tap('Clear the text'); time.sleep(2); seen('cleared'); tap('German to English'); time.sleep(1); typ('train station'); shot('typing'); tap('Text to translate'); 
b=[n for n in nodes() if n[0]=='Translate'][-1][2]; sh(['shell','input','tap',str((b[0]+b[2])//2),str((b[1]+b[3])//2)]); time.sleep(3); seen('english'); shot('english')
tap('Save'); time.sleep(2); tap('English to German'); time.sleep(1); seen('swapped back')
key('BACK'); seen('after back 1')
if not any('Books'==n[0] for n in nodes()): key('BACK')
tap('Saved words'); time.sleep(2); seen('words'); shot('words')
tap('Search saved words'); typ('lindau'); seen('search')
sql(f"sqlite3 {DB} 'select * from saved_words; pragma user_version'")
print(sh(['logcat','-d','-b','crash'])[-1500:]); log('js')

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
sh(['shell','am','start','-n',P+'/.MainActivity']); time.sleep(8)
tap('Try the sample story'); time.sleep(10); shot('open'); log('open'); seen('open')
sb=find('SeekBar'); pad=44; y=(sb[1]+sb[3])//2; X=lambda f:int(sb[0]+pad+f*(sb[2]-sb[0]-2*pad))
print('seekbar',sb)
p=subprocess.Popen(['adb','shell','input','swipe',str(X(0)),str(y),str(X(.8)),str(y),'4000']); time.sleep(2.5); shot('drag'); p.wait(); log('drag .8'); shot('dragged')
def bar(f): sh(['shell','input','tap',str(X(f)),str(y)])
sh(['shell','input','swipe',str(X(.8)),str(y),str(X(1.1)),str(y),'600']); log('drag to end'); shot('end'); seen('end')
h=1200
def nxt(): sh(['shell','input','swipe','900',str(h),'150',str(h),'200'])
def prv(): sh(['shell','input','swipe','150',str(h),'900',str(h),'200'])
prv(); log('prev right after end'); shot('end-prev')
nxt(); log('next to last'); nxt(); log('next past last (swiped)'); prv(); log('prev after that')
bar(.70); log('jump .70'); shot('j70'); prv(); log('.70 prev'); bar(.70); log('jump .70'); nxt(); log('.70 next'); shot('j70next')
bar(0); log('start'); shot('start')
for i in range(1,40,3): 
    bar(i/40); time.sleep(.9)
    o=sh(['logcat','-d','-s','ReactNativeJS']); sh(['logcat','-c']); print('  tap',i/40,re.findall(r'LOC (.*)',o)[-1:],flush=True)
tap('Chapters'); time.sleep(2); shot('chapters'); sh(['shell','input','swipe','500','1700','500','2100','300']); tap('Die Fahrt'); log('Die Fahrt'); shot('fahrt')
tap('Chapters'); time.sleep(1); tap('Über den Bergen'); log('Über den Bergen'); shot('ueber'); seen('ueber')
tap('Chapters'); time.sleep(2); shot('chapters-shared'); sh(['shell','input','keyevent','BACK']); time.sleep(1); shot('back-closes')
sh(['shell','input','swipe','500','1000','500','1000','1200']); time.sleep(3); shot('selected'); bar(.2); log('jump with selection'); shot('selected-jump')
sh(['shell','input','keyevent','BACK']); time.sleep(3); shot('library'); tap('Testbuch'); time.sleep(5); log('reopened'); shot('reopened')
tap('Reading settings'); time.sleep(1); tap('Scroll'); time.sleep(1); sh(['shell','input','keyevent','BACK']); log('scroll mode')
for f in (.5,1.0):
    sh(['shell','input','swipe',str(X(.3)),str(y),str(X(f*1.05)),str(y),'600']); log(f'scroll {f}'); shot(f'scroll{f}')
tap('Chapters'); time.sleep(1); tap('Über den Bergen'); log('scroll Über'); shot('scroll-ueber')
print(sh(['logcat','-d','-b','crash'])[-1500:])

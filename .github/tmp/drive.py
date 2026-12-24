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
def bar(f): sh(['shell','input','tap',str(X(f)),str(y)])
h=1200
def nxt(d='200'): sh(['shell','input','swipe','900',str(h),'150',str(h),d])
def prv(d='200'): sh(['shell','input','swipe','150',str(h),'900',str(h),d])
for k in range(9): nxt(); log(f'plain next {k+1}')
for k in range(4): prv(); log(f'plain prev {k+1}')
for f in (.25,.70,.40):
    for name,go in (('next',nxt),('prev',prv)):
        bar(.02); time.sleep(2); bar(f); log(f'=== jump {f}')
        for k in range(3): go(); log(f'{name} {k+1}')
bar(.02); time.sleep(2); bar(.25); log('=== jump .25 slow swipes')
for k in range(2): prv('600'); log(f'slow prev {k+1}')
tap('Chapters'); time.sleep(2); tap('Über den Bergen'); log('=== chapter')
for k in range(2): nxt(); log(f'next {k+1}')
tap('Chapters'); time.sleep(2); tap('Über den Bergen'); log('=== chapter')
for k in range(2): prv(); log(f'prev {k+1}')
sh(['shell','input','keyevent','BACK']); time.sleep(2); tap('Testbuch'); log('=== reopened')
for k in range(2): nxt(); log(f'next {k+1}')

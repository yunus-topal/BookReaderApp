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
def label(): print('   back:',[n[0] for n in nodes() if 'Back to where' in n[0]],flush=True)
label(); bar(.25); log('jump .25'); label(); bar(.6); log('jump .6'); label(); shot('after2')
tap('Chapters'); time.sleep(1); tap('Die Fahrt'); log('chapter Fahrt'); label(); shot('after3')
tap('Back to where'); log('back 1'); label(); shot('back1')
tap('Back to where'); log('back 2'); label()
sh(['shell','am','force-stop',P]); sh(['shell','am','start','-n',P+'/.MainActivity']); time.sleep(8); tap('Testbuch'); time.sleep(5); log('after killing the app'); label()
tap('Back to where'); log('back 3'); label(); shot('back3')
bar(.25); log('jump .25'); bar(.4); log('jump .4'); label()
for k in range(12):
    if k%2: sh(['shell','input','swipe','900','1200','150','1200','200'])
    else: sh(['shell','input','tap','1050','1200'])
    log(f'turn {k+1}'); label()
bar(.5); log('jump .5'); label()
tap('Reading settings'); time.sleep(2); shot('settings'); tap('With chapters'); time.sleep(1); sh(['shell','input','keyevent','BACK']); log('hidden'); shot('hidden'); label()
bar(.9); log('tap where the bar was'); label()
sh(['shell','input','swipe','300','2330','300','1500','150']); time.sleep(3); shot('home'); log('swiped home')
sh(['shell','am','start','-n',P+'/.MainActivity']); time.sleep(4); log('returned'); label()
tap('Chapters'); time.sleep(2); shot('panel'); b=find('SeekBar'); print('panel bar',b)
yy=(b[1]+b[3])//2
p=subprocess.Popen(['adb','shell','input','swipe',str(X(.5)),str(yy),str(X(.85)),str(yy),'4000']); time.sleep(3.6); shot('panel-drag'); p.wait(); log('panel drag'); label(); shot('panel-after')
tap('Back to where'); log('back'); label()
print(sh(['logcat','-d','-b','crash'])[-1500:])

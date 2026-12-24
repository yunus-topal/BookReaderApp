import zipfile
def ch(n,anchors=1):
    b=''
    for a in range(anchors):
        b+=f'<h1 id="{"über" if a else "a"}{n}">Datei {n} Teil {a+1}</h1>'
        b+=''.join(f'<p>Absatz {n}.{a+1}.{i}. '+f'Der Zug Nummer {i*7} fuhr langsam durch das Tal, und Anna sah aus dem Fenster auf die dunklen Berge. '*4+'</p>' for i in range(1,16))
    return f'<?xml version="1.0" encoding="UTF-8"?><html xmlns="http://www.w3.org/1999/xhtml" lang="de"><head><title>{n}</title></head><body>{b}<p>ENDE DATEI {n}</p></body></html>'
z=zipfile.ZipFile('mobile/assets/books/sample.epub','w'); z.writestr('mimetype','application/epub+zip')
z.writestr('META-INF/container.xml','<?xml version="1.0"?><container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container"><rootfiles><rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/></rootfiles></container>')
N=range(1,7)
z.writestr('OEBPS/content.opf','<?xml version="1.0"?><package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="i"><metadata xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:identifier id="i">test</dc:identifier><dc:title>Testbuch</dc:title><dc:language>de</dc:language><meta property="dcterms:modified">2026-01-01T00:00:00Z</meta></metadata><manifest><item id="nav" href="nav.xhtml" media-type="application/xhtml+xml" properties="nav"/>'+''.join(f'<item id="c{n}" href="c{n}.xhtml" media-type="application/xhtml+xml"/>' for n in N)+'</manifest><spine>'+''.join(f'<itemref idref="c{n}"/>' for n in N)+'</spine></package>')
toc='<li><span>Erster Teil</span><ol><li><a href="c1.xhtml">Der Bahnhof</a></li><li><a href="c2.xhtml">Die Fahrt</a></li></ol></li><li><a href="c4.xhtml#a4">Der Garten</a></li><li><a href="c4.xhtml#%C3%BCber4">Über den Bergen</a></li><li><a href="c5.xhtml">Ein sehr langer Kapitelname, der auf dem Telefon ganz sicher nicht in eine Zeile passt</a></li><li><a href="c6.xhtml">Das Ende</a></li>'
toc+=''.join(f'<li><a href="c6.xhtml#p{i}">Anhang {i}</a></li>' for i in range(1,9))
z.writestr('OEBPS/nav.xhtml',f'<?xml version="1.0"?><html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops"><head><title>x</title></head><body><nav epub:type="toc"><ol>{toc}</ol></nav></body></html>')
for n in N: z.writestr(f'OEBPS/c{n}.xhtml',ch(n,2 if n==4 else 1))
z.close()

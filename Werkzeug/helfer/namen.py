# Startbogen je neu gebauter Strecke finden (2048x320) und in texte.txt eintragen, alte Einträge der Strecke entfernen
import sys,os,struct,glob,time
W='D:/GermanKartUnreal/'; p=W+'Werkzeug/schilder/texte.txt'; L=open(p,encoding='utf-8-sig').read().splitlines()
for n in sys.argv[1:]:
    L=[z for z in L if not z.startswith(n+'_')]; F=[]
    neu=os.path.getmtime(W+f'Import/{n}.json')
    for f in glob.glob(W+f'Import/T_{n}_*.png'):
        if os.path.getmtime(f)<neu-120: continue
        b=open(f,'rb').read(24)
        if struct.unpack('>II',b[16:24])==(2048,320): F.append(os.path.basename(f)[2:-4])
    print(n,F); L+= [f+'={NAME}' for f in F]
open(p,'w',encoding='utf8',newline='\n').write('\n'.join(L)+'\n')

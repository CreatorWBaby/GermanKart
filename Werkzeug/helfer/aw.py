import re,collections
t=open('D:/GermanKartUnreal/Saved/auswertung.txt',encoding='utf8').read(); S=collections.defaultdict(lambda:[0,0,0])
for z in t.split('\n'):
    if 'Schnitt je Kartart' in z:
        for n,a,p,s in re.findall(r' ([^\s|:]+) (\d+) ([\d.]+) (\d+) \|',z): S[n][0]+=int(a); S[n][1]+=float(p)*(float(p)>=0) if 0 else float(p); S[n][2]+=int(s)
print({n:(a,round(p/a,2),round(100*s/a,1)) for n,(a,p,s) in S.items()})
for o in ('Skyline','Saalburg','Wilhelmshoehe'):
    i=t.index("== "+o); print("\n".join(z[:420] for z in t[i:i+3800].split("\n") if "Gegner" in z or "je Kart:" in z))

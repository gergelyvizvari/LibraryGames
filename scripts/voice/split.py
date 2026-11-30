import subprocess,re,sys,json,hashlib,os
sys.path.insert(0,'.')
from lines import B
out=sys.argv[1]; os.makedirs(out,exist_ok=True)
manifest={}; bad=[]
for name,(tone,ls) in B.items():
    src=f'{name}.mp3'
    dur=float(subprocess.run(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',src],capture_output=True,text=True).stdout)
    for d in (0.9,0.8,1.0,0.7):
        log=subprocess.run(['ffmpeg','-i',src,'-af',f'silencedetect=noise=-40dB:d={d}','-f','null','-'],capture_output=True,text=True).stderr
        st=[float(x) for x in re.findall(r'silence_start: ([\d.]+)',log)]
        en=[float(x) for x in re.findall(r'silence_end: ([\d.]+)',log)]
        # inner gaps only
        gaps=[(s,e) for s,e in zip(st,en) if s>0.2 and e<dur-0.1]
        if len(gaps)==len(ls)-1: break
    if len(gaps)!=len(ls)-1:
        bad.append((name,len(gaps)+1,len(ls))); continue
    starts=[0]+[e-0.06 for s,e in gaps]; ends=[s+0.12 for s,e in gaps]+[dur]
    for (shown,_),a,b in zip(ls,starts,ends):
        f=hashlib.sha1(shown.encode()).hexdigest()[:10]+'.mp3'
        subprocess.run(['ffmpeg','-y','-loglevel','error','-ss',f'{a:.3f}','-to',f'{b:.3f}','-i',src,'-af','silenceremove=start_periods=1:start_threshold=-45dB,afade=t=in:d=0.01,areverse,silenceremove=start_periods=1:start_threshold=-45dB,afade=t=in:d=0.02,areverse,afade=t=in:d=0.02','-ac','1','-b:a','64k',f'{out}/{f}'],check=True)
        manifest[shown]=f
json.dump(manifest,open('manifest.json','w'),ensure_ascii=False,indent=1)
print('ok',len(manifest),'bad',bad)

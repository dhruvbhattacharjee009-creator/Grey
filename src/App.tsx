import React, { useEffect, useMemo, useRef, useState } from 'react'
import { Aperture, ArrowDownToLine, Check, ChevronDown, CircleHelp, Crop, Eye, FileImage, Focus, ImagePlus, Layers, Maximize2, Minus, MoreHorizontal, RotateCcw, SlidersHorizontal, Sparkles, Sun, Undo2, Redo2, WandSparkles, X } from 'lucide-react'

type A = { exposure:number; contrast:number; highlights:number; shadows:number; temperature:number; saturation:number; fade:number; grain:number; vignette:number }
type P = { name:string; values:Partial<A> }
const initial:A={exposure:0,contrast:0,highlights:0,shadows:0,temperature:0,saturation:0,fade:0,grain:0,vignette:0}
const presets:P[]=[
{name:'Original',values:{}},{name:'35mm',values:{contrast:12,saturation:-12,temperature:7,fade:12,grain:22}},
{name:'Portra',values:{contrast:-8,saturation:-10,temperature:10,highlights:-18,shadows:12,fade:9,grain:12}},
{name:'Noir',values:{saturation:-100,contrast:24,highlights:-10,shadows:-8,grain:18}},
{name:'Cinema',values:{contrast:20,saturation:-18,temperature:-8,highlights:-24,shadows:-12,fade:5}},
{name:'Afterglow',values:{exposure:8,contrast:-12,temperature:18,saturation:12,fade:16,grain:8}},
{name:'Slate',values:{contrast:16,saturation:-28,temperature:-16,highlights:-16,shadows:8,vignette:18}},
{name:'Flashback',values:{exposure:10,contrast:8,temperature:12,highlights:-8,fade:7,grain:28}}
]
const sliderDefs:{key:keyof A;label:string;min:number;max:number}[]=[
{key:'exposure',label:'Exposure',min:-100,max:100},{key:'contrast',label:'Contrast',min:-100,max:100},
{key:'highlights',label:'Highlights',min:-100,max:100},{key:'shadows',label:'Shadows',min:-100,max:100},
{key:'temperature',label:'Temperature',min:-100,max:100},{key:'saturation',label:'Saturation',min:-100,max:100},
{key:'fade',label:'Fade',min:0,max:100},{key:'grain',label:'Grain',min:0,max:100},{key:'vignette',label:'Vignette',min:0,max:100}
]
export default function App(){
 const [image,setImage]=useState<string|null>(null),[fileName,setFileName]=useState('Untitled image')
 const [adjust,setAdjust]=useState<A>(initial),[activePreset,setActivePreset]=useState('Original')
 const [activeTool,setActiveTool]=useState('Adjust'),[tab,setTab]=useState('Basic'),[before,setBefore]=useState(false)
 const [zoom,setZoom]=useState(100),[rotation,setRotation]=useState(0),[history,setHistory]=useState<A[]>([]),[future,setFuture]=useState<A[]>([])
 const [mobilePanel,setMobilePanel]=useState(false),[notice,setNotice]=useState('')
 const fileRef=useRef<HTMLInputElement>(null)
 const filter=useMemo(()=> 'brightness('+(100+(before?0:adjust.exposure)*.55)+'%) contrast('+(100+(before?0:adjust.contrast)*.65)+'%) saturate('+(100+(before?0:adjust.saturation))+'%) sepia('+(before?0:Math.max(0,adjust.temperature)*.18)+'%)',[adjust,before])
 const chooseImage=(file?:File)=>{if(!file||!file.type.startsWith('image/'))return;const url=URL.createObjectURL(file);setImage(old=>{if(old)URL.revokeObjectURL(old);return url});setFileName(file.name.replace(/\.[^.]+$/,''));setAdjust(initial);setActivePreset('Original');setHistory([]);setFuture([]);setRotation(0)}
 useEffect(()=>()=>{if(image)URL.revokeObjectURL(image)},[image])
 const update=(key:keyof A,value:number)=>{setHistory(h=>[...h.slice(-29),adjust]);setFuture([]);setAdjust(a=>({...a,[key]:value}));setActivePreset('Custom')}
 const applyPreset=(p:P)=>{setHistory(h=>[...h.slice(-29),adjust]);setFuture([]);setAdjust({...initial,...p.values});setActivePreset(p.name)}
 const undo=()=>{if(!history.length)return;setFuture(f=>[adjust,...f]);setAdjust(history[history.length-1]);setHistory(h=>h.slice(0,-1));setActivePreset('Custom')}
 const redo=()=>{if(!future.length)return;setHistory(h=>[...h,adjust]);setAdjust(future[0]);setFuture(f=>f.slice(1));setActivePreset('Custom')}
 const reset=()=>{setHistory(h=>[...h,adjust]);setAdjust(initial);setActivePreset('Original')}
 const exportImage=async()=>{if(!image)return;const img=new Image();img.src=image;await new Promise<void>(resolve=>{img.onload=()=>resolve()});const c=document.createElement('canvas'),ctx=c.getContext('2d');if(!ctx)return;c.width=img.naturalWidth;c.height=img.naturalHeight;ctx.filter='brightness('+(100+adjust.exposure*.55)+'%) contrast('+(100+adjust.contrast*.65)+'%) saturate('+Math.max(0,100+adjust.saturation)+'%) sepia('+Math.max(0,adjust.temperature)*.18+')';ctx.drawImage(img,0,0);ctx.filter='none';if(adjust.grain>0){const w=Math.min(c.width,1200),h=Math.round(w*c.height/c.width),n=document.createElement('canvas');n.width=w;n.height=h;const nc=n.getContext('2d');if(nc){const d=nc.createImageData(w,h);for(let i=0;i<d.data.length;i+=4){const v=Math.random()*255;d.data[i]=v;d.data[i+1]=v;d.data[i+2]=v;d.data[i+3]=Math.round(adjust.grain*.42)}nc.putImageData(d,0,0);ctx.globalCompositeOperation='soft-light';ctx.drawImage(n,0,0,c.width,c.height);ctx.globalCompositeOperation='source-over'}}if(adjust.vignette>0){const g=ctx.createRadialGradient(c.width/2,c.height/2,c.width*.15,c.width/2,c.height/2,c.width*.72);g.addColorStop(0,'transparent');g.addColorStop(1,'rgba(0,0,0,'+(adjust.vignette/130)+')');ctx.fillStyle=g;ctx.fillRect(0,0,c.width,c.height)}const a=document.createElement('a');a.download=fileName+'-grey.jpg';a.href=c.toDataURL('image/jpeg',.94);a.click();setNotice('Your edited image is ready');window.setTimeout(()=>setNotice(''),2800)}
 const install=()=>{setNotice('Open your browser menu and choose “Add to Home screen” to install GREY.');window.setTimeout(()=>setNotice(''),4500)}
 const tools=[{name:'Adjust',icon:SlidersHorizontal},{name:'Crop',icon:Crop},{name:'Looks',icon:Sparkles},{name:'Layers',icon:Layers}]
 const visibleSliders=tab==='Basic'?[...sliderDefs.slice(0,4),sliderDefs[4],sliderDefs[5]]:tab==='Effects'?sliderDefs.slice(6):[sliderDefs[5],sliderDefs[4]]
 return <div className="app-shell">
 <header className="topbar"><a className="brand" href="#"><span className="brand-mark">G</span><span>GREY<small>PHOTO STUDIO</small></span></a><div className="project-name"><span className="live-dot"/>{fileName}<ChevronDown size={13}/></div><div className="top-actions"><button className="icon-button" title="Undo" onClick={undo} disabled={!history.length}><Undo2 size={17}/></button><button className="icon-button" title="Redo" onClick={redo} disabled={!future.length}><Redo2 size={17}/></button><span className="top-divider"/><button className="quiet-button install-button" onClick={install}>Install app</button><button className="export-button" onClick={exportImage} disabled={!image}><ArrowDownToLine size={15}/> Export</button></div></header>
 <main className="workspace">
 <aside className="tool-rail"><div className="rail-label">WORKSPACE</div>{tools.map(t=><button key={t.name} className={activeTool===t.name?'rail-tool selected':'rail-tool'} onClick={()=>{setActiveTool(t.name);setMobilePanel(true);if(t.name==='Looks')setTab('Color')}}><t.icon size={18}/><span>{t.name}</span></button>)}<div className="rail-bottom"><button className="rail-tool" onClick={install}><CircleHelp size={18}/><span>Help</span></button></div></aside>
 <section className="canvas-area"><div className="canvas-toolbar"><div className="canvas-breadcrumb"><span>CANVAS</span><span className="breadcrumb-sep">/</span><strong>{image?'EDITING':'EMPTY PROJECT'}</strong></div><div className="canvas-tools"><button className="mini-tool" onMouseDown={()=>setBefore(true)} onMouseUp={()=>setBefore(false)} onMouseLeave={()=>setBefore(false)} onTouchStart={()=>setBefore(true)} onTouchEnd={()=>setBefore(false)} disabled={!image}><Eye size={15}/><span>Hold to compare</span></button><span className="mini-divider"/><button className="mini-tool" onClick={()=>setZoom(z=>Math.max(30,z-10))}><Minus size={14}/></button><span className="zoom-value">{zoom}%</span><button className="mini-tool" onClick={()=>setZoom(z=>Math.min(200,z+10))}>+</button><button className="mini-tool" onClick={()=>setZoom(100)} title="Fit view"><Maximize2 size={14}/></button></div></div>
 <div className="canvas-stage" onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault();chooseImage(e.dataTransfer.files[0])}}>
 {image?<div className="image-frame" style={{transform:'scale('+(zoom/100)+') rotate('+rotation+'deg)'}}><img src={image} alt="Photo being edited" style={{filter:filter}} draggable={false}/>{!before&&adjust.vignette>0&&<div className="vignette-overlay" style={{opacity:adjust.vignette/125}}/>}{!before&&adjust.grain>0&&<div className="grain-overlay" style={{opacity:adjust.grain/230}}/>}</div>:<div className="empty-state"><div className="empty-art"><div className="art-sun"/><div className="art-hill hill-one"/><div className="art-hill hill-two"/></div><span className="eyebrow">YOUR CREATIVE SPACE</span><h1>Make something<br/><em>worth looking at.</em></h1><p>Bring a photograph into the studio.<br/>The rest is yours to shape.</p><button className="open-button" onClick={()=>fileRef.current?.click()}><ImagePlus size={17}/> Open an image</button><span className="file-hint">JPG, PNG, WEBP · Stored on your device</span></div>}
 </div>
 <div className="filmstrip"><div className="filmstrip-heading"><span>YOUR LOOKS</span><span className="look-count">08 PRESETS</span></div><div className="preset-list">{presets.map((p,i)=><button key={p.name} className={activePreset===p.name?'preset active':'preset'} onClick={()=>applyPreset(p)} disabled={!image}><span className={'preset-thumb preset-'+i}>{image&&<img src={image} alt="" style={{filter:'saturate('+(i===3?0:100-i*8)+'%) sepia('+(i===1?.25:i===5?.35:0)+') contrast('+(i===4?1.3:1)+')'}}/>}</span><span className="preset-name">{p.name}</span></button>)}</div></div>
 </section>
 <aside className={mobilePanel?'inspector mobile-open':'inspector'}><div className="inspector-head"><div><span className="eyebrow">DEVELOP</span><h2>Adjustments</h2></div><button className="close-panel" onClick={()=>setMobilePanel(false)}><X size={18}/></button><button className="reset-button" onClick={reset} disabled={!image}><RotateCcw size={13}/> Reset</button></div>
 <div className="inspector-tabs"><button className={tab==='Basic'?'tab active':'tab'} onClick={()=>setTab('Basic')}>Basic</button><button className={tab==='Color'?'tab active':'tab'} onClick={()=>setTab('Color')}>Color</button><button className={tab==='Effects'?'tab active':'tab'} onClick={()=>setTab('Effects')}>Effects</button></div>
 {!image?<div className="inspector-empty"><Focus size={24}/><p>Your controls will appear here.</p><span>Open an image to begin editing.</span></div>:<div className="adjustment-scroll">
 <div className="control-section"><div className="section-title">{tab==='Basic'?<Sun size={15}/>:tab==='Color'?<Aperture size={15}/>:<WandSparkles size={15}/>} {tab==='Basic'?'LIGHT & TONE':tab==='Color'?'COLOUR MIX':'FILM FINISH'}<span>01</span></div>{tab==='Color'&&<p className="panel-note">Shape the overall colour character of your image.</p>}{visibleSliders.map(s=><Slider key={s.key} item={s} value={adjust[s.key]} onChange={v=>update(s.key,v)}/>)}</div>
 <div className="layer-card"><div className="layer-card-title"><Layers size={14}/> LAYERS <button onClick={()=>setActiveTool('Layers')}><MoreHorizontal size={16}/></button></div><div className="layer-row"><div className="layer-preview"><FileImage size={15}/></div><div><strong>{fileName}</strong><small>Original image</small></div><Eye size={14} className="layer-eye"/></div><div className="layer-row"><div className="layer-preview"><Sparkles size={14}/></div><div><strong>Develop settings</strong><small>{activePreset} · Live adjustments</small></div><Eye size={14} className="layer-eye"/></div></div>
 </div>}
 <div className="inspector-footer"><span><span className="status-dot"/> ALL CHANGES LOCAL</span><span>GREY 01.0</span></div></aside>
 </main>
 <input ref={fileRef} type="file" accept="image/*" hidden onChange={e=>chooseImage(e.target.files?.[0])}/>
 <div className="mobile-bottom"><button onClick={()=>fileRef.current?.click()}><ImagePlus size={17}/> Open</button><button onClick={()=>setMobilePanel(v=>!v)}><SlidersHorizontal size={17}/> Edit</button><button onClick={exportImage} disabled={!image}><ArrowDownToLine size={17}/> Export</button></div>
 {notice&&<div className="toast"><Check size={16}/>{notice}</div>}
 <footer className="statusbar"><span><span className="status-dot"/> READY TO CREATE</span><span>MADE FOR THE MOMENT. BUILT FOR THE DETAILS.</span><span>GREY © 2026</span></footer>
 </div>
}
function Slider({item,value,onChange}:{item:{key:keyof A;label:string;min:number;max:number};value:number;onChange:(v:number)=>void}){
 const progress=((value-item.min)/(item.max-item.min))*100
 return <label className="slider-control"><span className="slider-label">{item.label}<output>{value>0?'+':''}{Math.round(value)}</output></span><input type="range" min={item.min} max={item.max} value={value} onChange={e=>onChange(Number(e.target.value))} style={{'--range-progress':progress+'%'} as React.CSSProperties}/></label>
}

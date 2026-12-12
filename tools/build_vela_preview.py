#!/usr/bin/env python3
"""Builds preview/vela/index.html: the Riverbend homepage in the Vela Osteria
(osteria v2) design. Styles are pulled straight from tools/build_demo.py so the
preview always matches the Vela Osteria sample. Edit tools/vela_preview_body.html
for content, then run: python3 tools/build_vela_preview.py"""
import pathlib, re

ROOT = pathlib.Path(__file__).resolve().parent.parent
demo = (ROOT / 'tools/build_demo.py').read_text()

def between(a, b):
    i = demo.index(a); j = demo.index(b, i)
    return demo[i:j]

o2 = between('/* ===== OSTERIA v2', '/* ===== CLOUD')
intro = between('/* Intro: real plated', '@media (max-width:860px){.os-links')

PAL=[('#FBF5EC','#FFFFFF'),('#21140E','#0B1220'),('#2B1A12','#0F172A'),('#8A5536','#1D4ED8'),('#6E5A4B','#475569'),
 ('#D9C9B3','#E2E8F0'),('#E7DAC8','#E2E8F0'),('#BFAE98','#CBD5E1'),('#BFAE97','#CBD5E1'),('#CDBBA3','#CBD5E1'),('#F0D9B5','#BFDBFE'),
 ('#E3D3BD','#CBD5E1'),('#B59E82','#94A3B8'),('#8F7A63','#64748B'),('#EFE4D4','#F1F5F9'),('#0E0907','#070B14'),
 ('rgba(20,11,7','rgba(8,13,24'),('rgba(14,9,7','rgba(8,13,24'),('rgba(40,20,10','rgba(8,13,24'),('rgba(251,245,236','rgba(255,255,255'),('rgba(43,26,18','rgba(15,23,42'),
 ('filter:sepia(.3) saturate(.75) contrast(.95)','filter:none'),('#E9D6B8','#CBD5E1'),('sepia(.12)','sepia(0)')]
def recolor(x):
    for a,c in PAL: x=x.replace(a,c).replace(a.lower(),c)
    return x

CSS = o2 + intro + r"""
:root{--font-b:'Manrope',system-ui,sans-serif}
.o2-hnav i{font-family:'Lora',Georgia,serif!important;font-size:1.3rem!important;font-weight:500}
.o2-panel-h i{font-family:'Manrope',sans-serif!important;font-size:.72rem!important;font-weight:700;letter-spacing:.22em;text-transform:uppercase;color:var(--mut)!important;margin-bottom:8px}
.o2-panel-h h3{color:var(--ink)!important}
.o2-it-top b em{font-family:'Manrope',sans-serif!important;font-size:.62rem!important;font-weight:800;letter-spacing:.16em;text-transform:uppercase;background:#1D4ED8;color:#fff!important;padding:4px 8px;border-radius:2px;vertical-align:3px}
.o2-revs blockquote{font-style:normal!important;font-size:1.08rem!important;color:var(--mut)!important}
.o2-revs figcaption{margin:0 0 12px!important;font-size:.8rem!important;color:var(--ink)!important}
.vp-lbl{color:#BFDBFE!important;padding-top:0}
.vp-orb-sec{background:#0B1220;color:#fff;padding-bottom:70px!important;overflow:hidden;overflow:clip}
.vp-orb-sec .o2-big{color:#fff}.vp-orb-sec .o2-label{color:#94A3B8}
.vp-orb{position:relative;height:520px;max-width:1440px;margin:0 auto;touch-action:pan-y;user-select:none;-webkit-user-select:none;cursor:grab}
.vp-orb:active{cursor:grabbing}
.vp-orb{perspective:1500px;perspective-origin:50% 50%}
.vp-cf{position:absolute;left:50%;top:50%;display:block;border-radius:4px;overflow:hidden;background:#0F172A;will-change:transform;backface-visibility:hidden;-webkit-backface-visibility:hidden;transform:translateZ(0);box-shadow:0 0 0 1px rgba(148,163,184,.22)}
.vp-orb::after{content:"";position:absolute;left:8%;right:8%;bottom:8%;height:90px;background:radial-gradient(ellipse at center,rgba(59,130,246,.18),rgba(59,130,246,0) 70%);pointer-events:none}
.vp-cf-img{position:absolute;inset:0;background-size:100% 100%;background-repeat:no-repeat}
.vp-cf.on{box-shadow:0 0 0 2px #3B82F6}
.vp-orb-ctl{display:flex;align-items:center;justify-content:center;gap:24px;margin-top:6px}
.vp-arrow{width:46px;height:46px;border-radius:3px;border:1px solid rgba(148,163,184,.4);background:transparent;color:#fff;display:grid;place-items:center;cursor:pointer}
.vp-arrow:hover{border-color:#3B82F6;background:rgba(59,130,246,.12)}
.vp-now{min-width:280px;text-align:center;color:#fff;text-decoration:none}
.vp-now small{display:block;font-size:.66rem;font-weight:700;letter-spacing:.18em;text-transform:uppercase;color:#94A3B8}
.vp-now b{display:block;font-family:'Lora',Georgia,serif;font-weight:500;font-size:1.4rem;margin:4px 0}
.vp-now span{font-size:.82rem;font-weight:700;color:#93C5FD;border-bottom:1px solid currentColor}
@media (max-width:700px){.vp-orb{height:300px}.vp-now{min-width:0;flex:1}.vp-now b{font-size:1.15rem}}
.vp-steps{background:#fff;border-top:1px solid #E2E8F0;border-bottom:1px solid #E2E8F0;padding:80px 0!important}
.o2-tab{font-family:'Manrope',sans-serif!important;font-size:1rem!important;font-weight:600}
*{box-sizing:border-box;margin:0;padding:0}
html{scroll-behavior:smooth;overflow-x:clip}
body{overflow-x:clip}
body{font-family:'Manrope',system-ui,sans-serif;-webkit-font-smoothing:antialiased}
html.os-lock,html.os-lock body{overflow:hidden}
.os-eyebrow{display:block;font-size:.74rem;font-weight:600;letter-spacing:.32em;text-transform:uppercase}
.os-intro-txt b{font-family:'Allura',cursive;font-weight:400;font-size:clamp(4rem,12vw,8rem)}
.rv{opacity:0;transform:translateY(26px);transition:opacity .8s ease,transform .8s cubic-bezier(.2,.7,.2,1)}
.rv.in{opacity:1;transform:none}
/* Riverbend: square corners everywhere (2 to 4px max) */
.o2-pill,.o2-card,.o2-form button,.o2-ph,.o2-map{border-radius:3px}
.o2-hero-bg{background-position:center 60%}
.o2-hnav i{font-size:1.85rem}
.o2-it-top b em{font-style:normal;font-family:var(--script);font-size:1.35rem;color:var(--rust);margin-left:8px}
.o2-it.np .o2-it-top b{font-size:1.06rem}
.vp-note{text-align:center;color:var(--mut);font-size:.95rem;margin-top:34px;font-style:italic}
.vp-cta{display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:14px 22px;margin-top:40px;padding-top:34px;border-top:1px solid var(--line)}
.vp-cta .o2-pill{display:inline-block;text-decoration:none;padding:14px 26px}
.vp-cta span{color:var(--mut);font-size:.9rem}
.o2-grid a{position:relative;display:block;overflow:hidden;border-radius:3px;background:#21140E;color:#FBF5EC;text-decoration:none}
.o2-grid a .o2-ph{position:absolute;inset:0;border-radius:0;transition:transform .8s cubic-bezier(.2,.7,.2,1);background-position:top center}
.o2-grid a:hover .o2-ph{transform:scale(1.04)}
.o2-grid a::after{content:"";position:absolute;inset:0;background:linear-gradient(0deg,rgba(20,11,7,.9) 0%,rgba(20,11,7,.55) 30%,rgba(20,11,7,0) 60%)}
.o2-grid figcaption{position:absolute;left:20px;right:20px;bottom:16px;z-index:1}
.o2-grid figcaption b{display:block;font-family:var(--serif);font-weight:500;font-size:1.2rem}
.o2-grid figcaption small{font-size:.66rem;font-weight:700;letter-spacing:.2em;text-transform:uppercase;color:#E9D6B8}
.o2-trio{padding-top:90px}
.vp-steps{padding-top:30px}
.vp-steps figcaption{color:var(--rust)}
.o2-form select{width:100%;background:transparent;border:0;border-bottom:1px solid #CDBBA3;color:var(--ink);padding:9px 2px;outline:none;font-family:var(--serif);font-size:1rem;-webkit-appearance:none;appearance:none;border-radius:0}
.o2-form input.err{border-bottom-color:#B3261E}
.vp-err{color:#B3261E;font-size:.88rem}
.o2-info .o2-ul{justify-self:start}
.vp-mail{font-size:1.25rem;word-break:break-all}
.vp-flag{position:fixed;left:0;right:0;bottom:0;z-index:60;background:#0B1220;color:#CBD5E1;font-size:.8rem;text-align:center;padding:8px 14px}
.vp-flag a{color:#BFDBFE}
.o2-foot{padding-bottom:70px}
.vp-price{background:#fff}
.vp-price{padding:90px 0!important}
.vp-ph{text-align:center;max-width:760px}
.vp-ph .o2-label{padding-top:0}
.vp-ph h2{font-family:'Lora',Georgia,serif;font-weight:600;font-size:clamp(2rem,3.6vw,3rem);letter-spacing:-.01em;color:#0B1220;margin:8px 0 10px;line-height:1.1}
.vp-ph p{color:#334155;font-size:1rem;line-height:1.6;max-width:540px;margin:0 auto}
.vp-tog{display:inline-flex;margin-top:24px;border:1.5px solid #0B1220}
.vp-tog button{border:0;background:#fff;color:#0B1220;font:600 .9rem 'Manrope',sans-serif;padding:11px 22px;cursor:pointer}
.vp-tog button.on{background:#0B1220;color:#fff}
.vp-pcs{display:grid;grid-template-columns:repeat(2,1fr);gap:24px;margin-top:40px;max-width:880px}
.pc{position:relative;display:flex;flex-direction:column;padding:22px 20px 22px;background:#fff;border:1.5px solid #0B1220;box-shadow:6px 6px 0 #E2E8F0}
.pc.pc-hi{box-shadow:6px 6px 0 #1D4ED8}
.pc-l{display:flex;flex-direction:column}
.pc h3{display:flex;flex-wrap:wrap;align-items:center;gap:8px;font-family:'Lora',Georgia,serif;font-weight:500;font-size:1.35rem;color:#0B1220;margin:0;line-height:1.2}
.pc-badge{font:800 .6rem 'Manrope',sans-serif;letter-spacing:.06em;text-transform:uppercase;font-style:normal;background:#1D4ED8;color:#fff;padding:4px 7px}
.pc-d{color:#475569;font-size:.82rem;line-height:1.5;margin:6px 0 14px;min-height:2.5em}
.vp-pcs .pc-d{min-height:3.1em}
.pc-price{display:flex;align-items:center;gap:8px}
.pc-price b{font-family:'Lora',Georgia,serif;font-weight:700;font-size:2.1rem;line-height:1;color:#0B1220;letter-spacing:-.02em}
.pc-price span{font-size:.7rem;font-weight:600;color:#334155;line-height:1.3}
.pc-fine{font-size:.72rem;color:#64748B;line-height:1.4;margin:8px 0 14px;min-height:3em}
.vp-pcs .m{display:none}.vp-pcs.mkt .m{display:flex}.vp-pcs.mkt .z,.vp-pcs.mkt .u,.vp-pcs.mkt .pc-talk{display:none}.vp-pcs.mkt{grid-template-columns:minmax(0,440px);justify-content:center}.vp-pcs .pc-q.u{display:none}.vp-pcs.once .pc-q.u{display:flex}.vp-pcs .u{display:none}.vp-pcs.once .u{display:flex}.vp-pcs.once p.u{display:block}.vp-pcs.once .z{display:none}
.pc-big{font-family:'Lora',Georgia,serif;font-weight:700;font-size:2.1rem;line-height:1;color:#0B1220;margin:0 0 14px;min-height:calc(4.26rem + 8px)}
.pc-btn{display:block;width:100%;background:#0B1220;color:#fff;border:1.5px solid #0B1220;font:700 .85rem 'Manrope',sans-serif;padding:11px 14px;cursor:pointer;transition:background .2s}
.pc-btn:hover{background:#1D4ED8;border-color:#1D4ED8}
.pc-btn.ghost{background:#fff;color:#0B1220}.pc-btn.ghost:hover{background:#0B1220;color:#fff;border-color:#0B1220}
.pc ul{list-style:none;margin:16px 0 0;padding:16px 0 0;border-top:1px solid #E2E8F0;display:grid;gap:8px}
.pc li{display:grid;grid-template-columns:14px 1fr;gap:8px;font-size:.8rem;line-height:1.4;color:#0F172A}
.pc li svg{width:14px;height:14px;margin-top:2px;color:#1D4ED8}
.vp-pincl{text-align:center;color:#64748B;font-size:.85rem;line-height:1.6;max-width:760px;margin:32px auto 0!important}
.vp-swipe{display:none}
.pc-then{display:block;font-size:.92rem;font-weight:800;color:#0B1220;margin-bottom:3px}
.pc-save{display:block;font-style:normal;font-weight:800;font-size:.78rem;color:#1D4ED8;letter-spacing:.02em;margin-bottom:3px}
/* Pricing + numbering, graphic pass. Display type is Bricolage Grotesque; numerals are the shared number system. Square, flat, no shadows. */
.vp-ph{max-width:980px}
.vp-ph h2{font-family:'Bricolage Grotesque','Manrope',sans-serif;font-weight:700;font-size:clamp(2.6rem,5.6vw,4.6rem);letter-spacing:-.03em;line-height:1;font-variant-ligatures:none;margin:14px 0 18px;color:#0B1220}
.vp-ph p{font-size:1.05rem;max-width:520px}
.vp-tog{display:inline-flex;margin-top:34px;border:0;border-bottom:1px solid #CBD5E1}
.vp-tog button{background:none;color:#64748B;padding:14px 26px;border:0;border-bottom:3px solid transparent;margin-bottom:-1px;font:800 .72rem 'Manrope',sans-serif;letter-spacing:.18em;text-transform:uppercase}
.vp-tog button.on{background:none;color:#0B1220;border-bottom-color:#1D4ED8}
.vp-pcs{display:grid;grid-template-columns:1fr 1fr;gap:0;max-width:1040px;margin-top:56px;align-items:stretch}
.vp-pcs.mkt{grid-template-columns:minmax(0,560px);justify-content:center}
.pc{position:relative;display:flex;flex-direction:column;padding:44px 44px 40px;background:#fff;border:1px solid #0B1220;box-shadow:none}
.pc+.pc{border-left:0}
.pc-q{background:#0B1220;color:#fff}
.pc h3{font-family:'Manrope',sans-serif;font-weight:800;font-size:.72rem;letter-spacing:.22em;text-transform:uppercase;color:#1D4ED8;margin:0;padding-bottom:18px;border-bottom:1px solid currentColor}
.pc-q h3{color:#93B4FF}
.pc-d{font-size:.98rem;line-height:1.65;color:#475569;margin:22px 0 24px;min-height:5em}
.pc-q .pc-d{color:#CBD5E1}
.vp-pcs .pc-d{min-height:5em}
.pc-big{font-family:'Bricolage Grotesque','Manrope',sans-serif;font-weight:700;font-size:clamp(2.1rem,3.4vw,3rem);line-height:1;letter-spacing:-.025em;font-variant-ligatures:none;color:#0B1220;margin:0 0 30px;min-height:0}
.pc-q .pc-big{color:#fff}
.pc-btn{display:inline-block;width:auto;align-self:flex-start;background:#1D4ED8;color:#fff;border:1px solid #1D4ED8;padding:16px 34px;font:800 .72rem 'Manrope',sans-serif;letter-spacing:.2em;text-transform:uppercase;border-radius:0}
.pc-btn:hover{background:#fff;color:#0B1220;border-color:#fff}
.pc-btn.ghost{background:transparent;color:#0B1220;border-color:#0B1220}.pc-btn.ghost:hover{background:#0B1220;color:#fff;border-color:#0B1220}
.pc ul{list-style:none;counter-reset:f;margin:40px 0 0;padding:0;border-top:1px solid #CBD5E1;display:block}
.pc-q ul{border-top-color:rgba(255,255,255,.22)}
.pc li{counter-increment:f;display:grid;grid-template-columns:44px 1fr;align-items:baseline;padding:14px 0;border-bottom:1px solid #E2E8F0;font-size:.95rem;line-height:1.45;color:#0F172A}
.pc-q li{border-bottom-color:rgba(255,255,255,.14);color:#E2E8F0}
.pc li::before{content:counter(f,decimal-leading-zero);font:800 .72rem 'Bricolage Grotesque','Manrope',sans-serif;letter-spacing:.08em;color:#1D4ED8}
.pc-q li::before{color:#93B4FF}
.pc li svg{display:none}
.vp-pincl{margin-top:40px!important}
@media (max-width:1060px){.vp-pcs{grid-template-columns:1fr 1fr;max-width:820px}.pc{padding:34px 30px}}
/* What we do: numerals as graphic marks */
.vp-ab-l .vp-svcs{border-top:2px solid #0B1220;column-gap:40px}
.vp-ab-l .vp-svcs li{display:grid;grid-template-columns:58px 1fr;align-items:center;gap:0;padding:16px 0;border-bottom:1px solid #CBD5E1;font-family:'Manrope',sans-serif;font-weight:700;font-size:.98rem;line-height:1.3;color:#0B1220}
.vp-ab-l .vp-svcs li span{font-family:'Bricolage Grotesque','Manrope',sans-serif;font-weight:700;font-size:1.9rem;line-height:1;letter-spacing:-.03em;color:#1D4ED8}
.vp-ag{position:fixed;inset:0;z-index:300;background:rgba(2,6,23,.78);backdrop-filter:blur(3px)}
.vp-ag iframe{position:absolute;inset:0;width:100%;height:100%;border:0;background:transparent;opacity:0;transition:opacity .25s}
.vp-ag.ready iframe{opacity:1}
.vp-ag-load{position:absolute;left:0;right:0;top:45%;text-align:center;color:#CBD5E1;font-weight:600}
.vp-ag.ready .vp-ag-load{display:none}
@media (max-width:1060px){.vp-pcs{grid-template-columns:repeat(2,1fr);max-width:720px;margin-left:auto;margin-right:auto}}
@media (max-width:600px){.vp-price{padding:60px 0!important}.vp-tog{display:flex}.vp-tog button{flex:1;padding:11px 8px;font-size:.85rem}.vp-pcs{display:flex;gap:14px;overflow-x:auto;scroll-snap-type:x mandatory;margin:28px 0 0;padding:0 20px 14px;max-width:none;scrollbar-width:none;-webkit-overflow-scrolling:touch}.vp-pcs::-webkit-scrollbar{display:none}.pc{flex:0 0 78%;scroll-snap-align:center}.vp-swipe{display:block;margin-top:6px!important;font-size:.78rem;font-weight:700;letter-spacing:.14em;text-transform:uppercase;color:#94A3B8}.vp-pincl{margin-top:10px!important;font-size:.8rem}}
@media (max-width:600px){.vp-tog button{font-size:.62rem;letter-spacing:.05em;padding:12px 2px}}
.vp-about{border-bottom:1px solid #E2E8F0;padding:80px 0!important}
.vp-ab{display:grid;grid-template-columns:1fr 1fr;gap:60px;align-items:center}
.vp-ab-l .o2-label{padding-top:0;margin-bottom:12px}
.vp-ab-l h2{font-family:'Bricolage Grotesque','Manrope',sans-serif!important;font-weight:700!important;letter-spacing:-.03em!important;line-height:1.05!important;font-size:clamp(2rem,3.6vw,3rem)!important;margin:0 0 18px!important}
/* Pricing panels: compact pass */
.vp-pcs{max-width:880px!important;margin-top:36px!important}
.pc{padding:28px 30px 26px!important}
.pc h3{padding-bottom:12px;font-size:.68rem}
.pc-d{font-size:.9rem!important;margin:16px 0 18px!important;min-height:0!important}
.vp-pcs .pc-d{min-height:0!important}
.pc-big{font-size:clamp(1.7rem,2.6vw,2.3rem)!important;margin:0 0 20px!important}
.pc-btn{padding:13px 26px!important}
.pc ul{margin:24px 0 0!important}
.pc li{padding:10px 0!important;font-size:.88rem!important;grid-template-columns:34px 1fr!important}
.vp-pincl{margin-top:28px!important}
/* Contact: one type system. Display face for the values, Manrope for fields (no serif). */
.vp-drow b,.vp-drow strong{font-family:'Bricolage Grotesque','Manrope',sans-serif!important;font-weight:700!important;letter-spacing:-.02em}
.o2-form input,.o2-form select,.o2-form textarea{font-family:'Manrope',sans-serif!important;font-weight:500;font-size:.98rem!important}
.o2-form input::placeholder{font-family:'Manrope',sans-serif;color:#94A3B8}
.o2-res .o2-label{display:block;margin-bottom:18px}.o2-res h2{margin-bottom:18px!important}
/* Get started steps: icon tile + large numeral */
.vp-steps figure{border-top:0;padding-top:0}
.vp-sh{display:flex;align-items:center;gap:18px;margin-bottom:18px}
.vp-num{display:block;width:120px;height:76px;flex:none}
.vp-sh i{flex:1;height:1px;background:#CBD5E1}
.vp-steps figcaption{font:800 .78rem 'Manrope',sans-serif!important;letter-spacing:.2em;text-transform:uppercase;color:#0B1220!important;margin-bottom:10px}
.vp-steps blockquote{font-family:'Manrope',sans-serif!important;font-size:1rem!important;line-height:1.65!important;color:#475569!important;font-style:normal}
/* Contact background: photo of code on a laptop screen (Pexels 546819, free license). Darkened with a navy fade so the text and form read clearly. */
.o2-res-bg{opacity:1!important;background-position:center!important}
.o2-res::before{content:"";position:absolute;inset:0;z-index:1;background:linear-gradient(90deg,rgba(7,12,26,.92) 0%,rgba(7,12,26,.8) 50%,rgba(7,12,26,.5) 100%);pointer-events:none}
.o2-res h2,.o2-res p,.o2-res small,.o2-res a,.o2-res b,.o2-res span{text-shadow:0 1px 14px rgba(5,8,18,.9),0 0 2px rgba(5,8,18,.6)}
.o2-res form *,.o2-res .vp-soc a,.o2-res button{text-shadow:none}
@media (max-width:860px){.o2-res::before{background:rgba(7,12,26,.86)}}
.o2-res>*:not(.o2-res-bg){position:relative;z-index:2}
/* Portfolio carousel: pull the cards up under the heading and drop the dead space above and below them. */
.vp-orb{height:410px!important;margin-top:-34px!important}
.vp-orb-ctl{margin-top:0!important}
@media (max-width:700px){.vp-orb{height:290px!important;margin-top:-6px!important}}
/* Portfolio heading: stacked and centered over the carousel. */
.vp-orb-sec .o2-two{display:block!important;text-align:center}
.vp-orb-sec .o2-two .o2-label{display:block;margin-bottom:14px}
.vp-orb-sec .o2-two .o2-big{max-width:820px;margin:0 auto!important}
/* Owner profiles: light framed card, photo inset near-square anchored to the top so heads are never cut. Square, flat. */
.vp-ab-r{grid-template-columns:1fr 1fr;gap:16px;align-self:center}
.vp-ab-r .vp-pc{display:flex;flex-direction:column;grid-template-columns:none;background:#fff;color:#0B1220;border:1px solid #D5DCE6;border-radius:0;box-shadow:0 14px 34px rgba(15,23,42,.08);min-height:0;overflow:hidden;padding:10px}
.vp-ab-r .vp-pc img{width:100%;height:auto;aspect-ratio:1/1.08;min-height:0;object-fit:cover;object-position:center top;background:#E2E8F0;display:block}
.vp-ab-r .vp-pc-t{padding:18px 8px 8px;display:flex;flex-direction:column;justify-content:flex-start;flex:1}
.vp-ab-r .vp-pc-t small{color:#1D4ED8;font-size:.6rem;letter-spacing:.22em}
.vp-ab-r .vp-pc-t b{font-size:1.2rem;line-height:1.1;margin:6px 0 8px;color:#0B1220}
.vp-ab-r .vp-pc-t p{font-size:.78rem;line-height:1.5;color:#64748B;margin:0;flex:1}
.vp-ab-r .vp-pc-ph{display:block;margin-top:16px;padding-top:14px;border-top:1px solid #E2E8F0;font:800 .78rem 'Manrope',sans-serif;letter-spacing:.04em;color:#0B1220}
.vp-ab-r .vp-pc-act{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:10px}
.vp-ab-r .vp-pc-act.one{grid-template-columns:1fr}
.vp-ab-r .vp-pc-act a{margin:0;align-self:stretch;text-align:center;border:1px solid #0B1220;padding:11px 6px;font-size:.68rem;font-weight:800;letter-spacing:.14em;text-transform:uppercase;color:#0B1220;text-decoration:none;background:#fff}
.vp-ab-r .vp-pc-act a:first-child{background:#1D4ED8;border-color:#1D4ED8;color:#fff}
.vp-ab-r .vp-pc-act a:hover{background:#0B1220;color:#fff;border-color:#0B1220}
@media (max-width:900px){.vp-ab-r{grid-template-columns:1fr 1fr;align-self:auto}.vp-ab-r .vp-pc{grid-template-columns:none}.vp-ab-r .vp-pc img{width:100%;min-height:0}.vp-ab-r .vp-pc-t{padding:12px 4px 4px}.vp-ab-r .vp-pc-t p{display:none}}
@media (max-width:420px){.vp-ab-r{gap:10px}.vp-ab-r .vp-pc-t b{font-size:1rem}.vp-ab-r .vp-pc-act a{padding:10px 2px;letter-spacing:.08em}}
.vp-pc-t b{font-family:'Bricolage Grotesque','Manrope',sans-serif!important;font-weight:700;letter-spacing:-.02em;font-size:1.35rem}
.vp-orb-sec .o2-big,.vp-faq .o2-big,.o2-res h2{font-family:'Bricolage Grotesque','Manrope',sans-serif!important;font-weight:700!important;letter-spacing:-.03em!important;line-height:1.08!important;font-size:clamp(1.7rem,3vw,2.5rem)!important}
.vp-ab-l p{color:#475569;line-height:1.75;font-size:1rem;max-width:560px}
.vp-wwd{margin-top:28px!important}
.vp-svcs{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:1fr 1fr;column-gap:24px;border-top:1px solid #E2E8F0}
.vp-svcs li{display:flex;align-items:baseline;gap:12px;padding:12px 0;border-bottom:1px solid #E2E8F0;font-family:'Lora',Georgia,serif;font-size:1rem;color:#0F172A}
.vp-svcs li span{font-family:'Manrope',sans-serif;font-size:.68rem;font-weight:800;letter-spacing:.16em;color:#1D4ED8}
.vp-ab-r{display:grid;gap:18px}
.vp-pc{display:grid;grid-template-columns:150px 1fr;background:#0B1220;color:#fff;border-radius:3px;overflow:hidden;box-shadow:0 18px 40px rgba(15,23,42,.12)}
.vp-pc img{width:150px;height:100%;min-height:188px;object-fit:cover;object-position:center top;display:block}
.vp-pc-t{padding:22px 24px;display:flex;flex-direction:column;justify-content:center}
.vp-pc-t small{font-size:.66rem;font-weight:800;letter-spacing:.22em;text-transform:uppercase;color:#93C5FD}
.vp-pc-t b{font-family:'Lora',Georgia,serif;font-weight:500;font-size:1.45rem;margin:4px 0 8px}
.vp-pc-t p{color:#CBD5E1;font-size:.9rem;line-height:1.6}
.vp-pc-t a{margin-top:12px;align-self:flex-start;color:#fff;font-weight:700;font-size:.85rem;text-decoration:none;border-bottom:1px solid #3B82F6;padding-bottom:2px}
.vp-pc-t a:hover{color:#BFDBFE}
@media (max-width:900px){.vp-about{padding:60px 0!important}.vp-ab{grid-template-columns:1fr;gap:34px}.vp-ab-r{order:2}.vp-ab-l{order:1}.vp-pc{grid-template-columns:118px 1fr}.vp-pc img{width:118px;min-height:160px}.vp-pc-t{padding:16px 18px}.vp-pc-t b{font-size:1.2rem;margin:2px 0 6px}.vp-pc-t p{font-size:.84rem}.vp-svcs li{font-size:.92rem;gap:9px}}
.o2-res{padding:110px 0!important}
.o2-res-in{align-items:start!important}
.vp-dl{margin-top:30px;border-top:1px solid rgba(255,255,255,.18)}
.vp-drow{display:grid;grid-template-columns:120px 1fr auto;align-items:center;gap:4px 18px;padding:18px 0;border-bottom:1px solid rgba(255,255,255,.18);color:#fff;text-decoration:none}
.vp-drow small{font-size:.66rem;font-weight:800;letter-spacing:.2em;text-transform:uppercase;color:#BFDBFE}
.vp-drow b{font-family:'Lora',Georgia,serif;font-weight:500;font-size:1.2rem;overflow-wrap:anywhere}
.vp-drow span{grid-column:2;color:#CBD5E1;font-size:.88rem;margin-top:-2px}
.vp-drow .vp-cr-go{width:18px;height:18px;color:#93C5FD;transition:transform .2s}
a.vp-drow:hover b{color:#BFDBFE}
a.vp-drow:hover .vp-cr-go{transform:translate(2px,-2px)}
.vp-soc-l{justify-content:flex-start!important;margin:0!important}
.vp-soc-l .vp-s{width:38px;height:38px}
@media (max-width:860px){.o2-res{padding:80px 0!important}.vp-drow{grid-template-columns:1fr auto}.vp-drow small{grid-column:1/-1}.vp-drow span{grid-column:1}.vp-drow b{font-size:1.1rem}}
.o2-sub{color:#fff!important}
.vp-sub2{margin-top:6px!important}
.o2-hero-c .o2-sub{margin-top:14px!important}.o2-hero-c .vp-sub2{margin-top:6px!important}
.o2-hero-c .o2-open{margin-top:12px!important}
.o2-hero-c .vp-soc{margin-top:16px!important}
.vp-hname{margin-top:0!important}.vp-hlogo{margin-bottom:14px!important}
.o2-open{color:#fff!important;opacity:1!important}
@media (min-width:701px){.o2-hero{height:78vh!important;min-height:560px!important;max-height:820px}}
.vp-soc{display:flex;justify-content:center;gap:12px;margin-top:22px}
.vp-s{width:42px;height:42px;display:grid;place-items:center;border:1px solid rgba(255,255,255,.55);border-radius:3px;color:#fff;background:rgba(8,13,24,.25);transition:background .2s,border-color .2s}
a.vp-s:hover{background:#1D4ED8;border-color:#1D4ED8}
.vp-s svg{width:20px;height:20px}
@media (max-width:700px){.vp-soc{gap:10px;margin-top:18px}.vp-s{width:34px;height:34px}.vp-s svg{width:18px;height:18px}}
.vp-herobg{background-image:url('/preview/vela/img/dubuque-hero.webp');background-position:center 62%!important}
@media (max-width:700px){.vp-herobg{background-image:url('/preview/vela/img/dubuque-hero-m.webp?v=3');background-position:center 50%!important}}
.o2-hero-shade{background:linear-gradient(180deg,rgba(8,13,24,.55) 0%,rgba(8,13,24,.25) 30%,rgba(8,13,24,.35) 62%,rgba(8,13,24,.82) 100%)!important}
.vp-faq{border-top:0}
.vp-faq-list{max-width:900px;margin-left:auto;margin-right:auto}
.vp-faq .fq{border-bottom:1px solid #E2E8F0}
.vp-faq .fq:first-child{border-top:1px solid #E2E8F0}
.vp-faq summary{list-style:none;display:grid;grid-template-columns:40px 1fr 14px;align-items:center;gap:0;padding:14px 4px;cursor:pointer}
.vp-faq summary::-webkit-details-marker{display:none}
.vp-faq .fq-n{font-family:'Bricolage Grotesque','Manrope',sans-serif;font-size:1.05rem;font-weight:700;letter-spacing:-.02em;color:#1D4ED8;min-width:0}
.vp-faq .fq-q{font-family:'Manrope',sans-serif;font-weight:700;font-size:1rem;color:#0B1220;line-height:1.35;letter-spacing:-.005em}
.vp-faq .fq-ic{position:relative;width:14px;height:14px;flex:none;align-self:center}
.vp-faq .fq-ic::before,.vp-faq .fq-ic::after{content:"";position:absolute;left:0;top:6px;width:14px;height:2px;background:#0F172A;transition:transform .25s}
.vp-faq .fq-ic::after{transform:rotate(90deg)}
.vp-faq details[open] .fq-ic::after{transform:rotate(0)}
.vp-faq details[open] .fq-q{color:#1D4ED8}
.vp-faq .fq-a{padding:0 4px 26px 48px;color:#475569;line-height:1.75;font-size:1rem}
.vp-faq .fq-a p+p,.vp-faq .fq-a ul{margin-top:10px}
.vp-faq .fq-a ul{padding-left:18px}
.vp-cpanel{display:grid;grid-template-columns:1fr 1.15fr;border:1px solid #E2E8F0;border-radius:3px;overflow:hidden}
.vp-cl{background:#0B1220;color:#fff;padding:52px 48px;display:flex;flex-direction:column;justify-content:center}
.vp-cl h3{font-family:'Lora',Georgia,serif;font-weight:500;font-size:clamp(1.9rem,2.6vw,2.4rem);line-height:1.2;margin:0 0 16px}
.vp-cl p{color:#CBD5E1;line-height:1.75;max-width:440px}
.vp-cl-btns{display:flex;flex-wrap:wrap;gap:12px;margin-top:30px}
.vp-cbtn{display:inline-flex;align-items:center;justify-content:center;background:#1D4ED8;color:#fff;border:1px solid #1D4ED8;border-radius:3px;padding:14px 22px;font:700 .72rem 'Manrope',sans-serif;letter-spacing:.16em;text-transform:uppercase;cursor:pointer;text-decoration:none}
.vp-cbtn:hover{background:#1E40AF;border-color:#1E40AF}
.vp-cl-btns .vp-cbtn{min-width:250px}
.vp-cbtn.ghost{background:transparent;border-color:rgba(255,255,255,.4)}
.vp-cbtn.ghost:hover{border-color:#fff;background:rgba(255,255,255,.06)}
.vp-cr{background:#fff;padding:8px 44px}
.vp-crow{position:relative;display:grid;grid-template-columns:130px 1fr auto;align-items:center;gap:6px 20px;padding:26px 0;border-bottom:1px solid #E2E8F0;color:#0F172A;text-decoration:none}
.vp-crow:last-child{border-bottom:0}
.vp-crow small{font-size:.68rem;font-weight:800;letter-spacing:.2em;text-transform:uppercase;color:#64748B}
.vp-crow b{font-family:'Lora',Georgia,serif;font-weight:500;font-size:1.3rem;overflow-wrap:anywhere}
.vp-cr-note{grid-column:2;color:#64748B;font-size:.9rem;margin-top:-4px}
.vp-cr-go{width:20px;height:20px;color:#94A3B8;transition:transform .2s,color .2s}
a.vp-crow:hover b{color:#1D4ED8}
a.vp-crow:hover .vp-cr-go{color:#1D4ED8;transform:translate(2px,-2px)}
.vp-soc-dk{justify-content:flex-start;margin:0}
.vp-soc-dk .vp-s{border-color:#CBD5E1;color:#0F172A;background:#fff}
.vp-soc-dk a.vp-s:hover{background:#1D4ED8;border-color:#1D4ED8;color:#fff}
@media (max-width:900px){.vp-cpanel{grid-template-columns:1fr}.vp-cl{padding:40px 26px}.vp-cr{padding:4px 24px}.vp-crow{grid-template-columns:1fr auto;padding:22px 0}.vp-crow small{grid-column:1/-1}.vp-crow b{font-size:1.15rem}.vp-cr-note{grid-column:1}.vp-cl-btns .vp-cbtn{flex:1 1 100%}.vp-faq .fq-q{font-size:1.08rem}.vp-faq summary{gap:14px;padding:20px 2px}.vp-faq .fq-a{padding-left:2px}}
.vp-hlogo{display:block;width:clamp(150px,20vw,270px);height:auto;margin:0 auto 22px;filter:drop-shadow(0 8px 30px rgba(0,0,0,.45))}
.vp-hname{font-family:'Lora',Georgia,serif;font-weight:500;font-size:clamp(2.5rem,6.6vw,5.6rem);letter-spacing:-.01em;line-height:1;color:#fff;margin:0;text-shadow:0 6px 40px rgba(0,0,0,.45)}
.o2-sub{font-family:'Manrope',sans-serif!important;font-weight:600;font-size:clamp(.78rem,1.2vw,.95rem)!important;letter-spacing:.24em!important;color:#BFDBFE;margin-top:20px!important}
.o2-open{font-family:'Manrope',sans-serif;color:#E2E8F0}
.vp-brand{display:inline-flex;align-items:center;gap:11px;font-family:'Lora',Georgia,serif!important;font-weight:500;font-size:1.3rem!important;letter-spacing:0;color:#0F172A}
.vp-brand span{white-space:nowrap}
@media (max-width:700px){.o2-bar .vp-brand{font-size:1.1rem!important;gap:8px}.o2-bar .vp-brand svg{height:28px}}
.vp-brand svg{height:34px;width:auto;aspect-ratio:1115/562;flex:none}
.vp-fbrand{font-size:1.75rem!important;color:#fff}.vp-fbrand svg{height:46px}
.vp-ilogo{display:block;width:clamp(130px,18vw,220px);height:auto;margin:0 auto 18px}
.os-intro-txt b{font-family:'Lora',Georgia,serif!important;font-weight:500!important;font-size:clamp(2.3rem,6vw,4.6rem)!important;letter-spacing:-.01em}
.os-intro-txt .os-eyebrow{color:#93C5FD!important}
@media (max-width:860px){.o2-hnav i{font-size:1.45rem}.o2-mark{font-size:clamp(4.6rem,22vw,7rem)}.o2-sub{letter-spacing:.14em;font-size:.82rem;padding:0 6px}.o2-grid{grid-template-columns:1fr;grid-auto-rows:220px}.o2-grid .g0{grid-column:auto;grid-row:auto}.o2-res{padding:80px 0}}
@media (prefers-reduced-motion:reduce){.o2-hero-bg{animation:none}.rv{opacity:1;transform:none;transition:none}}
"""

JS = r"""
const $=s=>document.querySelector(s);
function el(t,c,txt){ const e=document.createElement(t); if(c) e.className=c; if(txt!=null) e.textContent=txt; return e; }
/* Pricing: $0 down / upfront toggle */
const pcs=$('#pcs');
document.querySelectorAll('.vp-tog button').forEach(b=>b.addEventListener('click',()=>{ const once=b.dataset.pay==='once';
  pcs.classList.toggle('once',once); pcs.classList.toggle('mkt',b.dataset.pay==='mkt'); document.querySelectorAll('.vp-tog button').forEach(x=>{ x.classList.toggle('on',x===b); x.setAttribute('aria-pressed',x===b?'true':'false'); }); }));
/* Get started: open the Version 3.0 service agreement right here (same agreement as /signup/, shown in a frame) */
const agw=$('#vpAg'); let agFrame=null, agFrom=null;
function openSignup(plan){ agFrom=document.activeElement;
  if(agFrame) agFrame.remove();
  agFrame=document.createElement('iframe'); agFrame.title='Riverbend Web Co. service agreement';
  agFrame.src='/signup/?embed=1&plan='+encodeURIComponent(plan); agFrame.addEventListener('load',()=>agw.classList.add('ready'));
  agw.classList.remove('ready'); agw.hidden=false; agw.append(agFrame); document.documentElement.classList.add('os-lock'); }
function closeSignup(){ agw.hidden=true; agw.classList.remove('ready'); if(agFrame){ agFrame.remove(); agFrame=null; } document.documentElement.classList.remove('os-lock'); if(agFrom) agFrom.focus(); }
addEventListener('message',e=>{ if(e.origin===location.origin && e.data && e.data.rb==='agree-close') closeSignup(); });
document.querySelectorAll('[data-plan]').forEach(b=>b.addEventListener('click',()=>{ location.href='/book/?plan='+b.dataset.plan+(pcs.classList.contains('once')?'-once':'-zero'); }));
document.querySelectorAll('[data-book]').forEach(b=>b.addEventListener('click',()=>{ location.href='/book/'; }));
document.querySelectorAll('[data-talk]').forEach(b=>b.addEventListener('click',()=>{ const s=$('#fPlan'); if(s) s.value='Custom app or software'; document.getElementById('o2-res').scrollIntoView({behavior:'smooth',block:'start'}); }));

const WORK=[
 ['cypher','Cypher, LLC','Client site · Defense and intelligence','https://cypher-llc.com'],
 ['s-bar','The Timber Ridge Tavern','Sample · Bar and grill','/demo/?d=sample-bar'],
 ['ghost','G.H.O.S.T.','Client site · AI platform','https://ghostplatform.ai'],
 ['s-restaurant','Vela Osteria','Sample · Restaurant and fine dining','/demo/?d=sample-restaurant'],
 ['chefnerd','Chef Nerd AI','Client site · Restaurant software','https://chefnerdai.com'],
 ['s-trade','Northline Painting & Drywall','Sample · Local trade','/demo/?d=sample-trade'],
 ['tinyapp','TinyAppCode','Client site · App building course','https://tinyappcode.com'],
 ['s-salon.webp?v=2','Studio Nine','Sample · Salon and boutique','/signup/?preview=salon'],
 ['s-auto','Ironbridge Auto Center','Sample · Auto repair and sales','/demo/?d=sample-auto'],
 ['s-realtor','Dana Whitaker','Sample · Real estate agent','/demo/?d=sample-realtor'],
];
(function(){
  const orb=$('#orb'), N=WORK.length, cards=[];
  const ext=u=>/^https/.test(u);
  WORK.forEach(([img,n,c,u],i)=>{ const a=el('a','vp-cf'); a.href=u; if(ext(u)){ a.target='_blank'; a.rel='noopener'; }
    a.setAttribute('aria-label',n+', '+c);
    const ph=el('div','vp-cf-img'); ph.style.backgroundImage="url('/img/hero/"+(img.includes('.')?img:img+'.webp')+"')"; a.append(ph); orb.append(a); cards.push({a,ph});
    a.addEventListener('click',e=>{ if(moved){ e.preventDefault(); return; } const d=wrap(i-pos); if(Math.abs(d)>.5){ e.preventDefault(); target=pos+d; hold(); } }); });
  const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
  let pos=0, target=0, drag=null, moved=false, hover=false, vis=true, last=performance.now(), idle=0, front=-1, HID=4.6, cw=400, base=250, stp=50;
  const now=$('#orbNow');
  function wrap(d){ d=((d%N)+N)%N; return d>N/2?d-N:d; }
  function hold(){ idle=-1.8; }
  function setFront(i){ if(i===front) return; front=i; const [,n,c,u]=WORK[i]; $('#orbName').textContent=n; $('#orbCat').textContent=c; now.href=u; if(ext(u)){ now.target='_blank'; now.rel='noopener'; } else { now.removeAttribute('target'); now.removeAttribute('rel'); } }
  function size(){ const W=orb.clientWidth, mob=W<700; HID=mob?3:4.6; cw=mob?Math.round(W*.58):Math.round(Math.min(600,W*.42)); base=cw*(mob?.56:.64); stp=cw*(mob?.13:.16);
    cards.forEach(c=>{ c.a.style.width=cw+'px'; c.a.style.height=Math.round(cw*417/720)+'px'; c.a.style.marginLeft=(-cw/2)+'px'; c.a.style.marginTop=(-cw*417/1440)+'px'; }); }
  function frame(){
    cards.forEach((c,i)=>{ const d=wrap(i-pos), ad=Math.abs(d), cl=Math.max(-1,Math.min(1,d));
      const x=ad<1?d*base:Math.sign(d)*(base+(ad-1)*stp);
      c.a.style.transform='translate3d('+x.toFixed(2)+'px,0,'+(-Math.abs(cl)*220-ad*6).toFixed(2)+'px) rotateY('+(-cl*58).toFixed(3)+'deg)';
      const z=String(200-Math.round(ad*10)), o=ad>HID?'0':ad>HID-1?(HID-ad).toFixed(2):'1', pe=ad>HID-1?'none':'auto', on=ad<.5;
      if(c.z!==z){ c.z=z; c.a.style.zIndex=z; } if(c.o!==o){ c.o=o; c.a.style.opacity=o; } if(c.pe!==pe){ c.pe=pe; c.a.style.pointerEvents=pe; }
      if(c.on!==on){ c.on=on; c.a.tabIndex=on?0:-1; c.a.classList.toggle('on',on); }
    });
    setFront(((Math.round(pos)%N)+N)%N);
  }
  function step(t){ const dt=Math.min(.05,(t-last)/1000); last=t;
    if(!drag){ if(!hover){ idle+=dt; if(idle>1.6){ idle=0; target=Math.round(target)+1; } }
      pos+=(target-pos)*(1-Math.exp(-dt*9)); if(Math.abs(target-pos)<.0005) pos=target; }
    frame(); if(vis) requestAnimationFrame(step); }
  $('#orbNext').addEventListener('click',()=>{ target=Math.round(target)+1; hold(); });
  $('#orbPrev').addEventListener('click',()=>{ target=Math.round(target)-1; hold(); });
  orb.addEventListener('pointerenter',e=>{ if(e.pointerType==='mouse') hover=true; }); orb.addEventListener('pointerleave',()=>hover=false);
  orb.addEventListener('pointerdown',e=>{ drag={x:e.clientX,p:pos}; moved=false; hold(); });
  addEventListener('pointermove',e=>{ if(!drag) return; const dx=e.clientX-drag.x; if(Math.abs(dx)>6) moved=true; pos=drag.p-dx/(base*.9); target=pos; });
  addEventListener('pointerup',()=>{ if(drag){ target=Math.round(pos); hold(); setTimeout(()=>moved=false,0); } drag=null; });
  if('IntersectionObserver' in window) new IntersectionObserver(es=>{ const v=es[0].isIntersecting; if(v&&!vis){ vis=true; last=performance.now(); requestAnimationFrame(step); } vis=v; }).observe(orb);
  addEventListener('resize',size);
  size(); frame(); requestAnimationFrame(step);
})();

document.querySelectorAll('[data-go]').forEach(b=>b.addEventListener('click',()=>{ const t=document.getElementById(b.dataset.go); if(t) t.scrollIntoView({behavior:'smooth',block:'start'}); }));
$('#yr').textContent=new Date().getFullYear();

const bar=$('.o2-bar'), hero=$('.o2-hero');
if('IntersectionObserver' in window){
  new IntersectionObserver(es=>es.forEach(e=>bar.classList.toggle('on',!e.isIntersecting)),{rootMargin:'-80px 0px 0px 0px'}).observe(hero);
  const io=new IntersectionObserver(es=>es.forEach(e=>{ if(e.isIntersecting){ e.target.classList.add('in'); io.unobserve(e.target); } }),{rootMargin:'0px 0px -8% 0px'});
  document.querySelectorAll('.rv').forEach(r=>io.observe(r));
} else document.querySelectorAll('.rv').forEach(r=>r.classList.add('in'));

/* Lead form: same backend as the homepage form (kind 'lead') */
document.querySelectorAll('.vp-faq details').forEach(d=>d.addEventListener('toggle',()=>{ if(d.open) document.querySelectorAll('.vp-faq details').forEach(o=>{ if(o!==d) o.open=false; }); }));
document.querySelectorAll('.vp-s').forEach(sp=>{ const u=sp.dataset.href; if(!/^https:\/\//.test(u)) return; const a=document.createElement('a'); a.className=sp.className; a.href=u; a.target='_blank'; a.rel='noopener'; a.setAttribute('aria-label',sp.getAttribute('aria-label')); a.innerHTML=sp.innerHTML; sp.replaceWith(a); });
const RB_FORM_URL='https://script.google.com/macros/s/AKfycbwkosfcFSHGXy8EUaAFZ7Q-SFDFllV_k4n8qBABRxoj2hv59RspTU9APLQabwP_ohaW/exec';
const form=$('#leadForm');
form.addEventListener('submit',e=>{
  e.preventDefault();
  const biz=$('#fBiz').value.trim(), name=$('#fName').value.trim(), reach=$('#fReach').value.trim();
  const reachOk=/^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/.test(reach)||reach.replace(/\D/g,'').length>=10;
  [['#fBiz',!!biz],['#fName',!!name],['#fReach',reachOk]].forEach(([s,ok])=>$(s).classList.toggle('err',!ok));
  if(!biz||!name||!reachOk){ $('#fErr').textContent='Please fill in your business, name and a valid phone or email.'; $('#fErr').hidden=false; return; }
  $('#fErr').hidden=true; const btn=$('#fBtn'); btn.disabled=true; btn.textContent='Sending...';
  fetch(RB_FORM_URL,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify({kind:'lead',fields:{'Business Name':biz,'Contact Name':name,'Phone or Email':reach,'Business Type':$('#fType').value,'Plan Interest':$('#fPlan').value},file:null})})
    .then(r=>{ if(!r.ok) throw 0; form.style.display='none'; $('#fOk').style.display='block'; })
    .catch(()=>{ $('#fErr').textContent='That did not send. Please call or text (608) 306-0135.'; $('#fErr').hidden=false; })
    .finally(()=>{ btn.disabled=false; btn.textContent='Request My Free Preview'; });
});

/* Intro, once per visit (same as Vela Osteria) */
(function(){
  try{ if(sessionStorage.getItem('rbVelaIntro')) return; }catch(e){}
  if(matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const box=el('div','os-intro'), pic=el('div','os-intro-pic'), txt=el('div','os-intro-txt');
  pic.style.backgroundImage="url('/preview/vela/img/'+(innerWidth<700?'dubuque-hero-m':'dubuque-hero')+'.webp')";
  txt.innerHTML='<svg class="vp-ilogo" viewBox="0 0 1115 562" aria-hidden="true"><use href="#rw-dark"/></svg>'; txt.append(el('span','os-eyebrow','Welcome to'),el('b',null,'Riverbend Web Co.'));
  box.append(pic,txt);
  const done=()=>{ if(box.classList.contains('out')) return; box.classList.add('out'); document.documentElement.classList.remove('os-lock'); setTimeout(()=>box.remove(),300); try{ sessionStorage.setItem('rbVelaIntro','1'); }catch(e){} };
  box.addEventListener('click',done); document.documentElement.classList.add('os-lock'); document.body.append(box);
  const im=new Image(); let go=false; const start=()=>{ if(go) return; go=true; box.classList.add('go'); setTimeout(done,1500); };
  im.onload=start; im.onerror=done; im.src='/preview/vela/img/'+(innerWidth<700?'dubuque-hero-m':'dubuque-hero')+'.webp'; setTimeout(()=>{ if(!go) done(); },1800);
})();
"""

body = (ROOT / 'tools/vela_preview_body.html').read_text()
_hp = (ROOT / 'tools/homepage_source.html').read_text()
SPRITE = '<svg width="0" height="0" style="position:absolute" aria-hidden="true">' + ''.join(
    re.search(r'<symbol id="%s".*?</symbol>' % k, _hp, re.S).group(0) for k in ('rw-dark', 'rw-light')) + '</svg>'
# logo recolored to this page's palette: white + light blue on dark, navy + accent blue on light
SPRITE = (SPRITE.replace('fill="#3B82F6"', 'fill="#93C5FD"')
                .replace('fill="#1E293B"', 'fill="#0F172A"').replace('fill="#0052CC"', 'fill="#1D4ED8"'))
body = SPRITE + body
# FAQ copied word for word from the live homepage at build time (legal wording must match)
_fi = _hp.index('<section class="section" id="faq">'); _fj = _hp.index('</section>', _fi)
_faq = re.findall(r'<details[^>]*>.*?</details>', _hp[_fi:_fj], re.S)
_faq = [re.sub(r'<svg.*?</svg>', '', d, flags=re.S).replace('<details class="fq" open>', '<details class="fq">') for d in _faq]
assert len(_faq) >= 10, 'FAQ not found in homepage_source.html'
body = body.replace('<!--FAQ-->', ''.join(_faq))
html = f"""<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex,nofollow">
<title>Riverbend Web Co. | Vela style preview</title>
<link rel="icon" type="image/png" sizes="32x32" href="/icons/favicon-32.png">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Allura&family=Bricolage+Grotesque:opsz,wght@12..96,600;12..96,800&family=Cormorant+Garamond:wght@500;600&family=Lora:ital,wght@0,400;0,500;0,700;1,400&family=Manrope:wght@400;500;600;700;800&display=swap" rel="stylesheet">
<style>{recolor(CSS)}</style>
</head>
<body class="t-o2">
{body}<div class="vp-flag">Design preview in the Vela Osteria style. The live site is <a href="/">riverbendwebco.com</a>.</div>
<script>{JS}</script>
</body>
</html>
"""
html = html.replace('—', ',')  # house rule: no em dashes
out = ROOT / 'preview/vela/index.html'
out.parent.mkdir(parents=True, exist_ok=True)
out.write_text(html)
print('wrote', out.relative_to(ROOT), len(html), 'bytes')

# ---- LIVE HOMEPAGE (index.html): same page, indexed, with the homepage's SEO head and no preview bar ----
_head = _hp[:_hp.index('</head>')]
keep = []
for line in _head.splitlines():
    l = line.strip()
    if l.startswith(('<title>', '<meta name="description"', '<link rel="canonical"', '<meta property="og:', '<meta name="twitter:',
                     '<script type="application/ld+json">', '<meta name="theme-color"', '<link rel="icon"', '<link rel="apple-touch-icon"',
                     '<link rel="manifest"', '<meta name="apple-mobile-web-app-title"', '<meta name="referrer"')):
        keep.append(l)
ROUTER = r'''<script>
/* Old links keep working: sample pop-ups, plan sign-up and form returns live on /signup/ */
(function(){ var q=location.search, h=location.hash;
  if(/[?&](preview|sent|agree|plan)=/.test(q)){ location.replace('/signup/'+q+h); return; }
  var map={'#pricing':'#o2-menu','#contact':'#o2-res','#faq':'#o2-faq','#demos':'#o2-gal','#work':'#o2-gal','#showcase':'#o2-gal'};
  if(map[h]){ try{ history.replaceState(null,'',location.pathname+map[h]); }catch(e){} }
})();
</script>'''
live = html
live = re.sub(r'<meta name="robots"[^>]*>\n', '', live)
live = re.sub(r'<title>.*?</title>\n', '', live)
live = re.sub(r'<link rel="icon" type="image/png"[^>]*>\n', '', live)
vp = '<meta name="viewport" content="width=device-width,initial-scale=1">'
assert vp in live
live = live.replace(vp, vp + '\n' + '\n'.join(keep) + '\n' + ROUTER)
live = re.sub(r'<div class="vp-flag">.*?</div>', '', live, flags=re.S)
assert 'noindex' not in live and 'class="vp-flag"' not in live
import sys as _s; _s.path.insert(0, str(ROOT / 'tools')); import gtm
live = gtm.add(live)
(ROOT / 'index.html').write_text('<!-- Generated by tools/build_vela_preview.py. Edit tools/vela_preview_body.html, never this file. -->\n' + live)
print('wrote index.html (live homepage)')

/* ITTAR product data. Lead-owned, read-only for agents. All brand facts are fictional except the real Kannauj attar methods (deg-bhapka copper stills, sandalwood oil base, mitti from baked pond clay). */
ITTAR.scents = [
 { slug:'mitti', name:'Mitti', full:'Ittar Mitti', family:'Earth', line:'First monsoon rain on sun-baked clay.',
   story:'Discs of clay from the dried bed of a Kannauj pond are baked in a kiln, then distilled over sandalwood oil in a copper deg for eleven days. What comes out smells exactly like the first rain of June hitting hot ground.',
   notes:{ top:['wet clay','ozone'], heart:['baked earth','vetiver'], base:['sandalwood','musk'] }, ingredients:['clay','sandalwood'],
   price:4800, priceSmall:1450, bg:'#B5643C', ink:'#FFFFFF', liquid:'#C9822F', season:'Monsoon', hours:9, distilled:'June 2026', batch:'M-117', input:'38 kg baked clay', output:'1.2 kg attar' },
 { slug:'rooh-gulab', name:'Rooh Gulab', full:'Ittar Rooh Gulab', family:'Floral', line:'The soul of four tonnes of Damask roses.',
   story:'Roses picked before 7 am in the fields around Kannauj go straight into the deg with water. Rooh is the oil that floats to the top: no sandalwood, nothing added. Roughly four tonnes of petals give one kilo.',
   notes:{ top:['dew','pink pepper'], heart:['Damask rose','rose leaf'], base:['honey','soft musk'] }, ingredients:['rose','spice'],
   price:9600, priceSmall:2900, bg:'#9E4A57', ink:'#FFFFFF', liquid:'#E7A3A8', season:'Spring', hours:7, distilled:'April 2026', batch:'G-042', input:'4,000 kg rose petals', output:'1 kg rooh' },
 { slug:'khus', name:'Khus', full:'Ittar Khus', family:'Green', line:'Wet vetiver curtains on a May afternoon.',
   story:'Khus roots are what Indian homes hang in doorways and splash with water to cool the hot wind. We distil two-year-old roots from Rajasthan for nine days. Green, smoky, cold on the skin.',
   notes:{ top:['cut grass','lime peel'], heart:['vetiver root','wet straw'], base:['smoke','cedar'] }, ingredients:['vetiver','clay'],
   price:5400, priceSmall:1600, bg:'#2F5A3C', ink:'#FFFFFF', liquid:'#A9C23A', season:'Summer', hours:8, distilled:'May 2026', batch:'K-208', input:'60 kg khus root', output:'1.5 kg attar' },
 { slug:'shamama', name:'Shamama', full:'Ittar Shamama', family:'Spice', line:'Forty spices, one long winter night.',
   story:'A Kannauj winter recipe: saffron, clove, cinnamon, black cardamom and thirty-six other herbs and resins are distilled one after another into the same sandalwood oil over forty days.',
   notes:{ top:['saffron','clove'], heart:['cinnamon bark','black cardamom'], base:['labdanum','smoked sandalwood'] }, ingredients:['spice','saffron'],
   price:6200, priceSmall:1850, bg:'#5A3420', ink:'#FFFFFF', liquid:'#8C3B12', season:'Winter', hours:12, distilled:'January 2026', batch:'S-009', input:'40 botanicals', output:'0.8 kg attar' },
 { slug:'mogra', name:'Mogra', full:'Ittar Mogra', family:'Floral', line:'Jasmine buds that open after sunset.',
   story:'Mogra buds are picked closed in the evening and laid in the deg the moment they start to open, because that is when the smell is strongest. Bright, creamy, a little green.',
   notes:{ top:['green bud','pear skin'], heart:['jasmine sambac','tuberose'], base:['white musk','sandalwood'] }, ingredients:['jasmine','rose'],
   price:7400, priceSmall:2200, bg:'#E9E8E4', ink:'#120D0A', liquid:'#E3D9A6', season:'Summer nights', hours:6, distilled:'May 2026', batch:'J-061', input:'900 kg mogra buds', output:'1.1 kg attar' },
 { slug:'oudh-kamrup', name:'Oudh Kamrup', full:'Ittar Oudh Kamrup', family:'Wood', line:'Resin-dark agarwood from Assam.',
   story:'Agarwood from the Kamrup district of Assam, where the trees turn dark and resinous after an infection. The wood is soaked for a month, then distilled slowly. Leather, smoke, a sweet animal warmth.',
   notes:{ top:['smoke','black tea'], heart:['agarwood','leather'], base:['resin','amber'] }, ingredients:['oud','spice'],
   price:18900, priceSmall:5600, bg:'#1C1A19', ink:'#FFFFFF', liquid:'#5A1A0C', season:'All year', hours:14, distilled:'March 2026', batch:'O-003', input:'120 kg agarwood', output:'0.5 kg attar' }
].map(s => Object.assign(s, {
   bottle:ITTAR.asset(`assets/img/bottle-${s.slug==='rooh-gulab'?'gulab':s.slug==='oudh-kamrup'?'oudh':s.slug}.webp`),
   cut:ITTAR.asset(`assets/img/cut-bottle-${s.slug==='rooh-gulab'?'gulab':s.slug==='oudh-kamrup'?'oudh':s.slug}.webp`),
   mood:ITTAR.asset(`assets/img/mood-${s.slug==='rooh-gulab'?'gulab':s.slug==='oudh-kamrup'?'oudh':s.slug}.webp`)
}));
ITTAR.ingredientImg = { rose:'assets/img/cut-rose.webp', vetiver:'assets/img/cut-vetiver.webp', jasmine:'assets/img/cut-jasmine.webp', oud:'assets/img/cut-oud.webp', clay:'assets/img/cut-clay.webp', spice:'assets/img/cut-spice.webp', sandalwood:'assets/img/cut-sandalwood.webp', saffron:'assets/img/cut-saffron.webp' };
ITTAR.places = { field:'assets/img/place-field.webp', distillery:'assets/img/place-distillery.webp', kuppi:'assets/img/place-kuppi.webp' };
ITTAR.video = { splash:'assets/video/splash.mp4' };
[ITTAR.ingredientImg, ITTAR.places, ITTAR.video].forEach(o => Object.keys(o).forEach(k => { o[k] = ITTAR.asset(o[k]); }));
ITTAR.house = { address:'Bara Bazar, Kannauj, Uttar Pradesh 209725', studio:'Studio: 14 Pali Hill, Bandra West, Mumbai', hours:'Studio open Wed to Sun, 11:00 to 19:30', phone:'+91 22 4971 0214', founded:'Distilling with the Pathak family degs since 2019' };

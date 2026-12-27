// Starter library: traditional, public-domain pieces.
{
const P = (title, tempo, ts, rh, lh) => `\\title "${title}" \\tempo ${tempo} .
\\track "Piano" \\staff{score} \\tuning piano \\instrument acousticgrandpiano \\clef G2 \\ts ${ts}
${rh}
\\staff{score} \\tuning piano \\clef F4
${lh}`;
window.STARTERS = [
{id:'st-rising-sun',sec:'g',title:'House of the Rising Sun',artist:'Traditional',kind:'chords',tempo:76,tags:[],body:`[Intro]
Am  C  D  F  Am  E  Am  E

[Verse 1]
There [Am]is a [C]house in [D]New Or[F]leans
They [Am]call the [C]Rising [E]Sun
It's [Am]been the [C]ruin of [D]many a poor [F]soul
And [Am]me, oh [E]Lord, for [Am]one [E]

[Verse 2]
Go [Am]tell my [C]baby [D]sister [F]
Never [Am]do like [C]I have [E]done
To [Am]shun that [C]house in [D]New Or[F]leans
They [Am]call the [E]Rising [Am]Sun`},
{id:'st-amazing-grace',sec:'g',title:'Amazing Grace',artist:'John Newton',kind:'chords',tempo:80,tags:[],body:`[Verse 1]
A[G]mazing [G7]grace, how [C]sweet the [G]sound
That [G]saved a [Em]wretch like [D]me [D7]
I [G]once was [G7]lost, but [C]now am [G]found
Was [Em]blind, but [D]now I [G]see

[Verse 2]
'Twas [G]grace that [G7]taught my [C]heart to [G]fear
And [G]grace my [Em]fears re[D]lieved [D7]
How [G]precious [G7]did that [C]grace ap[G]pear
The [Em]hour I [D]first be[G]lieved`},
{id:'st-rising-pick',sec:'g',title:'House of the Rising Sun (Picking)',artist:'Traditional',kind:'chords',tempo:76,tags:[],body:`[Am]
e|---------0-----------|
B|-------1---1---------|
G|-----2-------2-------|
D|---2-----------2-----|
A|-0-------------------|
E|---------------------|

[C]
e|---------0-----------|
B|-------1---1---------|
G|-----0-------0-------|
D|---2-----------2-----|
A|-3-------------------|
E|---------------------|

[D]
e|---------2-----------|
B|-------3---3---------|
G|-----2-------2-------|
D|-0-------------0-----|
A|---------------------|
E|---------------------|

[E]
e|---------0-----------|
B|-------0---0---------|
G|-----1-------1-------|
D|---2-----------2-----|
A|---------------------|
E|-0-------------------|`},
{id:'st-romance',sec:'g',title:'Spanish Romance (Opening)',artist:'Anonymous',kind:'score',tempo:84,tags:[],tex:`\\title "Spanish Romance (opening)" \\tempo 84 .
\\track "Guitar" \\staff{tabs score} \\tuning e4 b3 g3 d3 a2 e2 \\instrument acousticguitarnylon \\ts 9 8
` + [[7,7,7],[7,5,3],[3,2,0],[0,3,7],[12,12,12],[12,10,8]].map(b => b.map((f,i)=>`${i?`${f}.1.8`:`(${f}.1 0.6).8`} 0.2.8 0.3.8`).join(' ')).join(' | ')
 + ` | (8.1 0.5).8 5.2.8 5.3.8 7.1.8 5.2.8 5.3.8 5.1.8 5.2.8 5.3.8 | (5.1 0.5).8 5.2.8 5.3.8 7.1.8 5.2.8 5.3.8 8.1.8 5.2.8 5.3.8`},
{id:'st-buns',sec:'p',level:1,title:'Hot Cross Buns',artist:'Traditional',kind:'score',tempo:80,tags:[],tex:P('Hot Cross Buns',80,'4 4','e4.4 d4 c4.2 | e4.4 d4 c4.2 | c4.8 c4 c4 c4 d4 d4 d4 d4 | e4.4 d4 c4.2','r.1 | r.1 | r.1 | r.1')},
{id:'st-mary',sec:'p',level:1,title:'Mary Had a Little Lamb',artist:'Traditional',kind:'score',tempo:88,tags:[],tex:P('Mary Had a Little Lamb',88,'4 4','e4.4 d4 c4 d4 | e4.4 e4 e4.2 | d4.4 d4 d4.2 | e4.4 g4 g4.2 | e4.4 d4 c4 d4 | e4.4 e4 e4 e4 | d4.4 d4 e4 d4 | c4.1','r.1 | r.1 | r.1 | r.1 | r.1 | r.1 | r.1 | r.1')},
{id:'st-saints',sec:'p',level:2,title:'When the Saints Go Marching In',artist:'Traditional',kind:'score',tempo:100,tags:[],tex:P('When the Saints Go Marching In',100,'4 4','r.4 c4 e4 f4 | g4.1 | r.4 c4 e4 f4 | g4.1 | r.4 c4 e4 f4 | g4.2 e4 | c4.2 e4 | d4.1 | e4.4 e4 d4 c4 | c4.2{d} e4.4 | g4.4 g4 g4 f4 | f4.1 | r.4 e4 f4 g4 | e4.2 c4 | d4.2 d4 | c4.1','r.1 | c3.1 | r.1 | c3.1 | r.1 | c3.1 | c3.1 | g3.1 | c3.1 | c3.1 | c3.1 | f3.1 | f3.1 | c3.1 | g3.1 | c3.1')},
{id:'st-twinkle',sec:'p',level:2,title:'Twinkle, Twinkle, Little Star',artist:'Traditional',kind:'score',tempo:90,tags:[],tex:P('Twinkle, Twinkle, Little Star',90,'4 4','c4.4 c4 g4 g4 | a4 a4 g4.2 | f4.4 f4 e4 e4 | d4 d4 c4.2 | g4.4 g4 f4 f4 | e4 e4 d4.2 | g4.4 g4 f4 f4 | e4 e4 d4.2 | c4.4 c4 g4 g4 | a4 a4 g4.2 | f4.4 f4 e4 e4 | d4 d4 c4.2','c3.2 e3 | f3 e3 | d3 c3 | g3 c3 | e3 d3 | c3 g3 | e3 d3 | c3 g3 | c3 e3 | f3 e3 | d3 c3 | g3 c3')},
{id:'st-ode',sec:'p',level:3,title:'Ode to Joy',artist:'Ludwig van Beethoven',kind:'score',tempo:92,tags:[],tex:P('Ode to Joy',92,'4 4',`e4.4 e4 f4 g4 | g4 f4 e4 d4 | c4 c4 d4 e4 | e4{d} d4.8 d4.2 |
e4.4 e4 f4 g4 | g4 f4 e4 d4 | c4 c4 d4 e4 | d4{d} c4.8 c4.2 |
d4.4 d4 e4 c4 | d4 e4.8 f4 e4.4 c4 | d4 e4.8 f4 e4.4 d4 | c4 d4 g3.2 |
e4.4 e4 f4 g4 | g4 f4 e4 d4 | c4 c4 d4 e4 | d4{d} c4.8 c4.2`,`(c3 e3 g3).1 | (b2 d3 g3).1 | (c3 e3 g3).1 | (b2 d3 g3).1 |
(c3 e3 g3).1 | (b2 d3 g3).1 | (c3 e3 g3).1 | (b2 d3 g3).2 (c3 e3 g3).2 |
(b2 d3 g3).1 | (b2 d3 g3).2 (c3 e3 g3).2 | (b2 d3 g3).2 (c3 e3 g3).2 | (c3 e3 g3).2 (b2 d3 g3).2 |
(c3 e3 g3).1 | (b2 d3 g3).1 | (c3 e3 g3).1 | (b2 d3 g3).2 (c3 e3 g3).2`)}
];
}

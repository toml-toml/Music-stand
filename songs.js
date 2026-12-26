// Starter library: traditional, public-domain pieces.
window.STARTERS = [
{id:'st-rising-sun',title:'House of the Rising Sun',artist:'Traditional',kind:'chords',tempo:76,tags:['Starters'],body:`[Intro]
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
They [Am]call the [E]Rising [Am]Sun

[Picking pattern, Am]
e|---------0-----------|
B|-------1---1---------|
G|-----2-------2-------|
D|---2-----------2-----|
A|-0-------------------|
E|---------------------|`},
{id:'st-amazing-grace',title:'Amazing Grace',artist:'John Newton, 1779',kind:'chords',tempo:80,tags:['Starters'],body:`[Verse 1]
A[G]mazing [G7]grace, how [C]sweet the [G]sound
That [G]saved a [Em]wretch like [D]me [D7]
I [G]once was [G7]lost, but [C]now am [G]found
Was [Em]blind, but [D]now I [G]see

[Verse 2]
'Twas [G]grace that [G7]taught my [C]heart to [G]fear
And [G]grace my [Em]fears re[D]lieved [D7]
How [G]precious [G7]did that [C]grace ap[G]pear
The [Em]hour I [D]first be[G]lieved`},
{id:'st-ode',title:'Ode to Joy',artist:'Beethoven, easy piano',kind:'score',tempo:92,tags:['Starters'],tex:`\\title "Ode to Joy" \\tempo 92 .
\\track "Piano" \\staff{score} \\tuning piano \\instrument acousticgrandpiano \\clef G2 \\ts 4 4
e4.4 e4 f4 g4 | g4 f4 e4 d4 | c4 c4 d4 e4 | e4{d} d4.8 d4.2 |
e4.4 e4 f4 g4 | g4 f4 e4 d4 | c4 c4 d4 e4 | d4{d} c4.8 c4.2 |
d4.4 d4 e4 c4 | d4 e4.8 f4 e4.4 c4 | d4 e4.8 f4 e4.4 d4 | c4 d4 g3.2 |
e4.4 e4 f4 g4 | g4 f4 e4 d4 | c4 c4 d4 e4 | d4{d} c4.8 c4.2
\\staff{score} \\tuning piano \\clef F4
(c3 e3 g3).1 | (b2 d3 g3).1 | (c3 e3 g3).1 | (b2 d3 g3).1 |
(c3 e3 g3).1 | (b2 d3 g3).1 | (c3 e3 g3).1 | (b2 d3 g3).2 (c3 e3 g3).2 |
(b2 d3 g3).1 | (b2 d3 g3).2 (c3 e3 g3).2 | (b2 d3 g3).2 (c3 e3 g3).2 | (c3 e3 g3).2 (b2 d3 g3).2 |
(c3 e3 g3).1 | (b2 d3 g3).1 | (c3 e3 g3).1 | (b2 d3 g3).2 (c3 e3 g3).2`},
{id:'st-romance',title:'Spanish Romance (opening)',artist:'Anonymous, guitar tab',kind:'score',tempo:84,tags:['Starters'],tex:`\\title "Spanish Romance (opening)" \\tempo 84 .
\\track "Guitar" \\staff{tabs score} \\tuning e4 b3 g3 d3 a2 e2 \\instrument acousticguitarnylon \\ts 9 8
` + [[7,7,7],[7,5,3],[3,2,0],[0,3,7],[12,12,12],[12,10,8]].map(b => b.map((f,i)=>`${i?`${f}.1.8`:`(${f}.1 0.6).8`} 0.2.8 0.3.8`).join(' ')).join(' | ')
 + ` | (8.1 0.5).8 5.2.8 5.3.8 7.1.8 5.2.8 5.3.8 5.1.8 5.2.8 5.3.8 | (5.1 0.5).8 5.2.8 5.3.8 7.1.8 5.2.8 5.3.8 8.1.8 5.2.8 5.3.8`}
];

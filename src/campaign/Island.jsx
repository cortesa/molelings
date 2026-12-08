import React, { useId } from 'react';

const palettes = {
  cave: { rock: ['#6c2c32','#a44d36','#ca713e','#50213a','#eaa75c'], rim: '#ec984d', light: '#ffce6d', deep: '#913746' },
  crystal: { rock: ['#392a68','#674fa6','#8978ca','#2b1d50','#c2a8ff'], rim: '#a488e4', light: '#cbf4ff', deep: '#307cbe' },
  flooded: { rock: ['#1b4551','#35656b','#579592','#1f334c','#9ac6a7'], rim: '#73ad8b', light: '#9bffe4', deep: '#267f9e' },
};
const SHAPE = 'M10 55H22V49H38V44H54V40H100V43H126V47H145V52H155V63H147V70H137V75H125V84H112V90H103V97H91V104H76V100H65V95H53V89H42V82H31V75H22V68H10Z';
const noise = (x,y) => ((x * 53 + y * 31 + (x ^ y) * 11) % 97) / 97;
const tiles = Array.from({length: 150}, (_, i) => [7+(i%15)*10,42+Math.floor(i/15)*7]);

function Crystal({x,y,h = 24, fill}) {
  return <g transform={`translate(${x} ${y})`}>
    <path d={`M-8 0V-${h-6}L0 -${h}L10 -${h-9}V0Z`} fill={fill} />
    <path d={`M0 0V-${h}L10 -${h-9}V0Z`} fill="#6248a8" opacity=".8" />
    <path d={`M-7 -${h-6}L0 -${h}L-1 -${h-8}Z`} fill="#ecfaff" />
  </g>;
}

export function Island({ world, locked = false }) {
  const id = useId();
  const p = palettes[world];
  return <svg className="island-art" viewBox="0 0 165 111" aria-hidden="true" focusable="false" shapeRendering="crispEdges">
    <defs>
      <clipPath id={id}><path d={SHAPE} /></clipPath>
    </defs>
    <path d="M37 92h9v3h-9zm86-7h6v4h-6zm-19 18h5v4h-5zM56 101h4v4h-4z" fill={p.deep} opacity=".7" />
    <path d={SHAPE} fill={p.rock[0]} />
    <g clipPath={`url(#${id})`}>
      <path d="M0 60H45L70 75L83 111H0ZM110 52h57v64H88l11-40z" fill={p.rock[3]} />
      {tiles.map(([x,y]) => { const n=noise(x,y); return <rect key={`${x}:${y}`} x={x} y={y} width={4+Math.floor(n*10)} height={2+Math.floor(n*6)}
          fill={p.rock[Math.floor(n*5)]} opacity={Math.max(.15,.83-(y-40)*.009)} />; })}
      <path d="M8 56H24V49H40V44H55V40H100V43H127V47H146V53H157V59H135V54H119V50H91V47H63V51H45V55H25V61H8Z"
        fill={p.rim} />
    </g>
    {world === 'cave' && <>
      <path d="M21 54V45H26V37H33V39H41V51ZM135 50V44H141V41H147V54Z" fill="#a14d3c" />
      <path d="M36 55h5v-11h-5zm89-8h5v10h-5z" fill="#513044" />
      <path d="M36 46v-6h2v-5h2v4h2v7zm89 2v-7h2v-4h2v4h2v7z" fill={p.light} />
    </>}
    {world === 'crystal' && <>
      <Crystal x={41} y={54} h={25} fill="#b3d4ff" /><Crystal x={29} y={57} h={14} fill="#998de5" />
      <Crystal x={125} y={52} h={31} fill="#a9e3ff" /><Crystal x={141} y={57} h={16} fill="#8587e3" />
    </>}
    {world === 'flooded' && <>
      <path d="M21 55h29v4H36v6h-5v12h-3v11h-3V71h-3V61h-4zM118 51h24v4h-8v22h-3v15h-4V73h-4V61h-8V56h-5z" fill={p.deep} />
      <path d="M21 56h26v2H31v8h-3v-6h-7zm98-4h21v2h-9v17h-2V56h-10z" fill={p.light} opacity=".72" />
      <path d="M37 50v-7h2v6h2v-9h2v9h3v3zm90 1v-8h4v6h3v3z" fill="#92d594" />
    </>}
    <g className="island-portal">
      <path d="M54 48V25h5v-8h8v-6h30v5h9v8h5v25H54Z" fill={p.rock[3]} />
      <path d="M58 48V26h5v-7h7v-4h25v4h7v7h5v23h-9V30h-5v-6H73v6h-5v18z" fill={p.rock[4]} />
      <path d="M68 45V31h5v-7h20v7h5v14z" fill={locked ? '#1d1732' : p.deep} />
      {!locked && <path className="portal-heart" d="M70 45V32h5v-6h16v6h5v13zM76 39h14v3H76z" fill={p.light} opacity=".64" />}
      {locked && <path d="M77 34v-5h3v-2h6v2h3v5h2v9H75v-9zm3 0h6v-4h-6zm2 3v3h2v-3z" fill="#dccddb" fillRule="evenodd" />}
      <path d="M52 48h61v4H52z" fill={p.rock[0]} />
    </g>
  </svg>;
}

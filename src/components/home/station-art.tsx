/**
 * Station elevations, drawn to stand on the scene's snow surface: the bottom of the
 * 0..150 box is the snowline. Dakshin Gangotri continues below it, where the snow has buried it.
 */
const C = { navy: "#0a1c3f", steel: "#5e86a6", light: "#e9f2f6", shade: "#b4cedd", glass: "#12406f", glow: "#ffd48a", orange: "#ff5a1f", red: "#c8391b", redDark: "#97270f", rock: "#6f7f92", rockDark: "#4c5b70" };

function Flag({ x, y, on }: { x: number; y: number; on: boolean }) {
  return (
    <g>
      <path d={`M${x} ${y}v-34`} stroke={C.navy} strokeWidth="1.6" />
      <path
        d={`M${x} ${y - 34}h20l-5 6.500 5 6.500h-20z`}
        fill={C.orange}
        style={{ transform: on ? "none" : "translateY(20px) scaleX(0)", transformOrigin: `${x}px ${y - 28}px`, transition: "transform .6s var(--ease-out)" }}
      />
    </g>
  );
}
const Windows = ({ x, y, n, gap, w, h, lit = [] }: { x: number; y: number; n: number; gap: number; w: number; h: number; lit?: number[] }) => (
  <>{Array.from({ length: n }, (_, i) => <rect key={i} x={x + i * gap} y={y} width={w} height={h} fill={lit.includes(i) ? C.glow : C.glass} />)}</>
);
const Legs = ({ xs, y }: { xs: number[]; y: number }) => <path d={xs.map((x) => `M${x} ${y}V152`).join("")} stroke={C.navy} strokeWidth="2.4" />;

export function StationArt({ id, on }: { id: string; on: boolean }) {
  switch (id) {
    case "maitri":
      return (
        <>
          <Legs xs={[42, 66, 90, 114, 138, 162, 186]} y={132} />
          <path d="M34 104h166v28H34z" fill={C.light} /><path d="M34 122h166v10H34z" fill={C.shade} />
          <path d="M30 98h174v7H30z" fill={C.red} /><path d="M140 82h44v17h-44z" fill={C.light} /><path d="M137 78h50v5h-50z" fill={C.red} />
          <Windows x={44} y={109} n={7} gap={13} w={8} h={8} lit={[1, 2, 5]} /><path d="M144 109h12v23h-12z" fill={C.redDark} />
          <Windows x={164} y={109} n={3} gap={12} w={8} h={8} lit={[1]} /><Windows x={147} y={86} n={3} gap={11} w={7} h={7} lit={[0]} />
          <path d="M144 132l-10 20M156 132l-10 20" stroke={C.navy} strokeWidth="1.6" />
          <path d="M66 98V52M58 98l8-46 8 46M61 80h10M63 68h6" stroke={C.navy} strokeWidth="1.4" fill="none" />
          <g fill={C.steel}><rect x="4" y="132" width="24" height="16" rx="8" /><rect x="208" y="128" width="26" height="20" rx="10" /></g><path d="M208 138h26" stroke={C.navy} strokeWidth="1.2" />
          <Flag x={118} y={98} on={on} />
        </>
      );
    case "bharati":
      return (
        <>
          <Legs xs={[52, 82, 112, 142, 172]} y={122} /><path d="M52 152l30-30M172 152l-30-30" stroke={C.navy} strokeWidth="1.6" />
          <path d="M22 88l24-34h136l36 24-22 46H40z" fill={C.light} />
          <path d="M22 88l18 36h156l8-17H50z" fill={C.shade} />
          <path d="M46 54h136l36 24H34z" fill="#d6e6ee" />
          <path d="M182 60l30 19-15 34-15 0z" fill={C.glass} /><path d="M190 65v48M200 72v36" stroke={C.steel} strokeWidth="1.2" /><path d="M182 88h28" stroke={C.steel} strokeWidth="1.2" />
          <Windows x={52} y={64} n={9} gap={13.5} w={9} h={7} lit={[0, 3, 4, 7]} /><Windows x={48} y={90} n={9} gap={14} w={9} h={8} lit={[2, 5, 6]} />
          <path d="M40 124h156l-3 5H43z" fill={C.orange} />
          <path d="M96 54V40h22v14z" fill={C.steel} /><circle cx="146" cy="44" r="10" fill={C.light} stroke={C.shade} strokeWidth="1.500" />
          <Flag x={70} y={54} on={on} />
        </>
      );
    case "dakshin-gangotri":
      return (
        <>
          <path d="M120 152V66M112 152l8-86 8 86M115 120h10M116.500 100h7M118 82h4" stroke={C.navy} strokeWidth="1.500" fill="none" />
          <path d="M104 74h32M108 70v8M132 70v8" stroke={C.navy} strokeWidth="1.500" />
          <path d="M60 152c18-9 34-11 60-11s46 3 62 11z" fill="#fff" />
          <g opacity=".62">
            <path d="M46 214l12-26h122l12 26z" fill={C.steel} /><path d="M46 214h146v32H46z" fill="#89a9c0" />
            <path d="M46 214h146" stroke={C.navy} strokeWidth="1.600" /><path d="M46 246h146" stroke={C.navy} strokeWidth="1.600" />
            <Windows x={58} y={222} n={8} gap={16.500} w={9} h={10} /><path d="M120 152v36" stroke={C.navy} strokeWidth="1.500" strokeDasharray="3 4" />
          </g>
          <Flag x={164} y={150} on={on} />
        </>
      );
    case "himadri":
      return (
        <>
          <path d="M58 78l62-40 62 40v72H58z" fill={C.red} /><path d="M120 38l62 40v72h-62z" fill={C.redDark} opacity=".5" />
          <path d="M50 82l70-46 70 46" stroke={C.light} strokeWidth="7" fill="none" strokeLinejoin="round" />
          <path d="M58 90h124M58 102h124M58 114h124M58 126h124M58 138h124" stroke="#7d1f0b" strokeWidth=".8" opacity=".6" />
          {[[72, 90], [146, 90], [72, 120], [146, 120], [109, 62]].map(([x, y], i) => (
            <g key={i}><rect x={x - 2.500} y={y - 2.500} width="25" height="19" fill={C.light} /><rect x={x} y={y} width="20" height="14" fill={i === 1 || i === 2 ? C.glow : C.glass} /><path d={`M${x + 10} ${y}v14`} stroke={C.light} strokeWidth="1.500" /></g>
          ))}
          <path d="M110 118h20v34h-20z" fill={C.light} /><path d="M113 121h14v31h-14z" fill={C.navy} /><path d="M104 152h32v-5h-32z" fill={C.shade} />
          <path d="M150 52V30h12v30z" fill={C.steel} /><Flag x={196} y={152} on={on} />
        </>
      );
    default:
      return (
        <>
          <path d="M0 152l38-52 24 22 44-78 40 56 24-26 70 78z" fill={C.rock} /><path d="M106 44l40 56 24-26 70 78H126z" fill={C.rockDark} />
          <path d="M106 44l-22 39 10-4 8 9 9-12 10 7 7-5zM170 74l-13 14 8-2 7 6 9-5z" fill={C.light} />
          <path d="M50 122h56v28H50z" fill={C.light} /><path d="M46 116h64v7H46z" fill={C.orange} /><Windows x={57} y={130} n={3} gap={16} w={10} h={9} lit={[1]} />
          <path d="M122 128h44v22h-44z" fill={C.light} /><path d="M118 122h52v7h-52z" fill={C.orange} /><Windows x={129} y={134} n={2} gap={18} w={10} h={8} lit={[0]} />
          <path d="M190 150V98M182 104h16M184 100a3 3 0 1 1-6 0M202 100a3 3 0 1 1-6 0" stroke={C.navy} strokeWidth="1.600" fill="none" /><path d="M178 122h24v9h-24z" fill={C.glass} transform="rotate(-14 190 126)" />
          <Flag x={78} y={116} on={on} />
        </>
      );
  }
}

// Tranh khắc gỗ cho Hội xuân: nét than đen, mảng màu phẳng như tranh Đông Hồ.
// Mỗi hình nằm trong khung 100 × 100 để dùng chung cho nút, bàn chơi và ảnh lưu về máy.
const HoiArt = (() => {
    const ink = '#2b1713', red = '#c4271f', gold = '#f0b429', leaf = '#2f7a4d', deep = '#1f5a4c', paper = '#fff6e0', orange = '#e67a22', brown = '#8a4b22', pink = '#ef8f8a';
    const line = 'fill="none" stroke="' + ink + '"';
    const pictures = {
        // Sáu mặt bầu cua
        nai: `<path d="M35 36C22 33 17 22 20 9M20 21 9 16M23 28 11 29M60 36C73 33 78 22 75 9M75 21l11-5M72 28l12 1" ${line} stroke-width="4"/>
            <path d="M33 45 13 39c0 11 8 17 20 15ZM62 45l20-6c0 11-8 17-20 15Z" fill="${orange}"/>
            <path d="M47.500 31C34 31 29 41 32 53l6 25c2 13 17 13 19 0l6-25c3-12-2-22-15.500-22Z" fill="${orange}"/>
            <path d="M38 75c2-10 17-10 19 0 0 17-19 17-19 0Z" fill="${paper}"/><path d="M42 72h11l-5.500 7Z" fill="${ink}"/>
            <circle cx="39.500" cy="53" r="3.200" fill="${ink}"/><circle cx="55.500" cy="53" r="3.200" fill="${ink}"/>
            <g fill="${paper}" stroke="none"><circle cx="47.500" cy="39" r="2.600"/><circle cx="41" cy="42" r="2"/><circle cx="54" cy="42" r="2"/></g>`,
        bau: `<path d="M52 24C50 15 56 9 64 8" ${line} stroke-width="5"/><path d="M55 15C64 4 82 6 88 18 77 27 62 26 55 15Z" fill="${leaf}"/><path d="M58 15c9-1 18 0 25 3" ${line} stroke-width="2"/>
            <path d="M51 22C39 22 34 31 37 41c2 7-4 10-10 15C10 70 21 94 50 94s41-23 25-38c-6-5-12-8-10-15 3-10-2-19-14-19Z" fill="${gold}"/>
            <path d="M39 45c7 5 18 5 25 0" ${line} stroke-width="3"/><path d="M29 66c-3 9 2 17 10 20" fill="none" stroke="${paper}" stroke-width="5"/>
            <path d="M62 64q7 8 3 18" ${line} stroke-width="2.500"/>`,
        ga: `<path d="M61 47C66 24 83 14 92 25c-9-1-11 6-10 11 6-3 11 1 11 7-7-2-11 3-11 8 5 0 8 4 7 10-9 4-20 5-28 1Z" fill="${deep}"/>
            <path d="M33 21c-7-9 1-13 5-7 1-8 10-7 9 0 7-4 11 3 5 9Z" fill="${red}"/>
            <path d="M28 28C31 17 49 15 53 30c2 9 5 15 14 17 14 3 15 21 4 31-11 9-31 9-41-1C20 67 32 49 28 28Z" fill="${orange}"/>
            <path d="M28 27 13 33l15 5Z" fill="${gold}"/><path d="M29 38c-9 3-8 13-1 14 6-2 6-9 1-14Z" fill="${red}"/>
            <path d="M43 55c10-6 25-1 30 8-9 11-25 12-33 2Z" fill="${red}"/><path d="M50 62q8 5 16 1" ${line} stroke-width="2.500"/>
            <circle cx="38" cy="29" r="3" fill="${ink}"/><path d="M43 83v11m-8 0h15M59 82v12m-7 0h15" ${line} stroke-width="4"/>`,
        ca: `<path d="M72 51C84 33 92 29 96 31c-6 12-6 27 0 40-7 1-15-5-24-20Z" fill="${red}"/>
            <path d="M34 31C42 13 58 15 63 34ZM40 69c4 14 14 16 21 11l-3-14Z" fill="${red}"/>
            <path d="M5 53C17 24 57 20 78 51 57 80 17 80 5 53Z" fill="${orange}"/><path d="M32 33c9 12 9 26 0 39" ${line} stroke-width="3"/>
            <path d="M42 40q7 5 0 11 7 5 0 11M53 38q7 6 0 13 7 6 0 13M64 43q5 5 0 9 5 4 0 8" ${line} stroke-width="2.500"/>
            <circle cx="20" cy="47" r="5.500" fill="${paper}"/><circle cx="20" cy="47" r="2" fill="${ink}"/><path d="M7 57q6 2 10-1M10 62c-2 6-5 8-8 8" ${line} stroke-width="2.500"/>`,
        cua: `<path d="M27 61 10 57M27 69 9 71M31 76 17 86M73 61l17-4M73 69l18 2M69 76l14 10" ${line} stroke-width="5"/>
            <path d="M28 49C17 45 14 37 17 30M72 49c11-4 14-12 11-19" ${line} stroke-width="6"/>
            <path d="M18 34C3 28 5 11 17 8l1 12 8-10c9 9 5 23-8 24ZM82 34C97 28 95 11 83 8l-1 12-8-10c-9 9-5 23 8 24Z" fill="${red}"/>
            <path d="M42 45V34M58 45V34" ${line} stroke-width="4"/><circle cx="42" cy="33" r="5" fill="${paper}"/><circle cx="58" cy="33" r="5" fill="${paper}"/><circle cx="42" cy="33" r="1.500" fill="${ink}"/><circle cx="58" cy="33" r="1.500" fill="${ink}"/>
            <path d="M50 42C30 42 20 52 24 66c3 11 13 16 26 16s23-5 26-16c4-14-6-24-26-24Z" fill="${red}"/>
            <path d="M41 70q9 7 18 0" ${line} stroke-width="3"/><path d="M34 56q4-5 9-5" fill="none" stroke="${gold}" stroke-width="4"/>`,
        tom: `<path d="M28 30C15 18 9 12 5 15M31 27C27 13 31 7 38 5M24 36C12 34 6 38 4 43" ${line} stroke-width="2.500"/>
            <path d="M67 80 45 92c-1-7 2-13 9-15-8-2-12-7-12-13Z" fill="${orange}"/>
            <path d="M22 31c17-15 46-11 60 7 14 19 5 44-18 47l-6-14c11-3 14-11 8-19-7-9-21-7-34-4-9-2-14-8-10-17Z" fill="${red}"/>
            <path d="M44 23c-4 8-4 16 0 25M58 25c-5 7-6 14-3 23M72 32c-7 4-11 10-10 17M84 46c-8 0-14 3-16 9M85 63c-7-4-12-3-17 0M76 79c-3-6-7-9-13-9" ${line} stroke-width="2.500"/>
            <circle cx="31" cy="33" r="3.200" fill="${ink}"/><path d="M34 49l-5 10M43 48l-3 12M52 48l-1 12" ${line} stroke-width="3"/>`,
        // Quả bày mâm
        chuoi: `<path d="M50 6h9l2 13-13 1Z" fill="${brown}"/>
            <path d="M47 18C24 28 8 48 7 72c5 5 11 4 13-1 3-20 14-36 34-45Z" fill="#5f9b3c"/><path d="M49 19C35 34 24 57 27 82c5 6 12 5 14 0 0-20 5-38 18-54Z" fill="#74ad45"/>
            <path d="M54 19C49 38 46 62 53 88c5 5 12 3 13-2-4-21-4-41 0-63Z" fill="#5f9b3c"/><path d="M59 18c3 21 8 43 21 64 6 2 11-2 11-8C82 55 74 36 66 18Z" fill="#74ad45"/>`,
        buoi: `<path d="M50 20C49 12 53 7 59 5" ${line} stroke-width="4"/><path d="M53 13C63 4 78 7 84 16 74 23 61 22 53 13Z" fill="${leaf}"/>
            <path d="M50 18C37 18 32 28 22 41 7 62 20 93 50 93s43-31 28-52C68 28 63 18 50 18Z" fill="#c9cf45"/><g fill="${ink}" stroke="none"><circle cx="37" cy="52" r="1.700"/><circle cx="50" cy="44" r="1.700"/><circle cx="64" cy="56" r="1.700"/><circle cx="43" cy="70" r="1.700"/><circle cx="60" cy="76" r="1.700"/><circle cx="72" cy="69" r="1.700"/></g>
            <path d="M27 58c-3 9 0 17 6 23" fill="none" stroke="${paper}" stroke-width="5"/>`,
        phatthu: `<path d="M50 94C31 94 24 82 26 66 24 50 15 38 17 26c5-5 10-1 12 5l7 20-4-34c3-7 10-6 12 0l5 31 3-37c4-6 11-4 12 3l-2 36 11-26c5-5 11-1 10 5-1 13-8 24-7 37 1 18-9 28-26 28Z" fill="${gold}"/>
            <path d="M36 51c2 6 2 12 1 17M49 48c1 7 1 13 0 19M62 50c-2 6-2 12-1 17" ${line} stroke-width="2.500"/><path d="M42 92c3 5 13 5 16 0" ${line} stroke-width="4"/>`,
        cam: `<path d="M51 25C49 16 54 10 60 8" ${line} stroke-width="4"/><path d="M53 18C63 8 78 11 84 20 74 27 61 27 53 18Z" fill="${leaf}"/><circle cx="50" cy="59" r="34" fill="${orange}"/>
            <path d="M24 60c0 12 6 20 14 24" fill="none" stroke="${paper}" stroke-width="5"/><g fill="${ink}" stroke="none"><circle cx="50" cy="44" r="1.700"/><circle cx="64" cy="53" r="1.700"/><circle cx="56" cy="69" r="1.700"/><circle cx="70" cy="68" r="1.700"/></g>`,
        hong: `<path d="M50 28C22 20 9 38 13 60c4 24 21 32 37 32s33-8 37-32C91 38 78 20 50 28Z" fill="${red}"/><path d="M50 33 30 38c2-9 7-13 13-14L41 12l9 8 10-8-3 12c7 1 11 5 13 14Z" fill="${leaf}"/>
            <path d="M22 57c1 11 5 18 12 23" fill="none" stroke="${pink}" stroke-width="5"/>`,
        mangcau: `<path d="M50 20V7" ${line} stroke-width="5"/><path d="M50 16C31 13 12 31 13 52c1 22 21 41 37 42 16-1 36-20 37-42 1-21-18-39-37-36Z" fill="#83b455"/>
            <path d="M31 24q8 12 19 0 11 12 19 0M17 41q9 13 17 0 9 13 16 0 7 13 16 0 8 13 17 0M16 59q8 12 17 0 9 13 17 0 8 13 17 0 9 12 17 0M27 76q6 10 13 0 5 12 10 0 5 12 10 0 7 10 13 0" ${line} stroke-width="2.600"/>`,
        dua: `<path d="M50 15C27 15 10 35 11 57c1 23 18 36 39 36s38-13 39-36C90 35 73 15 50 15Z" fill="#5c9a48"/><path d="M50 24C37 24 27 16 31 9l19 6 19-6c4 7-6 15-19 15Z" fill="${brown}"/>
            <path d="M33 27c-10 18-9 42 2 60M67 27c10 18 9 42-2 60M50 25v64" ${line} stroke-width="2.500"/>`,
        dudu: `<path d="M49 15V6" ${line} stroke-width="6"/><path d="M49 13C34 14 34 30 26 45 14 67 25 94 50 94s36-27 24-49C66 30 65 12 49 13Z" fill="${orange}"/><path d="M49 13C39 14 36 22 33 31c9 7 24 7 33 0-3-9-7-19-17-18Z" fill="#8bb04a"/>
            <path d="M30 57c-3 11-1 21 7 28" fill="none" stroke="${gold}" stroke-width="5"/><path d="M50 43v42M63 45q8 18 1 36" ${line} stroke-width="2.200"/>`,
        xoai: `<path d="M65 20C65 12 69 8 74 6" ${line} stroke-width="4"/><path d="M66 13c7-9 20-8 26-1-7 8-18 9-26 1Z" fill="${leaf}"/><path d="M68 18C53 13 40 24 28 37 11 55 9 78 25 88c19 11 50 4 60-21 8-20 0-43-17-49Z" fill="${gold}"/>
            <path d="M69 18c11 5 18 16 18 29-8 2-22-9-18-29Z" fill="${red}" opacity=".75" stroke="none"/><path d="M25 59c-6 11-4 19 3 23" fill="none" stroke="${paper}" stroke-width="5"/>`,
        sung: `<path d="M50 5v24M50 17 25 34M50 17l26 16M50 29 40 58M50 29l14 28" ${line} stroke-width="4"/><g fill="#7f9e3f"><circle cx="24" cy="44" r="15"/><circle cx="77" cy="43" r="15"/><circle cx="50" cy="42" r="15"/><circle cx="35" cy="69" r="16"/><circle cx="67" cy="69" r="16"/></g>
            <g fill="${red}"><circle cx="24" cy="54" r="3"/><circle cx="77" cy="53" r="3"/><circle cx="50" cy="52" r="3"/><circle cx="35" cy="80" r="3"/><circle cx="67" cy="80" r="3"/></g>`,
        thom: `<path d="M50 41C40 31 25 30 19 21c12-1 19 3 24 9-3-10-8-17-6-25 9 5 12 12 13 21 1-9 5-16 13-21 2 9-3 15-6 25 5-6 13-10 24-9-6 10-21 10-31 20Z" fill="${leaf}"/>
            <ellipse cx="50" cy="67" rx="25" ry="29" fill="${gold}"/><path d="M29 52l38 38M27 67l25 27M41 41l33 33M71 52 33 90M73 67 48 94M59 41 26 74" ${line} stroke-width="2.200"/>`,
        duahau: `<circle cx="50" cy="55" r="40" fill="#3c8a4f"/><path d="M50 15c-9 12 5 20-1 35s6 25 1 45M31 20c-8 13 2 22-5 35s6 23 3 34M69 20c8 13-2 22 5 35s-6 23-3 34" fill="none" stroke="#174b36" stroke-width="5"/>
            <circle cx="50" cy="55" r="40" ${line}/><path d="M50 15c-1-6 3-9 8-10" ${line} stroke-width="4"/><path d="M50 40 67 57 50 74 33 57Z" fill="${red}"/><path d="M42 57h16M50 49v16" stroke="${gold}" stroke-width="4"/>`,
        thanhlong: `<path d="M50 20C25 22 15 42 18 60c3 21 17 34 32 34s29-13 32-34c3-18-7-38-32-40Z" fill="#d63a6a"/>
            <path d="M50 24 38 5c12 0 15 7 12 19L63 4c4 10-2 17-13 20ZM18 50 6 36c12 0 20 5 21 16ZM82 50l12-14c-12 0-20 5-21 16ZM28 77 11 73c6-9 15-10 22-4ZM72 77l17-4c-6-9-15-10-22-4ZM42 60 34 41c11 1 16 9 14 18ZM60 81l-3-18c10 4 12 12 7 20Z" fill="#79ab49"/>`,
        // Đồ hội xuân
        batlac: `<path d="M9 74h82l-9 15H18Z" fill="${paper}"/><path d="M9 74h82" ${line}/><path d="M16 73C15 42 31 24 50 24s35 18 34 49Z" fill="#3f6f96"/><path d="M39 25c0-9 22-9 22 0" fill="${paper}"/>
            <path d="M18 57q8-9 16 0t16 0 16 0 16 0" fill="none" stroke="${paper}" stroke-width="4"/><g fill="${paper}" stroke="none"><circle cx="35" cy="41" r="3"/><circle cx="50" cy="38" r="3"/><circle cx="65" cy="41" r="3"/></g>`,
        banquan: `<path d="M30 25h40c33 0 33 50 0 50H30C-3 75-3 25 30 25Z" fill="#e3b779"/><path d="M30 25v50M43 25v50M57 25v50M70 25v50M30 50h40" ${line} stroke-width="3"/>
            <ellipse cx="17" cy="50" rx="7" ry="9" fill="${red}"/><ellipse cx="83" cy="50" rx="7" ry="9" fill="${leaf}"/><g fill="${paper}" stroke-width="2"><circle cx="35" cy="37" r="3.500"/><circle cx="39" cy="42" r="3.500"/><circle cx="50" cy="35" r="3.500"/><circle cx="48" cy="42" r="3.500"/><circle cx="64" cy="38" r="3.500"/><circle cx="37" cy="63" r="3.500"/><circle cx="49" cy="60" r="3.500"/><circle cx="52" cy="67" r="3.500"/><circle cx="62" cy="61" r="3.500"/><circle cx="65" cy="68" r="3.500"/></g>`,
        loto: `<path d="M8 20 66 9l12 62-58 12Z" fill="${paper}"/><path d="m27 16 12 63M47 13l12 62M12 41l58-12M16 62l58-12" ${line} stroke-width="2.500"/><path d="m31 38 16-3 4 19-16 3Z" fill="${red}"/><path d="m11 22 15-3 3 17-15 4Z" fill="${gold}"/>
            <circle cx="73" cy="72" r="20" fill="${red}"/><circle cx="73" cy="72" r="13" fill="${paper}"/><path d="m67 68 5-4v16M76 65h7l-4 15" ${line} stroke-width="3"/>`,
        dovui: `<path d="M22 8h56v77c-9-6-18 6-28 0s-19 5-28 0Z" fill="${red}"/><path d="M15 7h70v9H15Z" fill="${brown}"/><path d="M36 41c0-20 29-19 29-2 0 12-14 11-14 23" fill="none" stroke="${gold}" stroke-width="8"/><circle cx="51" cy="74" r="3.500" fill="${gold}" stroke="${gold}"/>`,
        but: `<path d="M12 23h59v66H12Z" fill="${red}"/><path d="M27 79c8-9 13-27 13-41M26 47c5-17 34-17 31-1-2 11-14 13-22 11" fill="none" stroke="${gold}" stroke-width="6"/>
            <path d="m91 5-31 42 9 6 29-43Z" fill="${brown}"/><path d="M60 47c-9 2-12 12-16 23 11-3 23-6 25-17Z" fill="${ink}"/>`,
        neu: `<path d="M35 96C41 65 41 36 34 14 40 2 58 1 64 12" ${line} stroke-width="5"/><path d="M36 16 21 9M36 22 20 21M37 28l-13 5" stroke="${leaf}" stroke-width="5"/>
            <path d="M54 15h23v44H54Z" fill="${red}"/><path d="M60 23h11M60 32h11M60 41h11" stroke="${gold}" stroke-width="4"/><path d="M57 59v10M65 59v13M73 59v10" stroke="${gold}" stroke-width="4"/><path d="M18 96h64" ${line} stroke-width="5"/>
            <path d="M46 83h28v13H46Z" fill="${leaf}"/><path d="M60 83v13M46 89h28" stroke="${gold}" stroke-width="3"/>`,
        phao: `<g fill="none" stroke-width="5"><path d="M50 33V9M50 57v23M38 45H14M62 45h24" stroke="${red}"/><path d="M42 37 26 21M58 37l16-16M42 53 26 69M58 53l16 16" stroke="${orange}"/><path d="M45 34 38 15M55 34l7-19M39 40l-19-8M61 40l19-8M39 50l-19 8M61 50l19 8M45 56l-7 19M55 56l7 19" stroke="${gold}" stroke-width="3"/></g>
            <circle cx="50" cy="45" r="7" fill="${gold}"/><path d="M50 82c-4 5 3 8-1 14" ${line} stroke-width="3"/><g fill="${red}"><circle cx="50" cy="5" r="3"/><circle cx="91" cy="45" r="3"/><circle cx="9" cy="45" r="3"/></g>`,
        // Thẻ đọc theo nhịp
        nhip: `<path d="M17 36v40c0 20 66 20 66 0V36Z" fill="${red}"/><ellipse cx="50" cy="36" rx="33" ry="13" fill="${paper}"/><path d="M17 72c0 20 66 20 66 0" ${line}/><path d="M22 7 47 34M80 5 57 33" stroke="${brown}" stroke-width="6"/><circle cx="49" cy="36" r="4.500" fill="${gold}"/><circle cx="56" cy="35" r="4.500" fill="${gold}"/>
            <path d="M31 57v23M50 60v23M69 57v23" stroke="${gold}" stroke-width="4"/>`,
        banhchung: `<path d="M12 18h76v70H12Z" fill="${leaf}"/><path d="M12 32l25-14M12 88l35-70M88 36 60 88M88 70 70 88M12 60l42-42" stroke="${deep}" stroke-width="3"/><path d="M36 18v70M64 18v70M12 40h76M12 66h76" stroke="${paper}" stroke-width="5"/><path d="M12 18h76v70H12Z" ${line}/>`,
        lixi: `<path d="M22 6h56v88H22Z" fill="${red}"/><path d="M22 6h56c0 38-56 38-56 0Z" fill="#a51b1b"/><circle cx="50" cy="35" r="10" fill="${gold}"/><path d="M50 56c-10 0-14 7-14 13s6 11 14 11 14-5 14-11-4-13-14-13Z" fill="none" stroke="${gold}" stroke-width="4"/><path d="M50 63v11m-6-6h12" stroke="${gold}" stroke-width="4"/>`,
        hoadao: `<g fill="${pink}">${[0, 72, 144, 216, 288].map(a => `<path d="M50 50C30 34 33 10 45 9l5 6 5-6c12 1 15 25-5 41Z" transform="rotate(${a} 50 50)"/>`).join('')}</g><g fill="${gold}">${[36, 108, 180, 252, 324].map(a => `<path d="M50 48V34" transform="rotate(${a} 50 50)"/><circle cx="50" cy="33" r="2.500" transform="rotate(${a} 50 50)"/>`).join('')}</g><circle cx="50" cy="50" r="7" fill="${red}"/>`,
        hoamai: `<g fill="${gold}">${[0, 72, 144, 216, 288].map(a => `<path d="M50 50C27 36 34 8 50 8s23 28 0 42Z" transform="rotate(${a} 50 50)"/>`).join('')}</g><g fill="${red}">${[36, 108, 180, 252, 324].map(a => `<path d="M50 48V35" transform="rotate(${a} 50 50)"/><circle cx="50" cy="34" r="2.500" transform="rotate(${a} 50 50)"/>`).join('')}</g><circle cx="50" cy="50" r="7" fill="${orange}"/>`,
        denlong: `<path d="M50 4v13M50 75v20M42 77v12M58 77v12" ${line} stroke-width="4"/><path d="M36 17h28v8H36Z" fill="${gold}"/><path d="M50 25C24 25 11 36 11 47s13 22 39 22 39-11 39-22-13-22-39-22Z" fill="${red}"/><path d="M36 26c-13 12-13 30 0 42M64 26c13 12 13 30 0 42M50 25v44" ${line} stroke-width="2.600"/><path d="M36 69h28v8H36Z" fill="${gold}"/>`,
        de: `<path d="M34 34C14 29 13 8 31 7c9 0 11 10 4 12M66 34c20-5 21-26 3-27-9 0-11 10-4 12" fill="none" stroke-width="7"/><path d="M31 46 9 44c2 12 11 17 23 13ZM69 46l22-2c-2 12-11 17-23 13Z" fill="${paper}"/><path d="M50 26c-17 0-23 11-20 25l6 24c3 11 25 11 28 0l6-24c3-14-3-25-20-25Z" fill="${paper}"/>
            <path d="M42 82c0 9 5 11 8 15 3-4 8-6 8-15Z" fill="${paper}"/><path d="M41 28c0 9 18 9 18 0" fill="${gold}"/><circle cx="41" cy="51" r="3" fill="${ink}"/><circle cx="59" cy="51" r="3" fill="${ink}"/><path d="M45 67h10l-5 5Zm5 5v4m-7 1q7 5 14 0" ${line} stroke-width="3"/><path d="M34 60h4M62 60h4" stroke="${pink}" stroke-width="6"/>`,
        non: `<path d="M50 15 95 68c-20 14-70 14-90 0Z" fill="#efd696"/><path d="M50 15 95 68c-20 14-70 14-90 0Z" ${line}/><path d="M36 32q14 6 28 0M23 47q27 10 54 0M12 60q38 14 76 0" ${line} stroke-width="2.500"/><path d="M28 74c2 18 18 24 28 21M72 74c-1 13-8 19-16 21" fill="none" stroke="${red}" stroke-width="5"/>`,
        nen: `<path d="M36 42h28v45H36Z" fill="${red}"/><path d="M36 50c5 0 3 13 8 13s2-10 8-10 3 7 7 7 2-7 5-7V42H36Z" fill="${pink}"/><path d="M50 42v-8" ${line}/><path d="M50 4c16 17 11 31 0 31S34 21 50 4Z" fill="${gold}"/><path d="M22 87h56v8H22Z" fill="${gold}"/>`,
        noi: `<path d="M12 42h76v36c0 18-76 18-76 0Z" fill="#6d7f86"/><path d="M8 34h84v10H8Z" fill="#94a6aa"/><path d="M12 54H3v12h9M88 54h9v12h-9" ${line} stroke-width="5"/><path d="M18 34c6-15 58-15 64 0Z" fill="#94a6aa"/><path d="M44 21c0-9 12-9 12 0" fill="${red}"/><path d="M23 56v17" stroke="${paper}" stroke-width="5"/>`,
        la: `<path d="M17 88C2 48 27 10 88 8c5 54-26 86-71 80Z" fill="${leaf}"/><path d="M9 97 71 26M31 72V43M31 72l28 3M48 52V28M48 52l27 2" ${line} stroke-width="3"/>`,
        lon: `<path d="M22 27 14 9c14-1 21 6 23 15ZM78 27l8-18c-14-1-21 6-23 15Z" fill="${red}"/><path d="M50 18c-26 0-40 15-40 36s15 36 40 36 40-15 40-36-14-36-40-36Z" fill="${pink}"/><ellipse cx="50" cy="60" rx="17" ry="13" fill="${red}"/><ellipse cx="44" cy="60" rx="2.500" ry="4" fill="${ink}"/><ellipse cx="56" cy="60" rx="2.500" ry="4" fill="${ink}"/><circle cx="29" cy="45" r="3.500" fill="${ink}"/><circle cx="71" cy="45" r="3.500" fill="${ink}"/><path d="M41 80q9 5 18 0" ${line}/>`,
        lua: `<path d="M53 5c5 20 32 29 31 57-1 19-15 32-34 32S16 81 16 62c0-14 8-20 13-31 6 4 8 9 9 14C48 35 54 22 53 5Z" fill="${red}"/><path d="M51 45c3 11 16 15 15 29-1 9-7 15-16 15s-16-6-16-15c0-12 14-15 17-29Z" fill="${gold}"/>`,
        hatdua: `<path d="M50 8C72 30 82 52 74 74 67 95 33 95 26 74 18 52 28 30 50 8Z" fill="${red}"/><path d="M50 27c-9 13-14 27-11 41" fill="none" stroke="${pink}" stroke-width="6"/>`
    };
    pictures.nguqua = `<g transform="translate(27 1) scale(.46)">${pictures.buoi}</g><g transform="translate(3 27) scale(.44)">${pictures.dudu}</g><g transform="translate(54 27) scale(.44)">${pictures.mangcau}</g><g transform="translate(29 35) scale(.42)">${pictures.cam}</g><path d="M7 70h86C90 85 74 89 62 88l5 9H33l5-9C26 89 10 85 7 70Z" fill="#3f6f96"/><path d="M20 78q7-6 14 0t14 0 14 0 14 0" fill="none" stroke="${paper}" stroke-width="3"/>`;
    const group = name => `<g stroke="${ink}" stroke-width="3.500" stroke-linecap="round" stroke-linejoin="round">${pictures[name]}</g>`;
    const svg = (name, attributes = 'aria-hidden="true"') => `<svg class="hoi-art" viewBox="0 0 100 100" ${attributes}>${group(name)}</svg>`;
    return { svg, group, has: name => name in pictures };
})();

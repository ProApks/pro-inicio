/* Pro Inicio — lógica de la pantalla.
   Habla con Android a través del objeto «Android» (MainActivity.java → Bridge).
   Android responde llamando a PI.onMedia, PI.onLocation, PI.onNet, PI.onApps, PI.onUpdate…
   Todo lo que se ve (botones, tarjetas, mapa, colores) sale de la configuración «cfg», guardada en el aparato. */
(function () {
  'use strict';

  // En el navegador del ordenador (para probar) no existe Android: se usa uno de mentira.
  const A = window.Android || {
    version: () => 'prueba', proApps: () => '{"maps":true,"radio":true,"obd":true,"garaje":false}',
    open: () => true, openComp: () => true, allApps: () => setTimeout(() => PI.onApps([]), 200),
    media: () => {}, refreshMedia: () => {}, mediaPermission: () => {}, locationPermission: () => {},
    get: () => {}, openUrl: () => {}, homeSettings: () => {}, isHome: () => false, net: () => 'wifi',
    phone: () => '', setPhoneApp: () => {}, phoneApp: () => '', playRadio: () => {},
    widgetList: () => setTimeout(() => PI.onWidgets([]), 200),
    radioStation: () => {}, radioStations: () => setTimeout(() => PI.onStations([]), 200), resumeOther: () => {},
    whatsapp: () => true, hasWhatsApp: () => true, navTo: () => true, widgetAdd: () => {}, widgetRemove: () => {}, widgetShow: () => {},
    icon: () => '', has: () => true, card: () => {}, cardPermission: () => {}, cardRetry: () => {},
    freeform: () => false, openWindow: () => false, devSettings: () => {}, diag: () => '{}',
    setPref: () => {}, getPref: (k, d) => d, checkUpdate: () => {}, doUpdate: () => {}
  };

  const $ = (id) => document.getElementById(id);
  const store = {
    get(k, d) { try { const v = localStorage.getItem('pi.' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem('pi.' + k, JSON.stringify(v)); } catch (e) { /* nada */ } }
  };
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  // ---------- Aviso corto ----------
  let toastT = 0;
  function toast(t) {
    const el = $('toast');
    el.textContent = t;
    el.classList.remove('hide');
    clearTimeout(toastT);
    toastT = setTimeout(() => el.classList.add('hide'), 3500);
  }

  // =====================================================================
  //  TEMAS DE COLORES
  // =====================================================================
  function hexA(h, a) {
    const n = parseInt(h.slice(1).length === 3 ? h.slice(1).split('').map((c) => c + c).join('') : h.slice(1), 16);
    return 'rgba(' + (n >> 16 & 255) + ',' + (n >> 8 & 255) + ',' + (n & 255) + ',' + a + ')';
  }
  // [nombre, fondo, tarjeta, tarjeta2, acento, acento2, música(3 colores), apps, tarjeta calle (2), claro?, texto sobre acento, fichas]
  const THEMES = {
    medianoche: ['Medianoche', '#05070d', '#0d1426', '#131d36', '#2f7bff', '#33ccff', ['#3a1f7a', '#19214a', '#0d1430'], '#1a2150', ['#13853f', '#0b6630']],
    carbono:    ['Carbono', '#000000', '#0b0b0d', '#17171b', '#e8e8e8', '#ffffff', ['#2a2a2e', '#141416', '#0b0b0d'], '#18181c', ['#2f2f34', '#18181b'], false, '#111111'],
    grafito:    ['Grafito', '#0c0d10', '#17191e', '#22252c', '#64748b', '#cbd5e1', ['#3b4252', '#22262e', '#14161a'], '#262a33', ['#475569', '#334155']],
    oceano:     ['Océano', '#031018', '#062231', '#0b3245', '#00a6d6', '#4fe3ff', ['#005f7a', '#063246', '#04202e'], '#0a3b52', ['#0b8f8a', '#066a66']],
    hielo:      ['Hielo', '#061018', '#0e1c29', '#16293b', '#7dd3fc', '#e0f2fe', ['#2b5c7d', '#14304a', '#0b1a28'], '#183450', ['#0284c7', '#075985'], false, '#062033'],
    turquesa:   ['Turquesa', '#031212', '#072323', '#0c3333', '#14b8a6', '#5eead4', ['#0f766e', '#0b3535', '#061c1c'], '#0d3a3a', ['#0d9488', '#0f766e']],
    esmeralda:  ['Esmeralda', '#03100a', '#0a2117', '#113223', '#10b981', '#6ee7b7', ['#0f5c3e', '#0c2e21', '#08190f'], '#0f3a28', ['#13853f', '#0b6630']],
    bosque:     ['Bosque', '#070d06', '#121c10', '#1c2a18', '#65a30d', '#bef264', ['#3f5f1a', '#1c2a14', '#10180c'], '#22341a', ['#4d7c0f', '#365314']],
    oro:        ['Oro', '#0d0a03', '#1c1607', '#2a210c', '#eab308', '#fde047', ['#7a5c06', '#3a2c08', '#1a1405'], '#352a0c', ['#ca8a04', '#a16207'], false, '#1a1400'],
    cobre:      ['Cobre', '#0f0805', '#1e120b', '#2d1b10', '#c2703d', '#f0a875', ['#7c3f1d', '#3b1f10', '#1a0e07'], '#3a2214', ['#b45309', '#92400e']],
    atardecer:  ['Atardecer', '#120609', '#22101a', '#321826', '#ff7a45', '#ffc15e', ['#a33b2a', '#4a1830', '#200c16'], '#3b1426', ['#e8590c', '#b3420a']],
    lava:       ['Lava', '#100503', '#1f0c07', '#2e140b', '#ff4500', '#ffa500', ['#8a2a07', '#3d1306', '#1c0904'], '#3a1608', ['#ff4500', '#c2410c']],
    rubi:       ['Rubí', '#12040a', '#220913', '#33101d', '#e11d48', '#fb7185', ['#7f1d3b', '#3a0d1f', '#1e0710'], '#3a0f1f', ['#be123c', '#881337']],
    nissan:     ['Nissan', '#0a0a0a', '#151515', '#222222', '#c3002f', '#ff3355', ['#5c0016', '#2a0a10', '#141414'], '#2a1014', ['#c3002f', '#8a0021']],
    rosa:       ['Rosa', '#12070e', '#22101b', '#321828', '#ec4899', '#f9a8d4', ['#9d174d', '#45122e', '#1f0a16'], '#3f1430', ['#db2777', '#9d174d']],
    violeta:    ['Violeta', '#0a0614', '#160e2a', '#21153d', '#8b5cf6', '#c4b5fd', ['#4c1d95', '#24124a', '#130a28'], '#2a1858', ['#7c3aed', '#5b21b6']],
    neon:       ['Neón', '#05020d', '#0e0820', '#170e33', '#ff2bd6', '#00f0ff', ['#6a00ff', '#25074d', '#0e0820'], '#1f0b45', ['#ff2bd6', '#9d00ff']],
    retro:      ['Retro 80', '#120a1f', '#1f1233', '#2b1a47', '#ff6ec7', '#ffd166', ['#ff6ec7', '#7b2ff7', '#1f1233'], '#3a1d63', ['#f72585', '#7209b7']],
    artico:     ['Ártico (claro)', '#eef2f8', '#ffffff', '#e2e8f2', '#2563eb', '#0ea5e9', ['#dbe6ff', '#eef3ff', '#ffffff'], '#e8eefb', ['#16a34a', '#15803d'], true, '#ffffff', '#8a96b4'],
    arena:      ['Arena (claro)', '#f4efe6', '#fffaf2', '#ece3d4', '#c2410c', '#ea580c', ['#ffe2c6', '#fff3e4', '#fffaf2'], '#f6ead8', ['#15803d', '#166534'], true, '#ffffff', '#a8977c'],
    menta:      ['Menta (claro)', '#ecf7f2', '#ffffff', '#dcefe6', '#059669', '#10b981', ['#c9f0de', '#eafaf2', '#ffffff'], '#e3f5ec', ['#047857', '#065f46'], true, '#ffffff', '#86a99a'],
    lavanda:    ['Lavanda (claro)', '#f2effa', '#ffffff', '#e5dff5', '#7c3aed', '#a78bfa', ['#e4d9ff', '#f4efff', '#ffffff'], '#ece6fb', ['#16a34a', '#15803d'], true, '#ffffff', '#9b91bd']
  };

  function themeVars(key) {
    const t = pal(key) || THEMES.medianoche;
    const [, bg, card, card2, acc, acc2, p, apps, nav, light, accTxt, tile] = t;
    return {
      '--bg': bg, '--card': card, '--card2': card2,
      '--line': light ? 'rgba(0,0,0,.10)' : hexA(acc, 0.18),
      '--txt': light ? '#141a2b' : '#f2f5ff', '--muted': light ? '#5a6580' : '#95a3c4', '--sub': light ? '#33405e' : '#c9d2ee',
      '--acc': acc, '--acc2': acc2, '--accTxt': accTxt || '#ffffff',
      '--rail': 'linear-gradient(180deg, ' + card + ', ' + bg + ')',
      '--railOn': 'linear-gradient(160deg, ' + acc + ', ' + (light ? acc2 : p[2]) + ')', '--glow': hexA(acc, 0.55),
      '--player': 'radial-gradient(130% 120% at 100% 0%, ' + p[0] + ' 0%, ' + p[1] + ' 45%, ' + p[2] + ' 100%)',
      '--apps': 'linear-gradient(160deg, ' + apps + ', ' + p[2] + ' 70%)',
      '--nav': 'linear-gradient(160deg, ' + nav[0] + ', ' + nav[1] + ')',
      '--tile': tile || (light ? '#8a96b4' : '#3a4258'),
      '--overlay': light ? 'rgba(255,255,255,.93)' : hexA(card, 0.92),
      '--speed': light ? '#0f9d58' : '#4ade80', '--live': light ? '#dc2626' : '#ff6b6b',
      '--glass': light ? 'rgba(255,255,255,.62)' : hexA(card, 0.6),
      '--playerGlass': 'linear-gradient(160deg, ' + hexA(p[0], light ? 0.55 : 0.6) + ', ' + hexA(p[2], light ? 0.55 : 0.6) + ')'
    };
  }

  // =====================================================================
  //  SKINS (1.0.23): aspectos completos de un toque — colores + fondo + letra + estilo de tarjetas + forma.
  //  Los fondos son dibujos propios (assets/fondos/sk). Después se puede cambiar cada cosa suelta.
  // =====================================================================
  const SKIN_CATS = { all: 'Todas', motor: '🏁 Motor', nissan: '🔴 Estilo Nissan', tecno: '💾 Tecnología', natu: '🌲 Naturaleza', fiesta: '🎄 Fiestas y estaciones', afic: '⭐ Aficiones', estilo: '✨ Estilos' };
  // id: [categoría, letra, estilo de tarjetas, forma, oscurecer fondo, tarjetas transparentes, colores (como THEMES)]
  const SKINS = {
    circuito:  ['motor', 'anton', 'outline', 'soft', 0.45, true, ['Circuito', '#0e0f12', '#17191d', '#22252b', '#e10600', '#ff5a4f', ['#7a0a06', '#2a1214', '#141518'], '#2a1416', ['#e10600', '#a30400']]],
    rally:     ['motor', 'bitter', 'normal', 'soft', 0.35, true, ['Rally', '#140a05', '#24140b', '#331d10', '#ff7a00', '#ffc15e', ['#8a3b0a', '#3a1a0a', '#1c0d05'], '#3a1f10', ['#d9620f', '#a44a0b'], false, '#1a0a00']],
    gt:        ['motor', 'archivo', 'metal', 'square', 0.3, true, ['Gran Turismo', '#060607', '#121316', '#1c1e22', '#ffd000', '#fff07a', ['#5a4a00', '#1c1a10', '#0e0e10'], '#1d1b12', ['#e0b400', '#a68600'], false, '#111111']],
    clasico:   ['motor', 'crimson', 'paper', 'pill', 0.1, true, ['Garaje clásico', '#efe4cf', '#fff9ee', '#f1e6d1', '#1c8f8a', '#c7322f', ['#bfe7e2', '#f4ece0', '#fff9ee'], '#f3e7d3', ['#c7322f', '#9b2522'], true, '#ffffff', '#9c9078']],
    offroad:   ['motor', 'bitter', 'outline', 'soft', 0.3, true, ['Todoterreno', '#14170c', '#1f2414', '#2a311c', '#9aab45', '#d9d48a', ['#4e5a20', '#262c14', '#14170c'], '#2d3418', ['#6b7a28', '#4b561c'], false, '#141600']],
    estelas:   ['motor', 'dm', 'normal', 'round', 0.3, true, ['Velocidad nocturna', '#04060d', '#0c1222', '#141c33', '#ff2a3d', '#7fd8ff', ['#1b3a6b', '#121a33', '#0a0f1f'], '#141f3d', ['#c81e33', '#8f1424']]],
    rojocromo: ['nissan', 'dm', 'metal', 'soft', 0.2, true, ['Rojo y cromo', '#050505', '#121214', '#1c1c20', '#c3002f', '#ff3355', ['#5c0016', '#1f0a10', '#0c0c0e'], '#1c1014', ['#c3002f', '#8a0021']]],
    cuadro:    ['nissan', 'dm', 'outline', 'round', 0.35, true, ['Cuadro de mandos', '#05070b', '#0c1118', '#141b26', '#3aa0ff', '#e8eef7', ['#1b3a66', '#0e1724', '#070a10'], '#121a28', ['#2b6cb0', '#1e4e8c']]],
    morado:    ['nissan', 'dm', 'metal', 'soft', 0.15, true, ['Morado medianoche', '#0e0619', '#1a0b2e', '#26123f', '#a970ff', '#e0ccff', ['#4a1d7a', '#24103d', '#120621'], '#2a1446', ['#7c3aed', '#5b21b6']]],
    electrico: ['nissan', 'dm', 'neon', 'pill', 0.2, true, ['Eléctrico', '#020a1c', '#06172b', '#0a2238', '#22d3ee', '#a5f3fc', ['#0e5a8a', '#082a44', '#031424'], '#0a2a44', ['#0891b2', '#0e7490'], false, '#00202b']],
    blanco:    ['nissan', 'dm', 'metal', 'soft', 0.2, true, ['Todocamino blanco', '#0b1020', '#141b33', '#1c2544', '#e8edf5', '#c3002f', ['#3a4a80', '#1c2544', '#0b1020'], '#1f2a4d', ['#c3002f', '#8a0021'], false, '#111111']],
    cyber:     ['tecno', 'mono', 'neon', 'square', 0.3, true, ['Cyberpunk', '#0a0218', '#150828', '#20103a', '#ff2bd6', '#00f0ff', ['#6a00ff', '#25074d', '#0e0820'], '#1f0b45', ['#00b8c4', '#007a85']]],
    terminal:  ['tecno', 'mono', 'outline', 'square', 0.45, true, ['Terminal', '#010802', '#06140a', '#0b1f10', '#22c55e', '#86efac', ['#0f5132', '#082a18', '#03100a'], '#0a2414', ['#15803d', '#166534'], false, '#021006']],
    hud:       ['tecno', 'mono', 'outline', 'square', 0.25, true, ['Cabina de avión', '#06090f', '#0d141e', '#152030', '#ffb000', '#ffd36b', ['#5a3d00', '#1a1a14', '#0d141e'], '#1a1d18', ['#c78800', '#8f6200'], false, '#140c00']],
    holo:      ['tecno', 'dm', 'neon', 'soft', 0.2, true, ['Holograma', '#020b18', '#062033', '#0a2e47', '#22d3ee', '#a5f3fc', ['#0e7490', '#08334a', '#031524'], '#0a3350', ['#0891b2', '#0e7490'], false, '#00202b']],
    placa:     ['tecno', 'mono', 'outline', 'square', 0.35, true, ['Placa base', '#03140c', '#08241a', '#0d3124', '#2fbf71', '#e0b64c', ['#1f6b45', '#0e2e20', '#051a10'], '#0f3524', ['#c79a2a', '#8f6c17'], false, '#021006']],
    espacio:   ['tecno', 'dm', 'normal', 'pill', 0.2, true, ['Espacio', '#04030c', '#0e0b22', '#181336', '#a855f7', '#f0abfc', ['#5b21b6', '#26124a', '#0e0b22'], '#221a48', ['#7c3aed', '#5b21b6']]],
    playa:     ['natu', 'dm', 'paper', 'pill', 0.05, true, ['Playa', '#e6f6fb', '#ffffff', '#e3f2f7', '#0891b2', '#f59e0b', ['#bdeaf5', '#e8f7fb', '#ffffff'], '#e5f4f8', ['#0e9f9a', '#0b7d79'], true, '#ffffff', '#8fb3bd']],
    nordico:   ['natu', 'bitter', 'normal', 'round', 0.25, true, ['Bosque nórdico', '#07110d', '#10201a', '#173026', '#5fb58a', '#c8e6c9', ['#2f5446', '#173026', '#0a1814'], '#1a3428', ['#3f8a65', '#2c6a4b'], false, '#04140c']],
    nevada:    ['natu', 'dm', 'normal', 'round', 0.25, true, ['Montaña nevada', '#0c1626', '#16233a', '#1f304d', '#7dd3fc', '#e0f2fe', ['#3f5577', '#1f304d', '#0c1626'], '#243656', ['#2b6cb0', '#1e4e8c'], false, '#062033']],
    desierto:  ['natu', 'crimson', 'normal', 'soft', 0.25, true, ['Desierto', '#1a0c10', '#2a1418', '#3a1d20', '#f7a14a', '#ffd27a', ['#a14a2a', '#4a1f22', '#1f0d10'], '#3f1d1d', ['#c0602a', '#8f451e'], false, '#1a0c00']],
    abismo:    ['natu', 'dm', 'normal', 'pill', 0.2, true, ['Océano profundo', '#020c1a', '#06192e', '#0a2440', '#38bdf8', '#bae6fd', ['#0e5d8a', '#073452', '#020c1a'], '#0b2c4d', ['#0e7fb3', '#0a5f86'], false, '#021626']],
    tormenta:  ['natu', 'archivo', 'outline', 'round', 0.2, true, ['Tormenta', '#06080d', '#10141e', '#181e2c', '#9db8ff', '#e6f0ff', ['#2a3550', '#161c2a', '#0b0f18'], '#1c2436', ['#4a63b3', '#33478a'], false, '#0a1020']],
    navidad:   ['fiesta', 'crimson', 'normal', 'pill', 0.15, true, ['Navidad', '#06170d', '#0d2617', '#13341f', '#e11d2e', '#ffd84a', ['#8f1220', '#2a1a12', '#0d2617'], '#1a2e1c', ['#c81e1e', '#8f1515']]],
    invierno:  ['fiesta', 'dm', 'paper', 'pill', 0, true, ['Invierno', '#e9f3fd', '#ffffff', '#e1eefb', '#2563eb', '#60a5fa', ['#d3e6fb', '#eef5fe', '#ffffff'], '#e6f0fc', ['#1d4ed8', '#1e40af'], true, '#ffffff', '#8ea7c4']],
    halloween: ['fiesta', 'comic', 'outline', 'soft', 0.2, true, ['Halloween', '#0e0517', '#1a0b28', '#26113a', '#ff7a00', '#c084fc', ['#6b21a8', '#2e0f45', '#140620'], '#2a1240', ['#e86a00', '#b34f00'], false, '#170800']],
    primavera: ['fiesta', 'crimson', 'paper', 'pill', 0, true, ['Primavera', '#fff1f6', '#ffffff', '#fde7ef', '#db2777', '#65a30d', ['#fbd3e3', '#fff1f6', '#ffffff'], '#fcebf2', ['#65a30d', '#4d7c0f'], true, '#ffffff', '#b9a0ab']],
    verano:    ['fiesta', 'dm', 'normal', 'pill', 0.15, true, ['Verano tropical', '#170c26', '#241338', '#311b4a', '#ff6f59', '#ffd166', ['#d76d77', '#5a2a5e', '#241338'], '#3a1c4f', ['#ff6f59', '#d94a36'], false, '#200a05']],
    otono:     ['fiesta', 'bitter', 'paper', 'soft', 0.25, true, ['Otoño', '#140904', '#22120a', '#30190e', '#e8590c', '#fab005', ['#9a3412', '#3d1a0c', '#1d0e06'], '#36190d', ['#c2410c', '#9a3412']]],
    lujo:      ['estilo', 'crimson', 'outline', 'square', 0.1, true, ['Lujo', '#070605', '#12100c', '#1c1912', '#d4af37', '#f5e6a8', ['#5a4818', '#1f1a10', '#0e0c08'], '#1f1a10', ['#b8952b', '#8a6f1f'], false, '#141000']],
    minimal:   ['estilo', 'dm', 'paper', 'soft', 0, false, ['Minimalista', '#f4f4f1', '#ffffff', '#ecece7', '#1f1f1f', '#6b6b6b', ['#ededea', '#f7f7f5', '#ffffff'], '#f1f1ee', ['#1f1f1f', '#3a3a3a'], true, '#ffffff', '#a3a39b']],
    madera:    ['estilo', 'bitter', 'paper', 'soft', 0.2, true, ['Madera y cuero', '#140b07', '#24150d', '#321e13', '#d9a35f', '#f3d5a3', ['#6b3f1f', '#2e1a10', '#160c07'], '#33200f', ['#a0662c', '#7a4d20'], false, '#1a0e00']],
    japon:     ['estilo', 'crimson', 'paper', 'soft', 0.15, true, ['Japón', '#111a33', '#1a2547', '#23315a', '#e2324a', '#f9c6d3', ['#7a1022', '#26304f', '#111a33'], '#26335c', ['#c8102e', '#940c22']]],
    synthwave: ['estilo', 'archivo', 'neon', 'soft', 0.15, true, ['Synthwave', '#0d0221', '#1a0638', '#260a4d', '#ff2bd6', '#ffe66d', ['#ff2b91', '#3c096c', '#12002b'], '#2e0a5c', ['#ff6b35', '#d9481b'], false, '#1a0010']],
    arcade:    ['estilo', 'mono', 'pixel', 'square', 0.2, true, ['Arcade', '#08081a', '#12122e', '#1b1b44', '#ffd23b', '#3bc8ff', ['#3b3bff', '#16164d', '#08081a'], '#1d1d5c', ['#ff3b6b', '#c81e4a'], false, '#140f00']],
    comic:     ['estilo', 'comic', 'comic', 'soft', 0.05, false, ['Cómic', '#ffd60a', '#ffffff', '#fff6c2', '#e0261b', '#1d4ed8', ['#ffe066', '#fff4b0', '#ffffff'], '#fff3a8', ['#1d4ed8', '#1e3a8a'], true, '#ffffff', '#8a7a2a']],
    tactico:   ['estilo', 'bitter', 'outline', 'square', 0.35, true, ['Táctico', '#12140a', '#1c2012', '#262c19', '#c2b280', '#e8e2c0', ['#4b5320', '#262c19', '#12140a'], '#2a3019', ['#6b6b3a', '#4b5320'], false, '#141000']],
    acuarela:  ['estilo', 'crimson', 'paper', 'pill', 0, true, ['Acuarela', '#fbf8f3', '#ffffff', '#f6efe6', '#9d5cd6', '#e87aa0', ['#efd9f7', '#f9f0fb', '#ffffff'], '#f6ecf7', ['#5aa889', '#3f8a6c'], true, '#ffffff', '#b5a8bd']],
    estadio:   ['afic', 'archivo', 'normal', 'soft', 0.35, true, ['Estadio', '#061a0b', '#0c2814', '#12361c', '#4ade80', '#f4fff4', ['#166534', '#0c2814', '#061a0b'], '#12361c', ['#16a34a', '#15803d'], false, '#04200c']],
    rojiblanco: ['afic', 'archivo', 'normal', 'soft', 0.35, true, ['Atleti', '#0c0f24', '#161a3a', '#1f2550', '#cb3524', '#ffffff', ['#cb3524', '#3a1a2e', '#161a3a'], '#272e61', ['#cb3524', '#9e2819']]],
    bitcoin:   ['afic', 'mono', 'outline', 'soft', 0.3, true, ['Bitcoin', '#0b0906', '#16120b', '#211a10', '#f7931a', '#ffc46b', ['#8a4f0a', '#2a1d0d', '#120e08'], '#2a1f10', ['#f7931a', '#c46f0c'], false, '#140a00']],
    cafe:      ['estilo', 'crimson', 'paper', 'pill', 0.3, true, ['Café', '#140c08', '#22150e', '#2f1d14', '#c08a5b', '#f3e3cc', ['#6b3f22', '#2b1a12', '#140c08'], '#352216', ['#8a5a34', '#6b4426'], false, '#1a0e00']]
  };
  // Los colores de cada skin funcionan como un tema más (clave «sk_<id>»), sin salir en la lista de temas
  const pal = (key) => THEMES[key] || (key && key.indexOf('sk_') === 0 && SKINS[key.slice(3)] ? SKINS[key.slice(3)][6] : null);
  const FONTS = {
    sys: ['Normal', ''], dm: ['Moderna', '"PI DM"'], anton: ['Carreras', '"PI Anton"', true], archivo: ['Gruesa', '"PI Archivo"', true],
    bitter: ['Robusta', '"PI Bitter"'], crimson: ['Elegante', '"PI Crimson"'], mono: ['Máquina', '"PI Mono"'], comic: ['Cómic', '"PI Comic"']
  };
  const CSTYLES = { normal: 'Normal', outline: 'Borde de color', neon: 'Neón', paper: 'Sombra', metal: 'Metal', pixel: 'Píxel', comic: 'Cómic' };
  const SHAPES = { round: ['Redonda', 'clamp(14px, 2.4vmin, 24px)', '22%', '18px'], soft: ['Suave', 'clamp(8px, 1.3vmin, 12px)', '16%', '10px'],
    square: ['Recta', '3px', '6%', '4px'], pill: ['Muy redonda', 'clamp(22px, 4vmin, 36px)', '50%', '50%'] };
  function applyLook() {
    const r = document.documentElement.style, b = document.body;
    const f = FONTS[cfg.font] || FONTS.sys, sys = '"Roboto", "Segoe UI", system-ui, sans-serif';
    // Las letras «solo para títulos» (Carreras, Gruesa) dejan el resto con la letra normal, que se lee mejor
    r.setProperty('--fontB', f[1] && !f[2] ? f[1] + ', ' + sys : sys);
    r.setProperty('--fontD', f[1] ? f[1] + ', ' + sys : sys);
    b.classList.toggle('fD', !!f[2]);
    Object.keys(CSTYLES).forEach((k) => b.classList.toggle('cs-' + k, cfg.cstyle === k));
    const sh = SHAPES[cfg.shape] || SHAPES.round;
    r.setProperty('--r', sh[1]); r.setProperty('--ai', sh[2]); r.setProperty('--rb', sh[3]);
    // Con una skin, las tarjetas transparentes dejan ver más el dibujo de fondo
    const t = pal(cfg.theme);
    if (cfg.skin && t) {
      const light = !!t[9];
      r.setProperty('--glass', light ? 'rgba(255,255,255,.5)' : hexA(t[2], 0.45));
      r.setProperty('--playerGlass', 'linear-gradient(160deg, ' + hexA(t[6][0], light ? 0.5 : 0.55) + ', ' + hexA(t[6][2], light ? 0.45 : 0.45) + ')');
    }
  }
  function applySkin(id) {
    const s = SKINS[id]; if (!s) return;
    Object.assign(cfg, { skin: id, theme: 'sk_' + id, bg: 'sk_' + id, font: s[1], cstyle: s[2], shape: s[3], bgDim: s[4], glass: s[5] });
  }
  // ---------- Fondos de pantalla (dibujos propios en assets/fondos o una foto del aparato) ----------
  const FONDOS = {
    none: 'Sin fondo', photo: 'Tu foto', carretera: 'Carretera de noche', ciudad: 'Ciudad de noche', montanas: 'Amanecer',
    aurora: 'Aurora', ondas: 'Ondas', rojo: 'Rojo y negro', carbono: 'Fibra de carbono', todocamino: 'Todocamino blanco'
  };
  Object.keys(SKINS).forEach((k) => { FONDOS['sk_' + k] = SKINS[k][6][0]; });
  const bgUrl = (k) => k.indexOf('sk_') === 0 ? 'fondos/sk/' + k.slice(3) + '.svg' : 'fondos/' + k + '.svg';
  let photoUrl = '';
  try { photoUrl = A.bgPath ? A.bgPath() : ''; } catch (e) { photoUrl = ''; }
  function applyBg() {
    const k = cfg.bg || 'none';
    const url = k === 'photo' ? photoUrl : (k !== 'none' && FONDOS[k] ? bgUrl(k) : '');
    $('bg').style.backgroundImage = url ? 'url("' + url + '")' : '';
    document.body.classList.toggle('hasBg', !!url);
    document.body.classList.toggle('glass', !!url && cfg.glass !== false);
    document.documentElement.style.setProperty('--bgDim', String(cfg.bgDim == null ? 0.35 : cfg.bgDim));
  }
  function applyTheme() {
    applyBg();
    const v = themeVars(cfg.theme), r = document.documentElement.style;
    Object.keys(v).forEach((k) => r.setProperty(k, v[k]));
    applyLook();
  }
  const isLightTheme = () => !!(pal(cfg.theme) || [])[9];

  // =====================================================================
  //  APPS PRO, ACCIONES Y CONFIGURACIÓN
  // =====================================================================
  const SVG = {
    maps: '<svg viewBox="0 0 48 48"><path d="M24 5 39 41 24 33 9 41Z" fill="#fff"/></svg>',
    radio: '<svg viewBox="0 0 48 48"><rect x="6" y="16" width="36" height="24" rx="5" fill="#fff"/><circle cx="17" cy="28" r="6" fill="rgba(0,0,0,.25)"/><rect x="27" y="23" width="10" height="3" rx="1.5" fill="rgba(0,0,0,.25)"/><rect x="27" y="29" width="10" height="3" rx="1.5" fill="rgba(0,0,0,.25)"/><path d="M12 15 34 7" stroke="#fff" stroke-width="3" stroke-linecap="round"/></svg>',
    obd: '<svg viewBox="0 0 48 48"><path d="M6 32a18 18 0 0 1 36 0" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"/><path d="M24 32 33 19" stroke="#fff" stroke-width="4" stroke-linecap="round"/><circle cx="24" cy="32" r="4" fill="#fff"/></svg>',
    garaje: '<svg viewBox="0 0 48 48"><path d="M5 20 24 8l19 12v20H5Z" fill="#fff"/><rect x="12" y="24" width="24" height="16" rx="2" fill="rgba(0,0,0,.25)"/><path d="M12 29h24M12 34h24" stroke="#fff" stroke-width="2"/></svg>'
  };
  // Iconos de una sola tinta (barra lateral)
  const MONO = {
    home: 'M12 3 2.5 11h2.8v9.5h5.2v-6h3v6h5.2V11h2.8z',
    nav: 'M21 3 3 10.5l7.6 2.9L13.5 21zm-4.4 4.4-4.2 9.2-1.5-4-4-1.5z',
    radio: 'M9 4v10.6A3.5 3.5 0 1 0 11 18V8h8v6.6a3.5 3.5 0 1 0 2 3.4V4z',
    phone: 'M6.6 10.8a15.2 15.2 0 0 0 6.6 6.6l2.2-2.2a1 1 0 0 1 1-.25 11.4 11.4 0 0 0 3.6.57 1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17 17 0 0 1 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1c0 1.25.2 2.45.57 3.57a1 1 0 0 1-.25 1z',
    apps: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z',
    settings: 'M18.4 13a7.5 7.5 0 0 0 0-2l2.1-1.6-2-3.5-2.5 1a7.6 7.6 0 0 0-1.7-1L14 3.2h-4l-.3 2.7a7.6 7.6 0 0 0-1.7 1l-2.5-1-2 3.5L5.6 11a7.5 7.5 0 0 0 0 2l-2.1 1.6 2 3.5 2.5-1c.5.4 1.1.7 1.7 1l.3 2.7h4l.3-2.7c.6-.3 1.2-.6 1.7-1l2.5 1 2-3.5zM12 15.5a3.5 3.5 0 1 1 0-7 3.5 3.5 0 0 1 0 7z',
    obd: 'M18.9 6a1.5 1.5 0 0 0-1.4-1h-11a1.5 1.5 0 0 0-1.4 1L3 12v8a1 1 0 0 0 1 1h1a1 1 0 0 0 1-1v-1h12v1a1 1 0 0 0 1 1h1a1 1 0 0 0 1-1v-8zM6.5 16a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3zm11 0a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3zM5 11l1.5-4.5h11L19 11z',
    garaje: 'M12 3 2 9v12h3v-9h14v9h3V9zM7 14h10v2H7zm0 3h10v2H7z',
    maps: 'M12 2 20 21 12 16.5 4 21Z',
    add: 'M11 4h2v7h7v2h-7v7h-2v-7H4v-2h7z',
    msg: 'M12 2a10 10 0 0 0-8.7 14.9L2 22l5.2-1.3A10 10 0 1 0 12 2zm-4 8.5h8v2H8zm0-3.5h8v2H8zm0 7h5v2H8z',
    none: 'M5 11h14v2H5z'
  };
  const mono = (k) => '<svg viewBox="0 0 24 24"><path d="' + (MONO[k] || MONO.apps) + '"/></svg>';

  const PRO = {
    maps:   { pkg: 'com.fserrano.promaps', name: 'Pro Maps',   url: 'https://github.com/ProApks/pro-maps/releases/tag/ultima' },
    radio:  { pkg: 'es.proradio.app',      name: 'Pro Radio',  url: 'https://github.com/ProApks/pro-radio/releases/tag/ultima' },
    obd:    { pkg: 'es.proobd.app',        name: 'Pro OBD',    url: 'https://github.com/ProApks/pro-obd/releases/tag/ultima' },
    garaje: { pkg: 'es.progaraje.app',     name: 'Pro Garaje', url: 'https://github.com/ProApks/pro-garaje/releases/tag/ultima' }
  };
  const ACTS = {
    home: 'Inicio', nav: 'Navegar', apps: 'Todas las apps', more: 'Más apps', add: 'Añadir',
    settings: 'Personalizar', phone: 'Teléfono', msg: 'Mensajes', none: 'Vacío'
  };
  const CARDS = { music: 'Música', apps: 'Apps', widget: 'Widget', weather: 'Tiempo', clock: 'Reloj', speed: 'Velocidad', none: 'Nada' };

  const DEFAULT_CFG = () => ({
    theme: 'medianoche',
    nav: { t: 'pro', id: 'maps' },
    map: true, mapMode: 'nav', mapStyle: 'auto', b3d: true, street: true, speed: true, mapBtns: true,
    side: 'right', top: 'music', bottom: 'apps',
    rail: true, railPos: 'top', bg: 'none', bgDim: 0.35, glass: true,
    skin: '', font: 'sys', cstyle: 'normal', shape: 'round',
    railItems: [{ t: 'act', id: 'home' }, { t: 'act', id: 'nav' }, { t: 'pro', id: 'radio' }, { t: 'act', id: 'phone' },
      { t: 'act', id: 'apps' }, { t: 'act', id: 'settings' }, { t: 'pro', id: 'obd' }],
    grid: [{ t: 'pro', id: 'maps' }, { t: 'pro', id: 'radio' }, { t: 'pro', id: 'obd' }, { t: 'pro', id: 'garaje' },
      { t: 'act', id: 'more' }, { t: 'act', id: 'add' }],
    st: { date: true, gps: true, net: true, wx: true },
    // Widget de cada tarjeta (top / bottom): { id, label, pkg }. Es de cada aparato: no se sincroniza.
    widgets: {},
    // Mensajes rápidos por WhatsApp (se sincronizan con el Código Pro: se escriben cómodamente en el móvil)
    quick: { contacts: [], msgs: ['Voy de camino 🚗', 'Llego en 10 minutos', 'Estoy aparcando', 'Voy con retraso, llego en cuanto pueda', 'Estoy aquí 📍 {ubicacion}'] },
    // Rutinas al arrancar (de cada aparato: no se sincronizan)
    routines: []
  });

  let cfg = store.get('cfg', null);
  if (!cfg) {
    cfg = DEFAULT_CFG();
    // Versión anterior: favoritas sueltas y edificios 3D
    const oldFavs = store.get('favs', []);
    if (oldFavs.length) cfg.grid.splice(4, 0, ...oldFavs.map((f) => ({ t: 'app', pkg: f.pkg, cls: f.cls, label: f.label, icon: f.icon })));
    cfg.b3d = store.get('b3d', true);
  } else {
    const d = DEFAULT_CFG();
    Object.keys(d).forEach((k) => { if (cfg[k] === undefined) cfg[k] = d[k]; });
    cfg.st = Object.assign(d.st, cfg.st);
  }
  // Versión 1.0.16: el botón «Mensajes» aparece una vez en la barra (se puede quitar)
  if (!cfg.msgBtn) {
    cfg.msgBtn = true;
    if (!cfg.railItems.some((x) => x.t === 'act' && x.id === 'msg') && cfg.railItems.length < 8) cfg.railItems.push({ t: 'act', id: 'msg' });
  }
  // ---------- Código Pro: móvil ⇄ coche (prosync.js) ----------
  // Se sincronizan el tema, los botones de apps (barra y cuadro) y el navegador elegido.
  // La colocación (mapa, tarjetas, lado…) queda distinta en cada pantalla.
  const SYNC_KEYS = ['theme', 'grid', 'railItems', 'nav', 'quick'];
  // Los iconos NO viajan: son imágenes grandes y llenaban ntfy (error 429). Cada aparato pone los suyos.
  const noIcon = (it) => (it && it.t === 'app') ? { t: 'app', pkg: it.pkg, cls: it.cls, label: it.label } : it;
  const syncPart = () => ({ theme: cfg.theme, grid: cfg.grid.map(noIcon), railItems: cfg.railItems.map(noIcon), nav: noIcon(cfg.nav) });
  function withIcon(it) {
    if (!it || it.t !== 'app' || it.icon) return it;
    const mine = cfg.grid.concat(cfg.railItems, [cfg.nav]).find((x) => x && x.t === 'app' && x.pkg === it.pkg && x.icon);
    let icon = mine ? mine.icon : '';
    if (!icon) { try { icon = A.icon(it.pkg) || ''; } catch (e) { icon = ''; } }
    return Object.assign({}, it, { icon });
  }
  let lastSync = JSON.stringify(syncPart()), fromRemote = false;
  function save() {
    store.set('cfg', cfg);
    const now = JSON.stringify(syncPart());
    if (now !== lastSync) { lastSync = now; if (window.PS && !fromRemote) PS.changed('inicio'); }
  }
  if (cfg.nav && cfg.nav.t === 'app' && cfg.nav.pkg === 'com.fserrano.promaps') cfg.nav = { t: 'pro', id: 'maps' };
  save();

  let installed = {};
  function refreshInstalled() { try { installed = JSON.parse(A.proApps()); } catch (e) { installed = {}; } }

  const labelOf = (it) => !it ? '' : it.t === 'pro' ? PRO[it.id].name : it.t === 'app' ? it.label : (ACTS[it.id] || '');
  const navLabel = () => labelOf(cfg.nav) || 'Pro Maps';

  function initials(s) {
    const w = String(s || 'PR').replace(/[^\p{L}\p{N} ]/gu, ' ').trim().split(/\s+/);
    return ((w[0] || 'P')[0] + ((w[1] || w[0] || 'R')[w[1] ? 0 : 1] || '')).toUpperCase();
  }
  /** Icono en ficha de color (cuadro de apps, elegir). */
  function tileHtml(it) {
    if (it.t === 'pro') return '<div class="ai i-' + it.id + '">' + SVG[it.id] + '</div>';
    if (it.t === 'app') return '<div class="ai i-app">' + (it.icon ? '<img alt="" src="' + esc(it.icon) + '">' : '<span>' + esc(initials(it.label)) + '</span>') + '</div>';
    const k = it.id === 'more' ? 'apps' : it.id === 'nav' ? 'nav' : it.id;
    return '<div class="ai i-act">' + mono(k) + '</div>';
  }
  /** Icono de una tinta (barra lateral). */
  function railHtml(it) {
    if (it.t === 'app') return it.icon ? '<img alt="" src="' + esc(it.icon) + '">' : '<b>' + esc(initials(it.label)) + '</b>';
    if (it.t === 'pro') return mono(it.id);
    return mono(it.id === 'more' ? 'apps' : it.id);
  }

  function openPro(id) {
    const info = PRO[id];
    if (installed[id] && A.open(info.pkg)) return;
    toast('Abriendo la descarga de ' + info.name + '…');
    A.openUrl(info.url);
  }
  function runItem(it) {
    if (!it) return;
    if (it.t === 'pro') return openPro(it.id);
    if (it.t === 'app') { if (!A.openComp(it.pkg, it.cls)) toast(it.label + ' no está instalada'); return; }
    switch (it.id) {
      case 'home': closeSheets(); setFollow(true); break;
      case 'nav': runItem(cfg.nav); break;
      case 'apps': case 'more': pick({ title: 'Todas las apps', acts: false, pros: false }, (x) => runItem(x)); break;
      case 'add': pick({ title: 'Añadir al cuadro de apps', acts: true }, (x) => { addToGrid(x); }); break;
      case 'settings': openSettings(); break;
      case 'phone': if (!A.phone()) choosePhone(true); break;
      case 'msg': openMsgs(); break;
      default: break;
    }
  }
  /** Elegir la app que abre el botón Teléfono (en la Junsun, su app de teléfono Bluetooth). */
  function choosePhone(notFound) {
    if (notFound) toast('No encuentro la app del teléfono: elígela una vez y la recordaré');
    pick({ title: 'App del teléfono', acts: false, pros: false }, (x) => {
      if (x.t !== 'app') return;
      A.setPhoneApp(x.pkg, x.cls || '');
      toast('El botón Teléfono abrirá ' + x.label);
      if (!$('ajustes').classList.contains('hide')) renderOpts();
      A.phone();
    });
  }
  function phoneLabel() {
    const p = A.phoneApp();
    if (!p) return 'Automática (busca la app «Teléfono» o «Bluetooth»)';
    const a = (apps || []).find((x) => x.pkg === p);
    return a ? a.label : p;
  }
  function addToGrid(x) {
    const i = cfg.grid.findIndex((g) => g.t === 'act' && g.id === 'add');
    cfg.grid.splice(i < 0 ? cfg.grid.length : i, 0, x);
    save(); drawGrid();
    toast(labelOf(x) + ' añadida. Mantén pulsado cualquier botón para cambiarlo.');
  }

  // ---------- Mantener pulsado ----------
  function longPress(el, fn) {
    let t = 0, fired = false;
    el.addEventListener('touchstart', () => { fired = false; t = setTimeout(() => { fired = true; fn(); }, 600); }, { passive: true });
    el.addEventListener('touchend', (e) => { clearTimeout(t); if (fired) e.preventDefault(); });
    el.addEventListener('touchmove', () => clearTimeout(t), { passive: true });
    el.addEventListener('contextmenu', (e) => { e.preventDefault(); fired = true; fn(); });
    el.addEventListener('click', (e) => { if (fired) { e.stopImmediatePropagation(); fired = false; } }, true);
  }

  // ---------- Menú de un botón ----------
  function menu(title, options) {
    $('menuTitle').textContent = title;
    const box = $('menuBtns');
    box.innerHTML = '';
    options.concat([['Cancelar', null, 'ghost']]).forEach(([txt, fn, cls]) => {
      const b = document.createElement('button');
      b.className = 'obtn ' + (cls || '');
      b.textContent = txt;
      b.addEventListener('click', () => { $('menu').classList.add('hide'); if (fn) fn(); });
      box.appendChild(b);
    });
    $('menu').classList.remove('hide');
  }
  function listMenu(listName, i, redraw) {
    const list = cfg[listName], it = list[i];
    const where = listName === 'grid' ? 'el cuadro de apps' : 'la barra lateral';
    menu(labelOf(it) || 'Botón', [
      ['🔁  Cambiar este botón', () => pick({ title: 'Cambiar «' + labelOf(it) + '»', acts: true }, (x) => { list[i] = x; save(); redraw(); })],
      ['⬅️  Mover antes', () => { if (i > 0) { [list[i - 1], list[i]] = [list[i], list[i - 1]]; save(); redraw(); } }],
      ['➡️  Mover después', () => { if (i < list.length - 1) { [list[i + 1], list[i]] = [list[i], list[i + 1]]; save(); redraw(); } }],
      ['🗑️  Quitar de ' + where, () => { list.splice(i, 1); save(); redraw(); }, 'red'],
      ['🎨  Personalizar pantalla', openSettings]
    ].concat(it.t === 'act' && it.id === 'phone' ? [['📞  Elegir la app del teléfono', () => choosePhone(false)]] : []));
  }

  // =====================================================================
  //  DIBUJAR LA PANTALLA SEGÚN LA CONFIGURACIÓN
  // =====================================================================
  function drawRail() {
    // Los mismos botones en la barra lateral y arriba (según «Posición de los botones» y la orientación se ve una u otra)
    ['rail', 'topRail'].forEach((id) => {
      const r = $(id);
      r.innerHTML = '';
      cfg.railItems.forEach((it, i) => {
        const b = document.createElement('button');
        b.className = 'rb' + (it.t === 'act' && it.id === 'home' ? ' on' : '');
        b.setAttribute('aria-label', labelOf(it));
        b.innerHTML = railHtml(it);
        b.addEventListener('click', () => runItem(it));
        longPress(b, () => listMenu('railItems', i, drawAll));
        r.appendChild(b);
      });
    });
  }

  function drawGrid() {
    refreshInstalled();
    const g = $('appsGrid');
    g.innerHTML = '';
    cfg.grid.forEach((it, i) => {
      if (it.t === 'app' && !A.has(it.pkg)) return; // desinstalada: no se enseña
      const b = document.createElement('button');
      const off = it.t === 'pro' && !installed[it.id];
      b.className = 'ab' + (off ? ' off' : '');
      b.innerHTML = tileHtml(it) + '<span class="lbl"></span><b class="dl">↓</b>';
      b.querySelector('.lbl').textContent = labelOf(it);
      b.addEventListener('click', () => runItem(it));
      longPress(b, () => listMenu('grid', i, drawGrid));
      g.appendChild(b);
    });
  }

  const CARD_EL = { music: 'player', apps: 'appsCard', weather: 'wxCard', clock: 'clockCard', speed: 'spdBig' };
  const WG_EL = { top: 'wgTop', bottom: 'wgBot' };
  const elOf = (slot) => cfg[slot] === 'widget' ? WG_EL[slot] : CARD_EL[cfg[slot]];
  function drawLayout() {
    const app = $('app'), side = $('side');
    const cards = [cfg.top, cfg.bottom].filter((c) => c && c !== 'none');
    Object.values(CARD_EL).concat(Object.values(WG_EL)).forEach((id) => $(id).classList.add('hide'));
    ['top', 'bottom'].forEach((slot) => {
      const id = elOf(slot);
      if (!id) return;
      const el = $(id); el.classList.remove('hide'); side.appendChild(el);
    });
    drawWidgets();
    side.classList.toggle('one', cards.length === 1);
    app.classList.toggle('noSide', cards.length === 0);
    app.classList.toggle('sideLeft', cfg.side === 'left');
    const top = cfg.rail && cfg.railPos === 'top';
    app.classList.toggle('railTop', top);
    app.classList.toggle('noRail', !cfg.rail || top);
    $('topRail').classList.toggle('hide', !top);
    app.classList.toggle('noMap', !cfg.map);
    $('rail').classList.toggle('hide', !cfg.rail);
    $('mapCard').classList.toggle('hide', !cfg.map);
    const k0 = cardKind(), own = k0 === 'own', ownMap = own || k0 === 'launch';
    $('street').classList.toggle('hide', !cfg.street || !own);
    $('speedCard').classList.toggle('hide', !cfg.speed || !own);
    document.querySelector('.mapbtns').classList.toggle('hide', !cfg.mapBtns || !own);
    drawCardMsg();
    $('fecha').classList.toggle('hide', !cfg.st.date);
    $('stGps').classList.toggle('hide', !cfg.st.gps);
    $('stNet').classList.toggle('hide', !cfg.st.net);
    $('stWeather').classList.toggle('hide', !cfg.st.wx);
    $('cityName').textContent = store.get('city', '') || navLabel();
    $('hint').textContent = 'Navegar con ' + navLabel();
    if (!streetKnown) $('streetSub').textContent = 'Toca para navegar con ' + navLabel();
    if (cfg.map && ownMap) { initMap(); setTimeout(() => { if (map) map.resize(); }, 60); }
    drawNavPanel();
    setTimeout(syncCard, 80);
    setTimeout(syncWidgets, 80);
    if (cards.includes('weather')) loadWeather(false);
  }

  function drawAll() { applyTheme(); drawRail(); drawGrid(); drawLayout(); applyMapStyle(); }

  if (window.PS) PS.register('inicio', {
    get: syncPart,
    apply(d) {
      fromRemote = true;
      if (d && d.quick && !Array.isArray(d.quick.contacts)) delete d.quick;
      if (d && d.theme !== undefined) cfg.theme = d.theme;
      if (d && Array.isArray(d.grid)) cfg.grid = d.grid.map(withIcon);
      if (d && Array.isArray(d.railItems)) cfg.railItems = d.railItems.map(withIcon);
      if (d && d.nav) cfg.nav = withIcon(d.nav);
      save(); fromRemote = false;
      drawAll();
      if (!$('ajustes').classList.contains('hide')) renderOpts();
      toast('📲 Tema y apps actualizados desde el otro aparato');
    }
  });

  // Ajustes siempre a mano: mantener pulsada la hora
  longPress(document.querySelector('.sleft'), openSettings);

  // ---------- Hora y fecha ----------
  const fmtFecha = new Intl.DateTimeFormat('es-ES', { weekday: 'long', day: 'numeric', month: 'long' });
  let lastMin = -1;
  function tick() {
    const d = new Date();
    if (d.getMinutes() !== lastMin) {
      lastMin = d.getMinutes();
      const hh = String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
      const f = fmtFecha.format(d), ff = f.charAt(0).toUpperCase() + f.slice(1);
      $('hora').textContent = hh; $('fecha').textContent = ff;
      $('bigHora').textContent = hh; $('bigFecha').textContent = ff;
    }
  }
  tick();
  setInterval(tick, 1000);

  // ---------- Conexión y GPS (barra de estado) ----------
  const ICON_WIFI = '<svg viewBox="0 0 24 24"><path d="M12 18.5a1.8 1.8 0 1 1 0 3.6 1.8 1.8 0 0 1 0-3.6zM12 13c2 0 3.8.8 5.1 2.1l-1.6 1.6A5 5 0 0 0 12 15.3a5 5 0 0 0-3.5 1.4l-1.6-1.6A7.2 7.2 0 0 1 12 13zm0-4.5c3.2 0 6.2 1.3 8.3 3.4l-1.6 1.6A9.5 9.5 0 0 0 12 10.7c-2.6 0-5 1-6.7 2.8L3.7 12A11.7 11.7 0 0 1 12 8.5zM12 4c4.5 0 8.6 1.8 11.5 4.8l-1.6 1.6A14 14 0 0 0 12 6.3c-3.9 0-7.4 1.6-9.9 4.1L.5 8.8A16.3 16.3 0 0 1 12 4z"/></svg>';
  const ICON_BARS = '<svg viewBox="0 0 24 24"><path d="M3 18h3v4H3zM8 14h3v8H8zM13 10h3v12h-3zM18 5h3v17h-3z"/></svg>';
  const ICON_NONE = '<svg viewBox="0 0 24 24" style="opacity:.35"><path d="M3 18h3v4H3zM8 14h3v8H8zM13 10h3v12h-3zM18 5h3v17h-3z"/></svg>';
  let lastNet = '';
  function updNet() {
    let n = 'nada';
    try { n = A.net(); } catch (e) { /* nada */ }
    if (n === lastNet) return;
    lastNet = n;
    $('stNet').innerHTML = n === 'wifi' ? ICON_WIFI : n === 'movil' ? '<b>4G</b>' + ICON_BARS : n === 'otra' ? ICON_BARS : ICON_NONE;
    if (n !== 'nada' && cfg.map && !mapReady) initMap();
  }
  setInterval(updNet, 5000);
  let lastGps = 0;
  setInterval(() => $('stGps').classList.toggle('off', Date.now() - lastGps > 15000), 3000);

  // ---------- Peticiones web por Android ----------
  let netId = 0;
  const netWait = {};
  function get(url) {
    return new Promise((res, rej) => {
      const id = ++netId;
      netWait[id] = { res, rej };
      if (window.Android) A.get(id, url);
      else fetch(url).then((r) => r.text()).then((t) => PI.onNet(id, true, t)).catch((e) => PI.onNet(id, false, String(e)));
      setTimeout(() => { if (netWait[id]) { delete netWait[id]; rej(new Error('tiempo')); } }, 25000);
    });
  }

  // ---------- Tiempo (Open-Meteo, gratis) ----------
  const WMO = {
    0: ['Despejado', '☀️', '🌙'], 1: ['Casi despejado', '🌤️', '🌙'], 2: ['Algo nuboso', '⛅', '☁️'], 3: ['Nublado', '☁️', '☁️'],
    45: ['Niebla', '🌫️'], 48: ['Niebla', '🌫️'], 51: ['Llovizna', '🌦️'], 53: ['Llovizna', '🌦️'], 55: ['Llovizna', '🌧️'],
    56: ['Llovizna helada', '🌧️'], 57: ['Llovizna helada', '🌧️'], 61: ['Lluvia débil', '🌦️'], 63: ['Lluvia', '🌧️'], 65: ['Lluvia fuerte', '🌧️'],
    66: ['Lluvia helada', '🌧️'], 67: ['Lluvia helada', '🌧️'], 71: ['Nieve débil', '🌨️'], 73: ['Nieve', '🌨️'], 75: ['Nieve fuerte', '❄️'],
    77: ['Granizo fino', '🌨️'], 80: ['Chubascos', '🌦️'], 81: ['Chubascos', '🌧️'], 82: ['Chubascos fuertes', '⛈️'],
    85: ['Chubascos de nieve', '🌨️'], 86: ['Chubascos de nieve', '❄️'], 95: ['Tormenta', '⛈️'], 96: ['Tormenta con granizo', '⛈️'], 99: ['Tormenta con granizo', '⛈️']
  };
  const wIcon = (code, day) => { const k = WMO[code] || ['', '🌡️']; return (!day && k[2]) ? k[2] : k[1]; };
  let loc = store.get('loc', null);
  let lastWeather = 0, weatherLoc = null, isDay = true;

  function showWeather(w) {
    if (!w) return;
    isDay = w.day !== false;
    const k = WMO[w.code] || ['', '🌡️'];
    $('wIcon').textContent = wIcon(w.code, w.day);
    $('wTemp').textContent = Math.round(w.temp) + '°C';
    $('stWeather').title = [w.city, k[0]].filter(Boolean).join(' · ');
    if (w.city) $('cityName').textContent = w.city;
    $('wxIcon').textContent = wIcon(w.code, w.day);
    $('wxTemp').textContent = Math.round(w.temp) + '°';
    $('wxDesc').textContent = [w.city, k[0], w.max != null ? Math.round(w.max) + '° / ' + Math.round(w.min) + '°' : ''].filter(Boolean).join(' · ');
    $('wxHours').innerHTML = (w.hours || []).map((h) => '<div><span>' + h.h + '</span><em>' + wIcon(h.code, h.day) + '</em><b>' + Math.round(h.t) + '°</b></div>').join('');
    applyMapStyle();
  }

  async function loadWeather(force) {
    if (!loc) return;
    if (!force && Date.now() - lastWeather < 15 * 60 * 1000) return;
    lastWeather = Date.now();
    weatherLoc = { lat: loc.lat, lon: loc.lon };
    try {
      const u = 'https://api.open-meteo.com/v1/forecast?latitude=' + loc.lat.toFixed(3) + '&longitude=' + loc.lon.toFixed(3) +
        '&current=temperature_2m,weather_code,is_day&hourly=temperature_2m,weather_code,is_day&daily=temperature_2m_max,temperature_2m_min&forecast_days=2&timezone=auto';
      const j = JSON.parse(await get(u));
      const w = { temp: j.current.temperature_2m, code: j.current.weather_code, day: j.current.is_day === 1, city: store.get('city', ''),
        max: j.daily ? j.daily.temperature_2m_max[0] : null, min: j.daily ? j.daily.temperature_2m_min[0] : null, hours: [] };
      if (j.hourly && j.hourly.time) {
        let i0 = j.hourly.time.findIndex((t) => t > j.current.time);
        if (i0 < 0) i0 = 0;
        for (let i = i0; i < i0 + 5 && i < j.hourly.time.length; i++) {
          w.hours.push({ h: j.hourly.time[i].slice(11, 13) + 'h', t: j.hourly.temperature_2m[i], code: j.hourly.weather_code[i], day: j.hourly.is_day[i] === 1 });
        }
      }
      const cityKey = loc.lat.toFixed(2) + ',' + loc.lon.toFixed(2);
      if (store.get('cityKey', '') !== cityKey) {
        try {
          const c = JSON.parse(await get('https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=' + loc.lat + '&longitude=' + loc.lon + '&localityLanguage=es'));
          w.city = c.city || c.locality || c.principalSubdivision || '';
          store.set('city', w.city); store.set('cityKey', cityKey);
        } catch (e) { /* sin nombre */ }
      }
      store.set('weather', w);
      showWeather(w);
    } catch (e) {
      lastWeather = Date.now() - 13 * 60 * 1000; // reintenta en 2 min
    }
  }
  setInterval(() => loadWeather(false), 60 * 1000);

  // =====================================================================
  //  MAPA EN DIRECTO (MapLibre + OpenFreeMap, los mismos estilos que Pro Maps)
  // =====================================================================
  const STYLE = { dark: 'https://tiles.openfreemap.org/styles/dark', light: 'https://tiles.openfreemap.org/styles/liberty', soft: 'https://tiles.openfreemap.org/styles/positron' };
  let map = null, meMarker = null, mapReady = false, mapLoading = false, follow = true, heading = 0, speed = -1, vecSrc = null;
  let curStyle = '', darkOk = true, streetKnown = false;

  function wantedStyle() {
    if (cfg.mapStyle === 'dark') return darkOk ? 'dark' : 'light';
    if (cfg.mapStyle === 'light' || cfg.mapStyle === 'soft') return cfg.mapStyle;
    // Automático: oscuro de noche o con un tema oscuro; claro de día con un tema claro
    return (!isDay || !isLightTheme()) && darkOk ? 'dark' : 'light';
  }
  function applyMapStyle() {
    if (!map || !mapReady) return;
    const k = wantedStyle();
    if (k === curStyle) return;
    curStyle = k;
    map.setStyle(STYLE[k], { diff: false });
  }

  function loadScript(src) {
    return new Promise((res, rej) => { const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = rej; document.head.appendChild(s); });
  }
  function loadCss(href) { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = href; document.head.appendChild(l); }

  async function initMap() {
    if (mapReady || mapLoading || !cfg.map) return;
    mapLoading = true;
    if (!window.maplibregl) {
      const libs = [['https://unpkg.com/maplibre-gl@4.7.1/dist/maplibre-gl.js', 'https://unpkg.com/maplibre-gl@4.7.1/dist/maplibre-gl.css'],
        ['https://cdn.jsdelivr.net/npm/maplibre-gl@4.7.1/dist/maplibre-gl.js', 'https://cdn.jsdelivr.net/npm/maplibre-gl@4.7.1/dist/maplibre-gl.css']];
      for (const [js, css] of libs) {
        try { loadCss(css); await loadScript(js); break; } catch (e) { /* siguiente */ }
      }
    }
    if (!window.maplibregl) { $('mapOff').classList.remove('hide'); mapLoading = false; return; }
    try { const r = await fetch(STYLE.dark, { cache: 'no-store' }); darkOk = r.ok; } catch (e) { darkOk = false; }
    curStyle = wantedStyle();
    const start = loc ? [loc.lon, loc.lat] : [-3.8249, 40.3459]; // Alcorcón por defecto
    try {
      map = new maplibregl.Map({ container: 'map', style: STYLE[curStyle], center: start, zoom: 16.3, pitch: 55, maxPitch: 70,
        attributionControl: false, fadeDuration: 0, dragRotate: false, pitchWithRotate: false });
    } catch (e) { $('mapOff').classList.remove('hide'); mapLoading = false; return; }
    const el = document.createElement('div');
    el.className = 'me';
    el.innerHTML = '<svg viewBox="0 0 24 24"><path d="M12 2 20 21 12 16.5 4 21Z"/></svg>';
    meMarker = new maplibregl.Marker({ element: el, rotationAlignment: 'map', pitchAlignment: 'map' }).setLngLat(start).addTo(map);
    map.on('style.load', add3d);
    map.on('load', () => {
      setTimeout(padMap, 100);
      mapReady = true; mapLoading = false;
      $('mapOff').classList.add('hide');
      if (loc) moveMap(true);
      applyMapStyle();
    });
    map.on('error', () => { /* trozos del mapa que fallan: se ignoran */ });
    map.on('dragstart', () => setFollow(false));
    map.on('zoomstart', (e) => { if (e.originalEvent) setFollow(false); });
  }

  /** Edificios en 3D (como Pro Maps): colores según el estilo, por debajo de los nombres. */
  function add3d() {
    const st = map.getStyle();
    vecSrc = Object.keys(st.sources || {}).find((k) => st.sources[k].type === 'vector');
    (st.layers || []).filter((l) => l.type === 'fill-extrusion').forEach((l) => map.removeLayer(l.id));
    if (!vecSrc) return;
    const dark = curStyle === 'dark';
    const firstSymbol = ((map.getStyle().layers || []).find((l) => l.type === 'symbol') || {}).id;
    const h = ['coalesce', ['get', 'render_height'], ['get', 'height'], 6];
    map.addLayer({ id: 'b3d', type: 'fill-extrusion', source: vecSrc, 'source-layer': 'building', minzoom: 14.5,
      filter: ['!', ['to-boolean', ['get', 'hide_3d']]], layout: { visibility: cfg.b3d ? 'visible' : 'none' },
      paint: { 'fill-extrusion-color': ['interpolate', ['linear'], h, 0, dark ? '#46557a' : '#e4ddd0', 20, dark ? '#55668f' : '#d8cfbf', 60, dark ? '#6b7fab' : '#c9bea9'],
        'fill-extrusion-height': ['interpolate', ['linear'], ['zoom'], 14.5, 0, 15.2, h],
        'fill-extrusion-base': ['coalesce', ['get', 'render_min_height'], 0], 'fill-extrusion-opacity': 0.92 } }, firstSymbol);
  }

  function setFollow(on) {
    follow = on;
    $('locate').classList.toggle('on', on);
    if (on && map && loc) moveMap(true);
  }
  function moveMap(jump) {
    if (!map || !loc) return;
    const h = map.getContainer().clientHeight;
    const bearing = speed > 8 ? heading : map.getBearing();
    map.easeTo({ center: [loc.lon, loc.lat], bearing, pitch: 55, padding: { top: h * 0.32, bottom: 0, left: 0, right: 0 },
      duration: jump ? 600 : 950, easing: (t) => t });
  }

  $('zIn').addEventListener('click', () => { if (map) map.zoomIn(); });
  $('zOut').addEventListener('click', () => { if (map) map.zoomOut(); });
  $('locate').addEventListener('click', () => { setFollow(true); if (map) map.easeTo({ zoom: 16.3 }); });
  $('street').addEventListener('click', () => runItem(cfg.nav));
  $('speedCard').addEventListener('click', () => runItem(cfg.nav));
  longPress($('mapCard'), () => menu('Mapa', [
    ['🧭  Elegir navegador (ahora: ' + navLabel() + ')', chooseNav],
    [cfg.mapMode === 'own' ? '🗺️  Ver el navegador de verdad en la tarjeta' : '🗺️  Usar el mapa de Pro Inicio',
      () => { cfg.mapMode = cfg.mapMode === 'own' ? 'nav' : 'own'; save(); cardState = ''; drawLayout(); }],
    ['🎨  Personalizar pantalla', openSettings]
  ]));
  function chooseNav() {
    pick({ title: 'Navegador de la tarjeta del mapa', acts: false }, (x) => {
      cfg.nav = isProMaps(x) ? { t: 'pro', id: 'maps' } : x; cfg.navWin = false; extFailed = ''; save(); cardState = ''; winOpenedOnce = false; drawLayout();
      if (!$('ajustes').classList.contains('hide')) renderOpts();
      toast('Navegador: ' + labelOf(x));
    });
  }

  // Calle en la que estás: la calle con nombre más cercana (datos del propio mapa, sin internet extra)
  function findStreet() {
    if (!mapReady || !loc || !vecSrc || !cfg.map) return;
    let feats;
    try { feats = map.querySourceFeatures(vecSrc, { sourceLayer: 'transportation_name' }); } catch (e) { return; }
    const kx = 111320 * Math.cos(loc.lat * Math.PI / 180), ky = 110540;
    let best = null, bestD = 35; // metros
    const segDist = (a, b) => {
      const ax = (a[0] - loc.lon) * kx, ay = (a[1] - loc.lat) * ky, bx = (b[0] - loc.lon) * kx, by = (b[1] - loc.lat) * ky;
      const dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy;
      let t = l2 ? -(ax * dx + ay * dy) / l2 : 0;
      t = Math.max(0, Math.min(1, t));
      return Math.hypot(ax + t * dx, ay + t * dy);
    };
    for (const f of feats) {
      const name = f.properties['name:es'] || f.properties.name;
      if (!name) continue;
      const g = f.geometry, lines = g.type === 'LineString' ? [g.coordinates] : g.type === 'MultiLineString' ? g.coordinates : [];
      for (const ln of lines) for (let i = 1; i < ln.length; i++) {
        const d = segDist(ln[i - 1], ln[i]);
        if (d < bestD) { bestD = d; best = { name, ref: f.properties.ref || '' }; }
      }
    }
    streetKnown = !!best;
    if (best) {
      $('streetName').textContent = best.name;
      $('streetSub').textContent = (best.ref ? best.ref + ' · ' : '') + 'Toca para navegar con ' + navLabel();
      $('spdBigSt').textContent = best.name;
    } else {
      $('streetName').textContent = '¿A dónde vamos?';
      $('streetSub').textContent = 'Toca para navegar con ' + navLabel();
    }
  }
  setInterval(findStreet, 3000);

  // =====================================================================
  //  TARJETA DEL MAPA CON EL NAVEGADOR DE VERDAD
  //  · Pro Maps: se dibuja encajada en la tarjeta (modo tarjeta de Pro Maps 3.11+)
  //  · Otro navegador: se abre en una «ventana libre» del tamaño de la tarjeta (si la pantalla lo permite)
  // =====================================================================
  // Pro Maps cuenta como Pro Maps aunque se haya elegido desde «Todas las apps»
  const isProMaps = (it) => !!it && ((it.t === 'pro' && it.id === 'maps') || (it.t === 'app' && it.pkg === PRO.maps.pkg));
  // Otro navegador (Horizon Nav, Waze, Google Maps…):
  //  · 'ext'    → sabe ponerse en la tarjeta (protocolo abierto «es.proinicio.app.CARD», como Pro Maps)
  //  · 'window' → ventana libre, solo si la pantalla la permite y se ha pedido
  //  · 'launch' → mapa de Pro Inicio + panel para buscar y mandar el destino a ese navegador (lo normal)
  const extCache = {};
  let extFailed = '';
  function extOk() {
    const p = navPkg();
    if (!p || extFailed === p) return false;
    if (!(p in extCache)) { try { extCache[p] = !!A.cardSupport(p); } catch (e) { extCache[p] = false; } }
    return extCache[p];
  }
  function cardKind() {
    if (!cfg.map || cfg.mapMode === 'own') return 'own';
    if (isProMaps(cfg.nav)) return 'promaps';
    if (extOk()) return 'ext';
    if (cfg.navWin && A.freeform()) return 'window';
    return 'launch';
  }
  const isHorizon = () => /^com\.headunit\.nav\./.test(navPkg() || '');
  const navPkg = () => cfg.nav.t === 'pro' ? PRO[cfg.nav.id].pkg : cfg.nav.pkg;
  const navCls = () => cfg.nav.t === 'app' ? (cfg.nav.cls || '') : '';
  let cardState = '';
  let cardShownAt = 0, cardRetries = 0, cardWatch = 0;
  let winOpenedOnce = false;

  function cardButtons(list) {
    const box = $('cmBtns');
    box.innerHTML = '';
    list.forEach(([txt, fn, cls]) => {
      const b = document.createElement('button');
      b.className = 'obtn ' + (cls || '');
      b.textContent = txt;
      b.addEventListener('click', fn);
      box.appendChild(b);
    });
  }
  function cardMsg(title, text, buttons) {
    $('cmIcon').innerHTML = tileHtml(cfg.nav);
    $('cmTitle').textContent = title;
    $('cmText').textContent = text || '';
    cardButtons(buttons || []);
  }
  function drawCardMsg() {
    const k = cardKind();
    $('cardMsg').classList.toggle('hide', k === 'own' || k === 'launch');
    if (k === 'own' || k === 'launch') return;
    const ownMap = ['Usar el mapa de Pro Inicio', () => { cfg.mapMode = 'own'; save(); drawLayout(); }, 'ghost'];
    if (k === 'promaps') {
      if (cardState === 'noperm') {
        cardMsg('Falta un permiso de Pro Maps',
          'Para verse dentro de esta tarjeta, Pro Maps necesita «Mostrar sobre otras apps».\n1) Toca «Dar permiso».  2) Busca Pro Maps y activa el interruptor.  3) Vuelve atrás.',
          [['Dar permiso', () => A.cardPermission()], ownMap]);
      } else if (cardState === 'old') {
        cardMsg('Actualiza Pro Maps', 'Hace falta Pro Maps 3.11 o más nueva. Ábrela: te avisará de la versión nueva. Luego vuelve aquí.',
          [['Abrir Pro Maps', () => openPro('maps')], ['Reintentar', () => { cardState = ''; drawCardMsg(); A.cardRetry(); }, 'ghost']]);
      } else if (cardState === 'missing') {
        cardMsg('Pro Maps no está instalada', 'Descárgala e instálala; después aparecerá aquí.', [['Descargar Pro Maps', () => openPro('maps')], ownMap]);
      } else if (cardState === 'error') {
        cardMsg('No se pudo abrir Pro Maps', '', [['Reintentar', () => { cardState = ''; drawCardMsg(); A.cardRetry(); }], ownMap]);
      } else {
        cardMsg('Abriendo Pro Maps…', 'Pro Maps aparecerá aquí en unos segundos.', []);
      }
      return;
    }
    const name = navLabel();
    const launchBtn = ['Usar el panel de ' + name, () => { cfg.navWin = false; extFailed = navPkg(); save(); cardState = ''; drawLayout(); }, 'ghost'];
    if (k === 'ext') {
      if (cardState === 'noperm') {
        cardMsg('Falta un permiso de ' + name,
          'Para verse dentro de esta tarjeta, ' + name + ' necesita «Mostrar sobre otras apps».\n1) Toca «Dar permiso».  2) Activa el interruptor.  3) Vuelve atrás.',
          [['Dar permiso', () => A.cardPermissionFor(navPkg())], launchBtn]);
      } else if (cardState === 'error' || cardState === 'noext') {
        cardMsg('No se pudo poner ' + name + ' en la tarjeta', 'Ábrela una vez, espera a que cargue y vuelve a Pro Inicio.',
          [['Reintentar', () => { cardState = ''; drawCardMsg(); A.cardRetry(); }], ['Abrir ' + name, () => runItem(cfg.nav), 'ghost'], launchBtn]);
      } else {
        cardMsg('Abriendo ' + name + '…', name + ' aparecerá aquí en unos segundos.', []);
      }
      return;
    }
    // Otro navegador: ventana libre
    let dg = {};
    try { dg = JSON.parse(A.diag()); } catch (e) { /* versión antigua */ }
    const info = dg.sdk ? '\n\nEsta pantalla: Android ' + androidName(dg.sdk) + ' por dentro · ventanas libres: ' + (dg.freeform ? 'activadas' : 'NO activadas') +
      ' · redimensionar: ' + (dg.resizable ? 'sí' : 'no') : '';
    if (!A.freeform()) {
      cardMsg(name + ' en la tarjeta',
        'Tu pantalla tiene que permitir «ventanas libres» (solo una vez):\n1) Ajustes > Información > toca 7 veces «Número de compilación».\n2) Ajustes > Sistema > Opciones de desarrollador > activa «Habilitar ventanas de formato libre» y «Forzar el redimensionamiento de las actividades».\n3) Reinicia la pantalla.' + info,
        [['Abrir opciones de desarrollador', () => A.devSettings()], ['Abrir ' + name, () => runItem(cfg.nav), 'ghost'], launchBtn]);
      return;
    }
    if (cardState === 'winfull') {
      cardMsg(name + ' se abrió a pantalla completa',
        'Esta pantalla no deja abrir otras apps en ventana. Prueba esto:\n1) Ajustes > Sistema > Opciones de desarrollador: activa «Habilitar ventanas de formato libre» y «Forzar el redimensionamiento de las actividades».\n2) Reinicia y vuelve a probar.\nSi sigue igual, tu pantalla no lo permite: usa Pro Maps, que sí va dentro de la tarjeta.' + info,
        [['Probar otra vez', () => { cardState = ''; openNavWindow(); }], ['Opciones de desarrollador', () => A.devSettings(), 'ghost'], launchBtn]);
      return;
    }
    cardMsg(name, 'Se abre en una ventana encima de esta tarjeta. Puedes usarla con normalidad.' + info,
      [['Abrir ' + name + ' aquí', openNavWindow], launchBtn]);
    if (!winOpenedOnce) { winOpenedOnce = true; setTimeout(openNavWindow, 1500); }
  }
  function androidName(sdk) {
    const m = { 23: '6', 24: '7', 25: '7.1', 26: '8', 27: '8.1', 28: '9', 29: '10', 30: '11', 31: '12', 32: '12L', 33: '13', 34: '14', 35: '15', 36: '16', 37: '17' };
    return m[sdk] || ('SDK ' + sdk);
  }
  function openNavWindow() {
    syncCard(true);
    setTimeout(() => {
      if (!A.has(navPkg())) { toast(navLabel() + ' no está instalada'); return; }
      if (!A.openWindow(navPkg(), navCls())) toast('No se pudo abrir ' + navLabel() + ' en la tarjeta');
    }, 150);
  }


  // =====================================================================
  //  PANEL DEL NAVEGADOR (Horizon Nav, Waze, Google Maps…)
  //  Android no deja meter la pantalla de otra app en la tarjeta. Así que la tarjeta enseña el mapa de Pro Inicio
  //  y este panel: buscas aquí y el destino se abre en tu navegador (enlaces geo:, que entienden todos).
  // =====================================================================
  let npStop = false;
  const NP_QUICK = [['⛽', 'Gasolinera', 'gasolinera'], ['🅿️', 'Aparcar', 'parking'], ['🔌', 'Cargador', 'cargador eléctrico'], ['🍽️', 'Comer', 'restaurante']];
  function drawNavPanel() {
    const show = cardKind() === 'launch';
    $('navPanel').classList.toggle('hide', !show);
    if (!show) return;
    $('npIcon').innerHTML = tileHtml(cfg.nav);
    $('npName').textContent = navLabel();
    $('npQ').placeholder = '¿A dónde vamos?';
    $('npWin').classList.toggle('hide', !A.freeform());
    const box = $('npChips'); box.innerHTML = '';
    const chip = (ico, txt, fn, lp, cls) => {
      const b = document.createElement('button'); b.className = 'npchip ' + (cls || '');
      b.innerHTML = '<i></i><span></span>'; b.querySelector('i').textContent = ico; b.querySelector('span').textContent = txt;
      b.addEventListener('click', fn); if (lp) longPress(b, lp); box.appendChild(b);
    };
    const pl = cfg.navPlaces || {};
    [['home', '🏠', 'Casa'], ['work', '💼', 'Trabajo']].forEach(([k, ico, txt]) => {
      const p = pl[k];
      chip(ico, p ? txt : txt + ' +', () => p ? navGo(p) : setNavPlace(k, txt), () => setNavPlace(k, txt), p ? '' : 'empty');
    });
    // Horizon Nav: «Parada» hace que el próximo destino se añada como parada si ya vas en ruta
    if (isHorizon()) chip('➕', 'Parada', () => { npStop = !npStop; drawNavPanel(); toast(npStop ? 'El próximo destino se añade como parada' : 'Parada quitada'); }, null, npStop ? 'on' : '');
    NP_QUICK.forEach(([ico, txt, q]) => chip(ico, txt, () => navGo({ q, name: txt })));
    (cfg.navRecent || []).slice(0, 5).forEach((p, i) => chip('🕘', p.name, () => navGo(p), () => menu(p.name, [
      ['🧭  Ir', () => navGo(p)],
      ['🗑️  Quitar de recientes', () => { cfg.navRecent.splice(i, 1); save(); drawNavPanel(); }]
    ])));
    setTimeout(padMap, 50);
  }
  function padMap() {
    if (!map) return;
    const on = cardKind() === 'launch', h = on ? $('navPanel').offsetHeight + 12 : 0;
    try { map.setPadding({ top: 0, left: 0, right: 0, bottom: h }); } catch (e) { /* mapa de pruebas */ }
  }
  function setNavPlace(k, txt) {
    pickPlace((p) => { cfg.navPlaces = cfg.navPlaces || {}; cfg.navPlaces[k] = { name: txt, lat: p.lat, lon: p.lon }; save(); drawNavPanel(); toast(txt + ' guardado'); });
  }
  /** Manda el destino al navegador: unas coordenadas abren la ruta; un texto abre su buscador ya escrito. */
  function navGo(p) {
    const stop = isHorizon() && npStop;
    let uri;
    if (p.lat != null) uri = 'geo:0,0?q=' + p.lat + ',' + p.lon + '(' + encodeURIComponent((p.name || '').replace(/[()]/g, '')) + ')';
    else uri = 'geo:0,0?q=' + encodeURIComponent(p.q);
    if (stop) uri += '&intent=add_a_stop';
    if (p.q && !NP_QUICK.some((x) => x[2] === p.q) || p.lat != null && p.name !== 'Casa' && p.name !== 'Trabajo') {
      const r = (cfg.navRecent || []).filter((x) => x.name !== p.name);
      r.unshift(p); cfg.navRecent = r.slice(0, 8); save();
    }
    let ok = false;
    try { ok = A.navUri(navPkg(), uri); } catch (e) { ok = false; }
    if (!ok) { toast('No se pudo abrir ' + navLabel()); return; }
    $('npQ').value = ''; npStop = false;
    setTimeout(drawNavPanel, 400);
  }
  function npSearch() {
    const q = $('npQ').value.trim();
    if (q.length < 2) { toast('Escribe un sitio, una dirección o una calle'); $('npQ').focus(); return; }
    $('npQ').blur(); navGo({ q, name: q });
  }
  $('npGo').addEventListener('click', npSearch);
  $('npQ').addEventListener('keydown', (e) => { if (e.key === 'Enter') npSearch(); });
  $('npOpen').addEventListener('click', () => runItem(cfg.nav));
  $('npWin').addEventListener('click', () => { cfg.navWin = true; save(); winOpenedOnce = false; cardState = ''; drawLayout(); });

  let lastCardKey = '';
  /** Le dice a Android dónde está la tarjeta y qué debe ir dentro. */
  function syncCard(force) {
    const k = cardKind();
    const hid = overlayOpen() || document.hidden;
    let mode = k === 'promaps' ? (hid ? 'none' : 'promaps') : k === 'ext' ? (hid ? 'none' : 'ext:' + navPkg()) : k === 'window' ? 'window' : 'none';
    const el = $('mapCard'), r = el.getBoundingClientRect(), d = window.devicePixelRatio || 1;
    if (r.width < 40 || r.height < 40 || el.classList.contains('hide')) mode = 'none';
    const rad = Math.round((parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0) * d);
    const v = [Math.round(r.left * d), Math.round(r.top * d), Math.round(r.width * d), Math.round(r.height * d), rad];
    const key = mode + v.join(',');
    if (!force && key === lastCardKey) return;
    lastCardKey = key;
    try { A.card(mode, v[0], v[1], v[2], v[3], v[4]); } catch (e) { /* versión sin tarjeta */ }
  }
  setInterval(syncCard, 700);
  window.addEventListener('resize', () => setTimeout(syncCard, 120));

  // =====================================================================
  //  MÚSICA (Pro Radio)
  // =====================================================================
  let media = { perm: true, has: false };
  function renderMedia() {
    const m = media, pl = $('player');
    pl.classList.toggle('ext', !!m.ext && !(m.has && m.playing));
    if (m.ext && !(m.has && m.playing)) {
      // Suena (o sonó la última) otra app: Deezer, YouTube… Los botones van a esa app
      const on = !!m.extPlaying;
      pl.classList.toggle('playing', on);
      $('icPlay').classList.toggle('hide', on);
      $('icPause').classList.toggle('hide', !on);
      $('pTitle').textContent = on ? 'Música de otra app' : 'Música de otra app (en pausa)';
      $('pSub').textContent = 'Deezer, YouTube…';
      $('lLeft').textContent = on ? 'SONANDO' : 'EN PAUSA';
      $('lRight').textContent = 'Toca aquí para Pro Radio';
      setArt('', '♪');
      return;
    }
    const playing = !!(m.has && m.playing);
    pl.classList.toggle('playing', playing);
    $('icPlay').classList.toggle('hide', playing);
    $('icPause').classList.toggle('hide', !playing);
    if (!m.has) {
      $('pTitle').textContent = m.radio === false ? 'Pro Radio no está instalada' : 'Sin sonar';
      $('pSub').textContent = m.radio === false ? 'Toca aquí para descargarla' : 'Pro Radio';
      $('lLeft').textContent = 'PRO RADIO';
      $('lRight').textContent = m.radio === false ? '' : 'Toca ▶ para la última emisora';
      setArt('', 'PR');
      return;
    }
    const title = m.title || m.album || 'Pro Radio';
    let sub = m.artist || '';
    if (m.album && m.album !== title && m.album !== sub) sub = sub ? sub + ' · ' + m.album : m.album;
    $('pTitle').textContent = title;
    $('pSub').textContent = sub || 'Pro Radio';
    $('lLeft').textContent = playing ? 'EN DIRECTO' : 'PRO RADIO';
    $('lRight').textContent = m.buffering ? 'Conectando…' : playing ? (m.album || '') : 'En pausa';
    setArt(m.art, initials(m.album || m.title || m.app));
  }
  let artNow = null;
  function setArt(src, txt) {
    const key = src || ('t:' + txt);
    if (key === artNow) return;
    artNow = key;
    const box = $('pArt');
    box.innerHTML = '';
    if (src) { const i = new Image(); i.onerror = () => { artNow = null; setArt('', txt); }; i.src = src; box.appendChild(i); }
    else { const s = document.createElement('span'); s.textContent = txt; box.appendChild(s); }
  }
  $('bPlay').addEventListener('click', () => {
    A.media('toggle');
    if (media.ext && !(media.has && media.playing)) { media.extPlaying = !media.extPlaying; renderMedia(); return; }
    if (media.has) { media.playing = !media.playing; renderMedia(); }
    else toast('Poniendo la última emisora de Pro Radio…');
  });
  $('bPrev').addEventListener('click', () => A.media('prev'));
  $('bNext').addEventListener('click', () => A.media('next'));
  $('pTap').addEventListener('click', () => {
    if (media.ext && !(media.has && media.playing)) { toast('Cambiando a Pro Radio…'); A.playRadio(); return; }
    openPro('radio');
  });
  $('wxCard').addEventListener('click', () => loadWeather(true));
  $('spdBig').addEventListener('click', () => runItem(cfg.nav));

  // Mantener pulsada una tarjeta: cambiarla por otra
  ['player', 'appsCard', 'wxCard', 'clockCard', 'spdBig'].forEach((id) => {
    const type = Object.keys(CARD_EL).find((k) => CARD_EL[k] === id);
    const handler = () => {
      const slot = cfg.top === type ? 'top' : 'bottom';
      menu('Tarjeta: ' + CARDS[type], Object.keys(CARDS).filter((c) => c !== type).map((c) => [
        'Cambiar por: ' + CARDS[c], () => { cfg[slot] = c; save(); drawLayout(); }
      ]).concat([['🎨  Personalizar pantalla', openSettings]]));
    };
    if (id === 'appsCard') {
      // En el cuadro de apps, mantener pulsado un botón cambia ese botón; el hueco vacío cambia la tarjeta
      $(id).addEventListener('contextmenu', (e) => { if (e.target === $(id) || e.target === $('appsGrid')) { e.preventDefault(); handler(); } });
    } else {
      longPress($(id), handler);
    }
  });

  // =====================================================================
  //  WIDGETS DE ANDROID EN LAS TARJETAS
  //  El widget de verdad lo dibuja Android encima del hueco de la tarjeta (MainActivity → showWidget).
  //  Aquí solo se dibuja el hueco, el aviso «Elige un widget» y se le dice a Android dónde está.
  // =====================================================================
  const SLOT_NAME = { top: 'de arriba', bottom: 'de abajo' };
  function drawWidgets() {
    ['top', 'bottom'].forEach((slot) => {
      const el = $(WG_EL[slot]), w = cfg.widgets[slot];
      el.querySelector('.wgph').innerHTML = w && w.id
        ? '<div class="wgload">Cargando ' + esc(w.label || 'widget') + '…</div>'
        : '<div class="wgicon">' + mono('apps') + '</div><b>Elige un widget</b><small>Deezer, calendario, el tiempo…</small><span class="obtn">Elegir widget</span>';
    });
  }
  ['top', 'bottom'].forEach((slot) => {
    const el = $(WG_EL[slot]);
    el.addEventListener('click', () => { if (!(cfg.widgets[slot] && cfg.widgets[slot].id)) pickWidget(slot); });
    longPress(el, () => widgetMenu(slot));
  });
  function widgetMenu(slot) {
    const w = cfg.widgets[slot];
    menu('Tarjeta ' + SLOT_NAME[slot] + ': ' + (w && w.label ? w.label : 'Widget'), [
      ['🔁  Cambiar el widget', () => pickWidget(slot)],
      ['🗑️  Quitar el widget', () => { A.widgetRemove(slot); delete cfg.widgets[slot]; save(); drawWidgets(); syncWidgets(true); }, 'red']
      ['🧩  Cambiar la tarjeta por otra', () => menu('Tarjeta ' + SLOT_NAME[slot], Object.keys(CARDS).filter((c) => c !== 'widget')
        .map((c) => ['Cambiar por: ' + CARDS[c], () => { cfg[slot] = c; save(); drawLayout(); }]))],
      ['🎨  Personalizar pantalla', openSettings]
    ]);
  }

  let widgetsList = null, wgSlot = 'top';
  function pickWidget(slot) {
    wgSlot = slot;
    widgetsList = null;
    pick({ title: 'Widget para la tarjeta ' + SLOT_NAME[slot], widgets: true }, (x) => {
      toast('Poniendo ' + x.label + '…');
      A.widgetAdd(slot, x.prov);
    });
    A.widgetList();
  }

  const overlayOpen = () => !!document.querySelector('.sheet:not(.hide), .modal:not(.hide), #rtBanner:not(.hide)');
  let wgKeys = {};
  /** Le dice a Android dónde está cada widget y si se ve (se esconde con los paneles abiertos). */
  function syncWidgets(force) {
    const d = window.devicePixelRatio || 1, hidden = overlayOpen() || document.hidden;
    ['top', 'bottom'].forEach((slot) => {
      const w = cfg.widgets[slot], el = $(WG_EL[slot]);
      const on = cfg[slot] === 'widget' && w && w.id && !el.classList.contains('hide');
      const r = el.getBoundingClientRect();
      const rad = Math.round((parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0) * d);
      const v = [Math.round(r.left * d), Math.round(r.top * d), Math.round(r.width * d), Math.round(r.height * d), rad];
      const vis = !!on && !hidden && r.width > 20 && r.height > 20;
      const key = (w && w.id || 0) + ':' + v.join(',') + ':' + vis;
      if (!force && wgKeys[slot] === key) return;
      wgKeys[slot] = key;
      try { A.widgetShow(slot, (w && w.id) || 0, v[0], v[1], v[2], v[3], v[4], vis); } catch (e) { /* versión sin widgets */ }
    });
  }
  setInterval(syncWidgets, 700);
  window.addEventListener('resize', () => setTimeout(syncWidgets, 120));
  // Al abrir o cerrar un panel o un menú, el widget se esconde o vuelve al momento (si no, taparía el panel)
  new MutationObserver(() => syncWidgets()).observe(document.body, { subtree: true, attributes: true, attributeFilter: ['class'] });

  // =====================================================================
  //  ELEGIR (acciones, apps Pro, todas las apps)
  // =====================================================================
  let apps = null, pickCb = null, pickOpts = {};
  function closeSheets() { document.querySelectorAll('.sheet').forEach((s) => s.classList.add('hide')); }
  document.querySelectorAll('[data-close]').forEach((b) => b.addEventListener('click', () => $(b.dataset.close).classList.add('hide')));

  function pick(opts, cb) {
    pickOpts = Object.assign({ acts: true, pros: true }, opts);
    pickCb = cb;
    $('pickTitle').textContent = opts.title || 'Elegir';
    $('buscar').value = '';
    $('buscar').placeholder = opts.widgets ? 'Buscar widget…' : 'Buscar app…';
    $('picker').classList.remove('hide');
    if (!apps && !opts.widgets) A.allApps();
    drawPick();
  }
  $('buscar').addEventListener('input', drawPick);

  function pickBtn(it, label) {
    const b = document.createElement('button');
    b.className = 'appbtn';
    b.innerHTML = tileHtml(it) + '<span class="l"></span>';
    b.querySelector('.l').textContent = label || labelOf(it);
    b.addEventListener('click', () => {
      $('picker').classList.add('hide');
      const cb = pickCb; pickCb = null;
      if (cb) cb(it);
    });
    return b;
  }
  function drawPick() {
    const box = $('pickList'), q = $('buscar').value.trim().toLowerCase();
    box.innerHTML = '';
    if (pickOpts.widgets) return drawWidgetPick(box, q);
    const section = (title, items) => {
      if (!items.length) return;
      const h = document.createElement('h3'); h.textContent = title; box.appendChild(h);
      const g = document.createElement('div'); g.className = 'appgrid';
      items.forEach((x) => g.appendChild(pickBtn(x)));
      box.appendChild(g);
    };
    const match = (it) => !q || labelOf(it).toLowerCase().includes(q);
    if (pickOpts.acts) section('Botones especiales', Object.keys(ACTS).filter((k) => k !== 'more').map((id) => ({ t: 'act', id })).filter(match));
    if (pickOpts.pros) section('Apps Pro', Object.keys(PRO).map((id) => ({ t: 'pro', id })).filter(match));
    const h = document.createElement('h3'); h.textContent = 'Todas las apps'; box.appendChild(h);
    if (!apps) { const e = document.createElement('div'); e.className = 'empty'; e.textContent = 'Cargando apps…'; box.appendChild(e); return; }
    const list = apps.filter((a) => !q || a.label.toLowerCase().includes(q));
    const g = document.createElement('div'); g.className = 'appgrid';
    list.forEach((a) => g.appendChild(pickBtn({ t: 'app', pkg: a.pkg, cls: a.cls, label: a.label, icon: a.icon })));
    if (!list.length) g.innerHTML = '<div class="empty">No hay apps con ese nombre</div>';
    box.appendChild(g);
  }

  /** Lista de widgets, agrupados por app, con su dibujo de muestra. */
  function drawWidgetPick(box, q) {
    if (!widgetsList) { box.innerHTML = '<div class="empty">Buscando widgets…</div>'; return; }
    const list = widgetsList.filter((w) => !q || (w.label + ' ' + w.app).toLowerCase().includes(q));
    if (!list.length) { box.innerHTML = '<div class="empty">' + (widgetsList.length ? 'No hay widgets con ese nombre' : 'No hay widgets instalados') + '</div>'; return; }
    const tip = document.createElement('div'); tip.className = 'muted wtip';
    tip.textContent = 'La primera vez Android pregunta si Pro Inicio puede crear widgets: marca «Permitir siempre» y toca Crear.';
    box.appendChild(tip);
    let curApp = null, grid = null;
    list.forEach((w) => {
      if (w.app !== curApp) {
        curApp = w.app;
        const h = document.createElement('h3');
        h.innerHTML = (w.icon ? '<img alt="" src="' + esc(w.icon) + '">' : '') + '<span></span>';
        h.querySelector('span').textContent = w.app;
        h.className = 'wapp';
        box.appendChild(h);
        grid = document.createElement('div'); grid.className = 'wgrid'; box.appendChild(grid);
      }
      const b = document.createElement('button');
      b.className = 'wbtn';
      b.innerHTML = '<div class="wprev">' + (w.preview ? '<img alt="" src="' + esc(w.preview) + '">' : (w.icon ? '<img class="ico" alt="" src="' + esc(w.icon) + '">' : '')) + '</div><b></b><small></small>';
      b.querySelector('b').textContent = w.label;
      b.querySelector('small').textContent = w.w && w.h ? Math.max(1, Math.round((w.w + 30) / 70)) + ' × ' + Math.max(1, Math.round((w.h + 30) / 70)) : '';
      b.addEventListener('click', () => {
        $('picker').classList.add('hide');
        const cb = pickCb; pickCb = null;
        if (cb) cb(w);
      });
      grid.appendChild(b);
    });
  }

  // =====================================================================
  //  FORMULARIO PEQUEÑO (escribir nombres, teléfonos, mensajes…)
  // =====================================================================
  function form(title, fields, onSave, onDelete) {
    $('formTitle').textContent = title;
    const box = $('formFields');
    box.innerHTML = '';
    fields.forEach((f) => {
      const l = document.createElement('label'); l.className = 'ffield';
      l.innerHTML = '<span></span><input>';
      l.querySelector('span').textContent = f.label;
      const i = l.querySelector('input');
      i.type = f.type || 'text'; i.value = f.value || ''; i.placeholder = f.ph || ''; i.dataset.k = f.key;
      if (f.type === 'tel') i.inputMode = 'tel';
      box.appendChild(l);
    });
    const btns = $('formBtns');
    btns.innerHTML = '';
    const mk = (t, cls, fn) => { const b = document.createElement('button'); b.className = 'obtn ' + cls; b.textContent = t; b.addEventListener('click', fn); btns.appendChild(b); };
    if (onDelete) mk('Borrar', 'red', () => { $('form').classList.add('hide'); onDelete(); });
    mk('Cancelar', 'ghost', () => $('form').classList.add('hide'));
    mk('Guardar', '', () => {
      const v = {};
      box.querySelectorAll('input').forEach((i) => { v[i.dataset.k] = i.value.trim(); });
      if (onSave(v) !== false) $('form').classList.add('hide');
    });
    $('form').classList.remove('hide');
    setTimeout(() => { const i = box.querySelector('input'); if (i) i.focus(); }, 150);
  }

  // =====================================================================
  //  MENSAJES RÁPIDOS POR WHATSAPP
  //  Abre WhatsApp con el mensaje escrito para el contacto: solo queda tocar Enviar
  //  (WhatsApp no deja que otra app envíe sola).
  // =====================================================================
  function normPhone(p) {
    let d = String(p || '').replace(/[^0-9+]/g, '');
    if (d.startsWith('+')) d = d.slice(1);
    else if (d.startsWith('00')) d = d.slice(2);
    else if (d.length === 9 && /^[6789]/.test(d)) d = '34' + d; // número español sin prefijo
    return d;
  }
  const LOC_RX = /\{ubicacion\}/gi;
  const hasLoc = (t) => /\{ubicacion\}/i.test(t);
  function fillMsg(t) {
    const where = loc ? 'https://maps.google.com/?q=' + loc.lat.toFixed(5) + ',' + loc.lon.toFixed(5) : '';
    return String(t).replace(LOC_RX, where).trim();
  }
  function editContact(i) {
    const c = i == null ? { name: '', phone: '' } : cfg.quick.contacts[i];
    form(i == null ? 'Nuevo contacto' : 'Contacto', [
      { key: 'name', label: 'Nombre', value: c.name, ph: 'Ej.: Casa, Ana, Trabajo' },
      { key: 'phone', label: 'Número de WhatsApp', value: c.phone, type: 'tel', ph: 'Ej.: 600 123 456' }
    ], (v) => {
      if (!v.name || normPhone(v.phone).length < 8) { toast('Escribe el nombre y el número'); return false; }
      const n = { name: v.name, phone: v.phone };
      if (i == null) cfg.quick.contacts.push(n); else cfg.quick.contacts[i] = n;
      save(); refreshQuick();
    }, i == null ? null : () => { cfg.quick.contacts.splice(i, 1); save(); refreshQuick(); });
  }
  function editMsg(i) {
    form(i == null ? 'Nuevo mensaje' : 'Mensaje', [
      { key: 'text', label: 'Texto (escribe {ubicacion} para mandar dónde estás)', value: i == null ? '' : cfg.quick.msgs[i], ph: 'Ej.: Llego en 5 minutos' }
    ], (v) => {
      if (!v.text) return false;
      if (i == null) cfg.quick.msgs.push(v.text); else cfg.quick.msgs[i] = v.text;
      save(); refreshQuick();
    }, i == null ? null : () => { cfg.quick.msgs.splice(i, 1); save(); refreshQuick(); });
  }
  function refreshQuick() {
    if (!$('msgs').classList.contains('hide')) drawMsgs();
    if (!$('ajustes').classList.contains('hide')) renderOpts();
  }
  let msgTo = store.get('msgTo', 0);
  function openMsgs() { closeSheets(); drawMsgs(); $('msgs').classList.remove('hide'); }
  function drawMsgs() {
    const box = $('msgList');
    box.innerHTML = '';
    const q = cfg.quick, cs = q.contacts;
    if (!A.hasWhatsApp()) {
      const w = document.createElement('div'); w.className = 'warn';
      w.textContent = 'WhatsApp no está instalado en esta pantalla. Instálalo y vincúlalo a tu cuenta (⋮ → Vincular a una cuenta existente).';
      box.appendChild(w);
    }
    const h1 = document.createElement('h3'); h1.textContent = 'Para'; box.appendChild(h1);
    const row = document.createElement('div'); row.className = 'crow';
    if (msgTo >= cs.length) msgTo = 0;
    cs.forEach((c, i) => {
      const b = document.createElement('button');
      b.className = 'cchip' + (i === msgTo ? ' on' : '');
      b.innerHTML = '<i></i><span></span>';
      b.querySelector('i').textContent = initials(c.name);
      b.querySelector('span').textContent = c.name;
      b.addEventListener('click', () => { msgTo = i; store.set('msgTo', i); drawMsgs(); });
      longPress(b, () => editContact(i));
      row.appendChild(b);
    });
    const add = document.createElement('button'); add.className = 'cchip add';
    add.innerHTML = '<i>+</i><span>Añadir</span>';
    add.addEventListener('click', () => editContact(null));
    row.appendChild(add);
    box.appendChild(row);
    const h2 = document.createElement('h3'); h2.textContent = 'Mensaje (toca uno para abrir WhatsApp)'; box.appendChild(h2);
    const g = document.createElement('div'); g.className = 'mgrid';
    q.msgs.forEach((m, i) => {
      const b = document.createElement('button'); b.className = 'mbtn';
      b.textContent = m.replace(LOC_RX, '').trim() + (hasLoc(m) ? ' (+ tu ubicación)' : '');
      b.addEventListener('click', () => sendQuick(m));
      longPress(b, () => editMsg(i));
      g.appendChild(b);
    });
    const am = document.createElement('button'); am.className = 'mbtn add'; am.textContent = '+ Nuevo mensaje';
    am.addEventListener('click', () => editMsg(null));
    g.appendChild(am);
    box.appendChild(g);
    const tip = document.createElement('div'); tip.className = 'muted wtip';
    tip.textContent = 'Se abre WhatsApp con el texto ya escrito: solo toca Enviar. Mantén pulsado un contacto o un mensaje para cambiarlo.';
    box.appendChild(tip);
  }
  function sendQuick(m) {
    const c = cfg.quick.contacts[msgTo];
    if (!c) { toast('Primero añade un contacto'); editContact(null); return; }
    if (hasLoc(m) && !loc) toast('Aún no sé dónde estás: el mensaje va sin ubicación');
    if (A.whatsapp(normPhone(c.phone), fillMsg(m))) { $('msgs').classList.add('hide'); toast('Toca Enviar en WhatsApp'); }
    else toast('No encuentro WhatsApp en esta pantalla');
  }

  // =====================================================================
  //  RUTINAS AL ARRANCAR
  //  Al encender el coche (o al encender la pantalla tras 10 min apagada) se hace la primera rutina
  //  que coincida con el día y la hora. Antes sale un aviso de 5 s para poder cancelarla.
  // =====================================================================
  const DAYS = [[1, 'L'], [2, 'M'], [3, 'X'], [4, 'J'], [5, 'V'], [6, 'S'], [0, 'D']];
  const hm = (t) => { const m = String(t || '').match(/(\d{1,2}):(\d{2})/); return m ? (+m[1]) * 60 + (+m[2]) : 0; };
  function daysText(d) {
    const ds = (d || []).slice().sort();
    if (ds.length === 7) return 'Todos los días';
    if (ds.join() === '1,2,3,4,5') return 'De lunes a viernes';
    if (ds.join() === '0,6') return 'Fines de semana';
    return DAYS.filter(([n]) => ds.includes(n)).map(([, l]) => l).join(' ') || 'Ningún día';
  }
  function actText(a) {
    switch (a.t) {
      case 'radio': return '📻 Pro Radio (última emisora)';
      case 'station': return '📻 Pro Radio: ' + (a.name || 'memoria');
      case 'other': return '🎵 Seguir con la última música (Deezer, YouTube…)';
      case 'app': return '📱 Abrir ' + labelOf(a.item);
      case 'nav': return '🧭 Ir a ' + (a.name || 'un sitio');
      default: return '';
    }
  }
  function routineSummary(r) {
    return daysText(r.days) + ' · ' + (r.allDay ? 'todo el día' : r.from + '–' + r.to) + ' · ' + (r.actions.length ? r.actions.map(actText).join(', ') : 'sin acciones');
  }
  function matches(r, d) {
    if (!r.on || !r.actions.length || !(r.days || []).includes(d.getDay())) return false;
    if (r.allDay) return true;
    const n = d.getHours() * 60 + d.getMinutes(), a = hm(r.from), b = hm(r.to);
    return a <= b ? (n >= a && n < b) : (n >= a || n < b); // si «desde» es mayor que «hasta», cruza la medianoche
  }
  let rtTimer = 0, rtCount = 0;
  function startRoutine(r, now) {
    clearInterval(rtTimer);
    if (now) { $('rtBanner').classList.add('hide'); runRoutine(r); return; }
    rtCount = 5;
    const show = () => { $('rtText').textContent = '🚗 Rutina «' + r.name + '» en ' + rtCount + ' s'; $('rtSub').textContent = r.actions.map(actText).join(' · '); };
    show();
    $('rtBanner').classList.remove('hide');
    $('rtCancel').onclick = () => { clearInterval(rtTimer); $('rtBanner').classList.add('hide'); toast('Rutina cancelada'); };
    $('rtNow').onclick = () => startRoutine(r, true);
    rtTimer = setInterval(() => {
      rtCount--;
      if (rtCount <= 0) { clearInterval(rtTimer); $('rtBanner').classList.add('hide'); runRoutine(r); } else show();
    }, 1000);
  }
  function runRoutine(r) {
    const music = r.actions.filter((a) => a.t === 'radio' || a.t === 'station' || a.t === 'other');
    const opens = r.actions.filter((a) => a.t === 'app' || a.t === 'nav');
    music.forEach((a) => {
      if (a.t === 'radio') A.playRadio();
      else if (a.t === 'station') A.radioStation(a.id);
      else A.resumeOther();
    });
    // La app o el destino, un poco después (para que la música ya esté arrancando)
    opens.forEach((a, i) => setTimeout(() => {
      if (a.t === 'app') runItem(a.item);
      else if (!A.navTo(navPkg(), a.lat, a.lon, a.name)) toast('No se pudo abrir el navegador');
    }, (music.length ? 1800 : 300) + i * 1500));
    toast('🚗 ' + r.name);
  }
  function onStart() {
    const d = new Date(), r = cfg.routines.find((x) => matches(x, d));
    if (!r) return;
    if (Date.now() - store.get('rtLast', 0) < 10 * 60 * 1000) return;
    store.set('rtLast', Date.now());
    closeSheets();
    startRoutine(r, false);
  }

  // ---------- Editor de una rutina ----------
  let rtEdit = null, rtIndex = -1, stationsCb = null;
  function editRoutine(i) {
    rtIndex = i == null ? -1 : i;
    rtEdit = i == null ? { name: 'Ir al trabajo', on: true, days: [1, 2, 3, 4, 5], from: '07:00', to: '10:00', allDay: false, actions: [] }
      : JSON.parse(JSON.stringify(cfg.routines[i]));
    drawRoutine();
    $('rutina').classList.remove('hide');
  }
  function drawRoutine() {
    const r = rtEdit, o = $('rtOpts');
    o.innerHTML = '';
    const sec = (t) => { const h = document.createElement('h3'); h.textContent = t; o.appendChild(h); };
    sec('Nombre');
    const nm = document.createElement('input'); nm.className = 'tin'; nm.value = r.name; nm.maxLength = 40;
    nm.addEventListener('input', () => { r.name = nm.value; });
    o.appendChild(nm);
    sec('Días');
    const dd = document.createElement('div'); dd.className = 'seg days';
    DAYS.forEach(([n, l]) => {
      const b = document.createElement('button'); b.textContent = l; b.className = r.days.includes(n) ? 'on' : '';
      b.addEventListener('click', () => { r.days = r.days.includes(n) ? r.days.filter((x) => x !== n) : r.days.concat([n]); drawRoutine(); });
      dd.appendChild(b);
    });
    o.appendChild(dd);
    sec('Horario');
    const hr = document.createElement('div'); hr.className = 'hrow';
    hr.innerHTML = '<label>Desde <input type="time" class="tin"></label><label>Hasta <input type="time" class="tin"></label><button class="obtn ghost"></button>';
    const [f, t] = hr.querySelectorAll('input');
    f.value = r.from; t.value = r.to;
    f.disabled = t.disabled = r.allDay;
    f.addEventListener('change', () => { r.from = f.value || '00:00'; });
    t.addEventListener('change', () => { r.to = t.value || '23:59'; });
    const ad = hr.querySelector('button');
    ad.textContent = r.allDay ? '✔ Todo el día' : 'Todo el día';
    if (r.allDay) ad.classList.remove('ghost');
    ad.addEventListener('click', () => { r.allDay = !r.allDay; drawRoutine(); });
    o.appendChild(hr);
    sec('Qué hacer al arrancar');
    if (!r.actions.length) { const e = document.createElement('div'); e.className = 'muted'; e.style.padding = '4px'; e.textContent = 'Aún no hay acciones: añade una.'; o.appendChild(e); }
    r.actions.forEach((a, i) => {
      const d = document.createElement('div'); d.className = 'opt';
      d.innerHTML = '<div><b></b></div><button class="obtn ghost">Quitar</button>';
      d.querySelector('b').textContent = (i + 1) + '. ' + actText(a);
      d.querySelector('button').addEventListener('click', () => { r.actions.splice(i, 1); drawRoutine(); });
      o.appendChild(d);
    });
    const addB = document.createElement('button'); addB.className = 'obtn addact'; addB.textContent = '+ Añadir acción';
    addB.addEventListener('click', addAction);
    o.appendChild(addB);
    const tip = document.createElement('div'); tip.className = 'muted wtip';
    tip.textContent = 'Una acción de música y una de abrir (app o sitio). La música arranca primero. Si hay varias rutinas, se hace la primera que coincida con el día y la hora.';
    o.appendChild(tip);
    $('rtDel').classList.toggle('hide', rtIndex < 0);
  }
  function addAction() {
    const r = rtEdit;
    const setMusic = (a) => { r.actions = r.actions.filter((x) => !['radio', 'station', 'other'].includes(x.t)); r.actions.unshift(a); drawRoutine(); };
    const setOpen = (a) => { r.actions = r.actions.filter((x) => !['app', 'nav'].includes(x.t)); r.actions.push(a); drawRoutine(); };
    menu('Añadir acción', [
      ['📻  Pro Radio: la última emisora', () => setMusic({ t: 'radio' })],
      ['📻  Pro Radio: una memoria', () => {
        stationsCb = (l) => {
          if (!l.length) { toast('No veo tus memorias: abre Pro Radio una vez y vuelve a probar'); return; }
          menu('Memoria de Pro Radio', l.map((x) => [x.name, () => setMusic({ t: 'station', id: x.id, name: x.name })]));
        };
        toast('Buscando tus memorias…'); A.radioStations();
      }],
      ['🎵  Seguir con la última música (Deezer, YouTube…)', () => setMusic({ t: 'other' })],
      ['🧭  Ir a un sitio (con ' + navLabel() + ')', () => pickPlace((p) => setOpen({ t: 'nav', name: p.name, lat: p.lat, lon: p.lon }))],
      ['📱  Abrir una app', () => pick({ title: 'App que se abre al arrancar', acts: false }, (x) => setOpen({ t: 'app', item: x }))]
    ]);
  }

  // ---------- Elegir un sitio (buscador gratis Photon, de OpenStreetMap) ----------
  let placeCb = null;
  function pickPlace(cb) {
    placeCb = cb;
    $('lugarQ').value = '';
    $('lugar').classList.remove('hide');
    drawPlaces(null);
    setTimeout(() => $('lugarQ').focus(), 150);
  }
  function drawPlaces(list) {
    const box = $('lugarList');
    box.innerHTML = '';
    const item = (t, sub, fn) => {
      const b = document.createElement('button'); b.className = 'opt pl';
      b.innerHTML = '<div><b></b><small></small></div>';
      b.querySelector('b').textContent = t; b.querySelector('small').textContent = sub || '';
      b.addEventListener('click', fn); box.appendChild(b);
    };
    if (loc) item('📍 Donde estoy ahora', 'Guarda este sitio con un nombre', () => {
      form('Nombre del sitio', [{ key: 'n', label: 'Nombre', value: '', ph: 'Ej.: Trabajo, Casa de mis padres' }], (v) => {
        choosePlace({ name: v.n || 'Mi sitio', lat: loc.lat, lon: loc.lon });
      });
    });
    const msg = (t) => { const e = document.createElement('div'); e.className = 'empty'; e.textContent = t; box.appendChild(e); };
    if (list === 'busy') { msg('Buscando…'); return; }
    if (list && !list.length) { msg('No he encontrado nada. Prueba con calle, número y ciudad.'); return; }
    (list || []).forEach((p) => item(p.name, p.sub, () => choosePlace(p)));
  }
  function choosePlace(p) { $('lugar').classList.add('hide'); const cb = placeCb; placeCb = null; if (cb) cb(p); }
  async function searchPlaces() {
    const q = $('lugarQ').value.trim();
    if (q.length < 3) { toast('Escribe la dirección o el nombre del sitio'); return; }
    drawPlaces('busy');
    try {
      const u = 'https://photon.komoot.io/api/?limit=8&q=' + encodeURIComponent(q) + (loc ? '&lat=' + loc.lat.toFixed(3) + '&lon=' + loc.lon.toFixed(3) : '');
      const j = JSON.parse(await get(u));
      drawPlaces((j.features || []).map((f) => {
        const pr = f.properties || {}, c = (f.geometry || {}).coordinates || [0, 0];
        const street = [pr.street, pr.housenumber].filter(Boolean).join(' ');
        const name = pr.name || street || pr.city || q;
        const sub = [pr.name ? street : '', pr.postcode, pr.city || pr.county, pr.state].filter(Boolean).join(', ');
        return { name, sub, lat: c[1], lon: c[0] };
      }));
    } catch (e) { drawPlaces([]); toast('Sin internet para buscar'); }
  }
  $('lugarGo').addEventListener('click', searchPlaces);
  $('lugarQ').addEventListener('keydown', (e) => { if (e.key === 'Enter') searchPlaces(); });

  $('rtSave').addEventListener('click', () => {
    const r = rtEdit;
    r.name = (r.name || '').trim() || 'Rutina';
    if (!r.days.length) { toast('Elige al menos un día'); return; }
    if (rtIndex < 0) cfg.routines.push(r); else cfg.routines[rtIndex] = r;
    save(); $('rutina').classList.add('hide'); renderOpts();
    toast('Rutina «' + r.name + '» guardada');
  });
  $('rtTest').addEventListener('click', () => { if (!rtEdit.actions.length) { toast('Añade alguna acción'); return; } startRoutine(rtEdit, false); });
  $('rtDel').addEventListener('click', () => menu('¿Borrar la rutina «' + rtEdit.name + '»?', [['Sí, borrar', () => {
    cfg.routines.splice(rtIndex, 1); save(); $('rutina').classList.add('hide'); renderOpts();
  }, 'red']]));

  // =====================================================================
  //  PERSONALIZAR
  // =====================================================================
  function openSettings() { closeSheets(); renderOpts(); $('ajustes').classList.remove('hide'); $('opts').scrollTop = 0; }

  let skCat = 'all';
  function renderOpts() {
    const o = $('opts');
    const keep = o.scrollTop;
    o.innerHTML = '';
    const h3 = (t) => { const h = document.createElement('h3'); h.textContent = t; o.appendChild(h); };
    const row = (title, sub, right) => {
      const d = document.createElement('div'); d.className = 'opt';
      d.innerHTML = '<div><b></b><small></small></div>';
      d.querySelector('b').textContent = title;
      d.querySelector('small').textContent = sub || '';
      if (right) d.appendChild(right);
      o.appendChild(d);
      return d;
    };
    const sw = (on, fn) => {
      const l = document.createElement('label'); l.className = 'sw';
      l.innerHTML = '<input type="checkbox"><span></span>';
      const i = l.querySelector('input'); i.checked = !!on;
      i.addEventListener('change', () => fn(i.checked));
      return l;
    };
    const seg = (opts, val, fn) => {
      const d = document.createElement('div'); d.className = 'seg';
      Object.keys(opts).forEach((k) => {
        const b = document.createElement('button'); b.textContent = opts[k];
        b.className = k === val ? 'on' : '';
        b.addEventListener('click', () => fn(k));
        d.appendChild(b);
      });
      return d;
    };
    const btn = (txt, fn, cls) => { const b = document.createElement('button'); b.className = 'obtn ' + (cls || ''); b.textContent = txt; b.addEventListener('click', fn); return b; };
    const set = (k, v) => { cfg[k] = v; save(); drawAll(); renderOpts(); };
    const slots = (listName, redraw, max) => {
      const d = document.createElement('div'); d.className = 'slotrow';
      cfg[listName].forEach((it, i) => {
        const s = document.createElement('button'); s.className = 'slot';
        s.innerHTML = tileHtml(it) + '<span class="sl"></span>';
        s.querySelector('.sl').textContent = labelOf(it);
        s.addEventListener('click', () => listMenu(listName, i, () => { redraw(); renderOpts(); }));
        d.appendChild(s);
      });
      if (cfg[listName].length < max) {
        const a = document.createElement('button'); a.className = 'slot addslot';
        a.innerHTML = '<div class="ai i-act">' + mono('add') + '</div><span class="sl">Añadir</span>';
        a.addEventListener('click', () => pick({ title: 'Añadir botón', acts: true }, (x) => { cfg[listName].push(x); save(); redraw(); renderOpts(); }));
        d.appendChild(a);
      }
      o.appendChild(d);
    };

    // --- Skins: aspecto completo de un toque
    h3('Skins');
    const cats = document.createElement('div'); cats.className = 'skcats';
    Object.keys(SKIN_CATS).forEach((c) => {
      const b = document.createElement('button'); b.textContent = SKIN_CATS[c]; b.className = skCat === c ? 'on' : '';
      b.addEventListener('click', () => { skCat = c; renderOpts(); });
      cats.appendChild(b);
    });
    const rnd = document.createElement('button'); rnd.textContent = '🎲 Sorpréndeme';
    rnd.addEventListener('click', () => {
      const ks = Object.keys(SKINS).filter((k) => k !== cfg.skin);
      const k = ks[Math.floor(Math.random() * ks.length)];
      applySkin(k); save(); drawAll(); renderOpts(); toast('Skin «' + SKINS[k][6][0] + '»');
    });
    cats.appendChild(rnd);
    o.appendChild(cats);
    const skg = document.createElement('div'); skg.className = 'skins';
    Object.keys(SKINS).filter((k) => skCat === 'all' || SKINS[k][0] === skCat).forEach((k) => {
      const t = SKINS[k][6], b = document.createElement('button');
      b.className = 'sk' + (cfg.skin === k ? ' on' : '');
      b.style.backgroundImage = 'url(fondos/sk/' + k + '.svg)';
      const rad = (SHAPES[SKINS[k][3]] || SHAPES.round)[3] === '50%' ? '12px' : (SKINS[k][3] === 'square' ? '2px' : '7px');
      b.innerHTML = '<i class="skm" style="background:' + hexA(t[2], 0.88) + ';border:2px solid ' + t[4] + ';border-radius:' + rad + '"></i>' +
        '<i class="skc" style="background:linear-gradient(160deg,' + t[6][0] + ',' + t[6][2] + ');border-radius:' + rad + '"></i>' +
        '<i class="skc2" style="background:' + t[4] + ';border-radius:' + rad + '"></i><span class="skn"></span><span class="sko">✓</span>';
      const n = b.querySelector('.skn'); n.textContent = t[0];
      const f = FONTS[SKINS[k][1]]; if (f && f[1]) n.style.fontFamily = f[1] + ', sans-serif';
      b.addEventListener('click', () => { applySkin(k); save(); drawAll(); renderOpts(); toast('Skin «' + t[0] + '» puesta'); });
      skg.appendChild(b);
    });
    o.appendChild(skg);
    if (cfg.skin && SKINS[cfg.skin]) row('Skin puesta: ' + SKINS[cfg.skin][6][0], 'Abajo puedes cambiar los colores, el fondo, la letra o el estilo por separado', null);
    else if (cfg.skin === '' && cfg.theme.indexOf('sk_') === 0) row('Skin cambiada a tu gusto', 'Has tocado algo suelto; toca una skin para volver a ponerla entera', null);

    // --- Tema
    h3('Tema de colores');
    const th = document.createElement('div'); th.className = 'themes';
    Object.keys(THEMES).forEach((k) => {
      const t = THEMES[k], b = document.createElement('button');
      b.className = 'th' + (cfg.theme === k ? ' on' : '');
      b.style.background = t[2];
      b.style.color = t[9] ? '#141a2b' : '#f2f5ff';
      b.innerHTML = '<div class="sw4"><i style="background:linear-gradient(160deg,' + t[6][0] + ',' + t[6][2] + ')"></i><i style="background:' + t[4] + '"></i><i style="background:' + t[5] + '"></i></div><span></span>';
      b.querySelector('span').textContent = t[0];
      b.addEventListener('click', () => { cfg.skin = ''; set('theme', k); });
      th.appendChild(b);
    });
    o.appendChild(th);

    // --- Fondo
    h3('Fondo de pantalla');
    const fd = document.createElement('div'); fd.className = 'fondos';
    Object.keys(FONDOS).filter((k) => k !== 'sk_blanco' || cfg.bg === k).forEach((k) => {
      const b = document.createElement('button');
      b.className = 'fd' + ((cfg.bg || 'none') === k ? ' on' : '');
      const prev = k === 'none' ? '<i class="none">∅</i>' :
        k === 'photo' ? (photoUrl ? '<i style="background-image:url(&quot;' + esc(photoUrl) + '&quot;)"></i>' : '<i class="photo">🖼️</i>') :
        '<i style="background-image:url(' + bgUrl(k) + ')"></i>';
      b.innerHTML = prev + '<span></span>';
      b.querySelector('span').textContent = FONDOS[k];
      b.addEventListener('click', () => {
        if (k === 'photo' && !photoUrl) { pickPhoto(); return; }
        cfg.skin = ''; set('bg', k);
      });
      fd.appendChild(b);
    });
    o.appendChild(fd);
    row('Tu foto', 'Una foto de la galería (por ejemplo, de tu coche). Se guarda solo en este aparato.', btn(photoUrl ? 'Cambiar foto' : 'Elegir foto', pickPhoto));
    if ((cfg.bg || 'none') !== 'none') {
      row('Oscurecer el fondo', 'Para leer mejor encima', seg({ '0': 'Nada', '0.2': 'Poco', '0.35': 'Medio', '0.55': 'Mucho' }, String(cfg.bgDim == null ? 0.35 : cfg.bgDim), (v) => set('bgDim', parseFloat(v))));
      row('Tarjetas transparentes', 'Se ve el fondo a través de las tarjetas', sw(cfg.glass !== false, (v) => set('glass', v)));
    }

    // --- Letra, tarjetas y forma (las pone la skin; aquí se cambian sueltas)
    h3('Letra y forma');
    const loose = (k) => (v) => { cfg.skin = ''; set(k, v); };
    const fo = {}; Object.keys(FONTS).forEach((k) => { fo[k] = FONTS[k][0]; });
    const fseg = row('Letra', 'Carreras y Gruesa solo cambian la hora y los títulos', seg(fo, cfg.font, loose('font')));
    fseg.querySelectorAll('.seg button').forEach((bt, i) => { const f = FONTS[Object.keys(FONTS)[i]][1]; if (f) bt.style.fontFamily = f + ', sans-serif'; });
    row('Estilo de las tarjetas', '', seg(CSTYLES, cfg.cstyle, loose('cstyle')));
    const so = {}; Object.keys(SHAPES).forEach((k) => { so[k] = SHAPES[k][0]; });
    row('Forma de esquinas e iconos', '', seg(so, cfg.shape, loose('shape')));

    // --- Mapa
    h3('Mapa');
    row('Mostrar el mapa', 'Si lo quitas, las tarjetas ocupan su sitio', sw(cfg.map, (v) => set('map', v)));
    row('Navegador', 'El que sale en la tarjeta y abre el botón «Navegar»: ' + navLabel(), btn('Cambiar', chooseNav));
    row('Qué se ve en la tarjeta', cfg.mapMode === 'own' ? 'Mapa propio de Pro Inicio (toca para abrir el navegador)' :
      ({ promaps: 'Pro Maps de verdad, encajada en la tarjeta', ext: navLabel() + ' de verdad, encajada en la tarjeta',
        window: navLabel() + ' de verdad, en una ventana encima de la tarjeta' }[cardKind()] ||
        'Mapa de Pro Inicio con el panel de ' + navLabel() + ': buscas aquí y la ruta se abre en ' + navLabel()),
      seg({ nav: 'El navegador', own: 'Mapa de Pro Inicio' }, cfg.mapMode, (v) => set('mapMode', v)));
    // Estos ajustes solo sirven para el mapa propio de Pro Inicio: con el navegador en la tarjeta no se enseñan
    if (cfg.map && cfg.mapMode === 'own') {
      row('Estilo del mapa', 'Automático: oscuro de noche', seg({ auto: 'Auto', dark: 'Oscuro', light: 'Claro', soft: 'Suave' }, cfg.mapStyle, (v) => set('mapStyle', v)));
      row('Edificios en 3D', '', sw(cfg.b3d, (v) => { cfg.b3d = v; save(); if (mapReady && map.getLayer('b3d')) map.setLayoutProperty('b3d', 'visibility', v ? 'visible' : 'none'); }));
      row('Tarjeta de la calle', 'Arriba del mapa, con el nombre de la calle', sw(cfg.street, (v) => set('street', v)));
      row('Tarjeta de velocidad', '', sw(cfg.speed, (v) => set('speed', v)));
      row('Botones + − y centrar', '', sw(cfg.mapBtns, (v) => set('mapBtns', v)));
    }

    // --- Tarjetas
    h3('Tarjetas');
    row('Tarjeta de arriba', '', seg(CARDS, cfg.top, (v) => set('top', v)));
    row('Tarjeta de abajo', '', seg(CARDS, cfg.bottom, (v) => set('bottom', v)));
    row('Lado de las tarjetas', 'En horizontal', seg({ right: 'Derecha', left: 'Izquierda' }, cfg.side, (v) => set('side', v)));

    // --- Barra lateral
    h3('Botones (barra lateral o de arriba)');
    row('Mostrar los botones', 'Toca un botón de abajo para cambiarlo, moverlo o quitarlo', sw(cfg.rail, (v) => set('rail', v)));
    row('Posición de los botones', 'Arriba dejan más sitio al mapa (en el móvil en vertical van abajo)', seg({ top: 'Arriba', left: 'Izquierda' }, cfg.railPos, (v) => set('railPos', v)));
    slots('railItems', drawAll, 8);

    // --- Cuadro de apps
    h3('Cuadro de apps');
    slots('grid', drawGrid, 40);

    // --- Barra de arriba
    h3('Barra de arriba');
    // En horizontal con los botones arriba la fecha no cabe (se esconde): ahí el interruptor no se enseña
    const dateHidden = cfg.rail && cfg.railPos === 'top' && window.matchMedia('(orientation: landscape)').matches;
    if (!dateHidden) row('Fecha', '', sw(cfg.st.date, (v) => { cfg.st.date = v; save(); drawLayout(); }));
    row('Icono del GPS', '', sw(cfg.st.gps, (v) => { cfg.st.gps = v; save(); drawLayout(); }));
    row('Icono de la conexión', '', sw(cfg.st.net, (v) => { cfg.st.net = v; save(); drawLayout(); }));
    row('Tiempo', '', sw(cfg.st.wx, (v) => { cfg.st.wx = v; save(); drawLayout(); }));

    // --- Rutinas
    h3('Rutinas al arrancar');
    const rtInfo = document.createElement('div'); rtInfo.className = 'muted'; rtInfo.style.padding = '0 4px';
    rtInfo.textContent = 'Al encender el coche (o la pantalla tras 10 min apagada) se hace la primera rutina que coincida con el día y la hora. Antes sale un aviso de 5 s para cancelarla. Son de esta pantalla: hazlas en la del coche.';
    o.appendChild(rtInfo);
    cfg.routines.forEach((r, i) => {
      const d = row(r.name, routineSummary(r), sw(r.on, (v) => { r.on = v; save(); }));
      d.classList.add('click');
      d.firstChild.addEventListener('click', () => editRoutine(i));
    });
    row(cfg.routines.length ? 'Otra rutina' : 'Crear una rutina', 'Ej.: entre semana de 7 a 10, Pro Radio y Pro Maps al trabajo', btn('+ Nueva', () => editRoutine(null)));

    // --- Mensajes rápidos
    h3('Mensajes rápidos (WhatsApp)');
    cfg.quick.contacts.forEach((c, i) => row('👤 ' + c.name, c.phone, btn('Cambiar', () => editContact(i), 'ghost')));
    row(cfg.quick.contacts.length ? 'Otro contacto' : 'Añadir un contacto', 'A quién mandas los mensajes (nombre y número)', btn('+ Contacto', () => editContact(null)));
    cfg.quick.msgs.forEach((m, i) => row('💬 ' + m, '', btn('Cambiar', () => editMsg(i), 'ghost')));
    row('Otro mensaje', 'Escribe {ubicacion} para mandar dónde estás', btn('+ Mensaje', () => editMsg(null)));
    const qt = document.createElement('div'); qt.className = 'muted'; qt.style.padding = '0 4px';
    qt.textContent = 'Se abren con el botón «Mensajes» (barra o cuadro de apps). Los contactos y mensajes se copian al otro aparato con el Código Pro: escríbelos en el móvil.';
    o.appendChild(qt);

    // --- Sistema
    h3('Móvil y coche');
    if (window.PS) o.appendChild(PS.box({ toast, what: 'el tema de colores, los botones de apps (barra y cuadro), el navegador elegido y los mensajes rápidos. La colocación del mapa, las tarjetas, los widgets y las rutinas queda a tu gusto en cada pantalla.' }));
    h3('Sistema');
    const home = A.isHome();
    const hr = row('Pantalla de inicio', home ? '✔ Pro Inicio es la pantalla de inicio' : 'Que el botón «casa» abra Pro Inicio',
      btn(home ? 'Cambiar' : 'Elegir', () => { toast('Elige «Pro Inicio» como aplicación de inicio'); A.homeSettings(); }));
    if (home) hr.querySelector('small').classList.add('ok');
    row('App del teléfono', 'La que abre el botón Teléfono: ' + phoneLabel(), btn('Elegir', () => choosePhone(false)));
    row('Abrir al encender el coche', 'Pro Inicio aparece sola al arrancar', sw(A.getPref('boot', true), (v) => A.setPref('boot', v)));
    const lr = row('Ubicación', loc ? '✔ Ubicación recibida' : 'Para el mapa, la velocidad y el tiempo', loc ? null : btn('Permitir', () => A.locationPermission()));
    if (loc) lr.querySelector('small').classList.add('ok');
    row('Actualizaciones', 'Versión ' + A.version(), btn('🔄 Buscar', () => { toast('Buscando actualización…'); A.checkUpdate(true); }));
    row('Volver al diseño original', 'Deja botones, tarjetas y tema como al principio', btn('Restablecer', () => menu('¿Restablecer el diseño?', [
      ['Sí, restablecer', () => { const keep = {}; ['theme', 'skin', 'bg', 'bgDim', 'glass', 'font', 'cstyle', 'shape'].forEach((k) => { keep[k] = cfg[k]; }); cfg = Object.assign(DEFAULT_CFG(), keep); save(); drawAll(); renderOpts(); toast('Diseño restablecido'); }, 'red']
    ]), 'ghost'));
    const tip = document.createElement('div'); tip.className = 'muted'; tip.style.padding = '8px 4px';
    tip.textContent = 'Truco: mantén pulsado cualquier botón, tarjeta o el mapa para cambiarlo directamente. Mantén pulsada la hora para volver aquí.';
    o.appendChild(tip);
    o.scrollTop = keep;
  }

  // ---------- Actualización ----------
  $('updLater').addEventListener('click', () => $('upd').classList.add('hide'));
  $('updGo').addEventListener('click', () => {
    $('updGo').textContent = 'Descargando…';
    $('updGo').disabled = true;
    A.doUpdate();
  });

  function pickPhoto() {
    if (!A.pickBackground) { toast('Actualiza Pro Inicio para usar tus fotos'); return; }
    toast('Elige una foto (mejor en horizontal)');
    A.pickBackground();
  }

  // =====================================================================
  //  LO QUE ANDROID LLAMA
  // =====================================================================
  window.PI = {
    toast,
    onBg(url, err) {
      if (err) { toast('No se pudo usar esa foto'); return; }
      photoUrl = url;
      cfg.bg = 'photo'; save(); applyBg();
      if (!$('ajustes').classList.contains('hide')) renderOpts();
      toast('Fondo puesto. Puedes oscurecerlo en Personalizar → Fondo.');
    },
    onMedia(m) { media = m || { has: false }; renderMedia(); },
    onCard(st) {
      if (st === 'shown') { cardShownAt = Date.now(); cardRetries = 0; clearTimeout(cardWatch); return; }
      if (st === 'noext') { extFailed = navPkg(); cardState = ''; drawLayout(); toast(navLabel() + ' no contesta: uso el panel'); return; }
      cardState = st === 'ok' ? '' : st;
      drawCardMsg();
      if (st === 'ok') {
        // Pro Maps ha recibido la orden: si en 6 s no confirma que se ve, se reintenta (2 veces) y luego se ofrece un botón
        clearTimeout(cardWatch);
        const asked = Date.now();
        cardWatch = setTimeout(() => {
          if (cardShownAt > asked || (cardKind() !== 'promaps' && cardKind() !== 'ext')) return;
          if (cardRetries < 2) { cardRetries++; A.cardRetry(); return; }
          cardMsg('Pro Maps no aparece en la tarjeta', 'Toca «Reintentar». Si sigue sin salir, abre Pro Maps, espera a que cargue y vuelve a Pro Inicio.',
            [['Reintentar', () => { cardRetries = 0; cardState = ''; drawCardMsg(); A.cardRetry(); }], ['Abrir Pro Maps', () => openPro('maps'), 'ghost']]);
        }, 6000);
      }
    },
    onLocation(lat, lon, kmh, brg, gps) {
      loc = { lat, lon };
      store.set('loc', loc);
      if (gps) lastGps = Date.now();
      speed = (kmh != null && kmh >= 0) ? kmh : -1;
      if (brg != null && brg >= 0 && speed > 3) heading = brg;
      const sp = speed >= 0 ? Math.round(speed) : '--';
      $('spd').textContent = sp; $('spdBigV').textContent = sp;
      if (meMarker) { meMarker.setLngLat([lon, lat]); meMarker.setRotation(heading); }
      if (follow) moveMap(false);
      const moved = !weatherLoc || Math.abs(weatherLoc.lat - lat) > 0.05 || Math.abs(weatherLoc.lon - lon) > 0.05;
      loadWeather(moved);
    },
    onNet(id, ok, body) {
      const w = netWait[id];
      if (!w) return;
      delete netWait[id];
      ok ? w.res(body) : w.rej(new Error(body));
    },
    onApps(list) { apps = list || []; if (!$('picker').classList.contains('hide')) drawPick(); },
    onWidgets(list) { widgetsList = list || []; if (!$('picker').classList.contains('hide') && pickOpts.widgets) drawPick(); },
    onWidget(slot, r) {
      if (r && r.id) {
        cfg.widgets[slot] = { id: r.id, label: r.label, pkg: r.pkg };
        cfg[slot] = 'widget';
        save(); drawLayout(); syncWidgets(true);
        toast('✔ ' + (r.label || 'Widget') + ' puesto. Mantenlo pulsado para cambiarlo.');
      } else {
        const why = { nobind: 'Android no ha dado permiso para crear el widget. Vuelve a probar y toca «Crear».', cancel: 'Has cancelado los ajustes del widget.',
          missing: 'Ese widget ya no está instalado.', nohost: 'Esta pantalla no deja poner widgets.' };
        toast(why[r && r.error] || 'No se pudo poner el widget');
      }
    },
    widgetMenu(slot) { widgetMenu(slot); },
    onStart(kind) { onStart(kind); },
    onStations(l) { const cb = stationsCb; stationsCb = null; if (cb) cb(l || []); },
    widgetGone(slot) { delete cfg.widgets[slot]; save(); drawWidgets(); toast('La app del widget se ha desinstalado'); },
    appsChanged() { apps = null; Object.keys(extCache).forEach((k) => delete extCache[k]); drawGrid(); if (!$('picker').classList.contains('hide')) A.allApps(); },
    onUpdate(u) {
      $('updName').textContent = 'Versión ' + u.name + ' (tienes la ' + A.version() + ')';
      $('updNotes').textContent = u.notes || 'Mejoras y arreglos.';
      $('updGo').textContent = 'Actualizar';
      $('updGo').disabled = false;
      $('upd').classList.remove('hide');
    },
    updateDone() { $('updGo').textContent = 'Actualizar'; $('updGo').disabled = false; },
    onResume() {
      drawGrid(); A.refreshMedia(); loadWeather(false); updNet(); if (map) map.resize();
      if (cardState === 'noperm' || cardState === 'old') { cardState = ''; drawCardMsg(); }
      syncCard(true);
      syncWidgets(true);
      if (window.PS) PS.resume();
    },
    back() {
      if (!$('upd').classList.contains('hide')) $('upd').classList.add('hide');
      else if (!$('form').classList.contains('hide')) $('form').classList.add('hide');
      else if (!$('menu').classList.contains('hide')) $('menu').classList.add('hide');
      else if (!$('lugar').classList.contains('hide')) $('lugar').classList.add('hide');
      else if (!$('rutina').classList.contains('hide')) $('rutina').classList.add('hide');
      else if (!$('picker').classList.contains('hide')) $('picker').classList.add('hide');
      else closeSheets();
    },
    home() { ['upd', 'menu'].forEach((id) => $(id).classList.add('hide')); closeSheets(); setFollow(true); }
  };

  window.addEventListener('resize', () => { if (map) map.resize(); });
  showWeather(store.get('weather', null));
  drawAll();
  renderMedia();
  updNet();
  if (loc) loadWeather(true);
})();

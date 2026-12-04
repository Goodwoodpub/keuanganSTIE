/* ===== Pembayaran Mahasiswa (data dari LMS, baca-saja) ===== */
/* Tabel ringkas: teks boleh turun baris, baris dapat diklik (tanpa geser kanan-kiri). */
document.head.insertAdjacentHTML('beforeend', `<style>
.fbx{display:flex;flex-direction:column;gap:12px;padding-bottom:14px;border-bottom:1px solid var(--bd,#e5eaf2)}
.fbx .fsr{max-width:420px;min-width:240px}
.fbx .fsr input{height:42px;margin:0}
.fpl{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
.fp{display:inline-flex;align-items:center;gap:6px;height:36px;padding:0 4px 0 12px;border:1px solid #d6deea;border-radius:999px;background:#fff;margin:0;cursor:pointer;font-size:13px;font-weight:400;color:var(--mu,#64748b);transition:border-color .12s,background .12s;max-width:100%}
.fp:hover{border-color:#9fb3d6}
.fp span{white-space:nowrap}
.fp select{border:0;background:transparent;padding:0 26px 0 2px;margin:0;height:34px;width:auto;min-width:0;max-width:220px;field-sizing:content;font-size:13px;font-weight:600;color:var(--tx,#0f172a);box-shadow:none;cursor:pointer;text-overflow:ellipsis}
.fp select:focus{outline:none;box-shadow:none}
.fp.on{border-color:var(--pr,#1e3a8a);background:#eef3fc;color:var(--pr,#1e3a8a)}
.fp.on select{color:var(--pr,#1e3a8a)}
.fpx{border:0;background:none;color:#b42318;font-size:13px;font-weight:600;cursor:pointer;padding:6px 8px;border-radius:8px}
.fpx:hover{background:#fef3f2}

.lmt{table-layout:auto}.lmt th,.lmt td{white-space:normal;padding:10px 8px;vertical-align:middle;line-height:1.35}
.lmt th.n,.lmt td.n{text-align:right;white-space:nowrap}.lmt .bd{white-space:nowrap}
.lmt td small,.lmt td .sm{display:block;font-size:12px;color:var(--mu);margin-top:2px}
.lmt tr.ck{cursor:pointer}.lmt tr.ck:hover td{background:#f1f5fd}
.lmt td.go{width:22px;padding-left:0;padding-right:4px;color:var(--mu)}.lmt td.go svg{width:16px;height:16px;stroke:currentColor;fill:none;stroke-width:2}
.lmt.yr th,.lmt.yr td{padding:7px 3px}.lmt.yr td.nm{padding-left:8px;min-width:150px}
.lmf{border:1px solid var(--bd);border-radius:12px;padding:16px;margin-top:14px;background:#fbfcfe}
a.lbk,button.lbk{display:inline-flex;align-items:center;gap:5px;text-decoration:none}.lbk svg{width:14px;height:14px;flex:none}@media(max-width:700px){.lmt .hm{display:none}}
</style>`);
const LM = { d: null, err: null, setup: false, loading: false, tab: 'ring', q: '', st: '', ang: '', pr: '', per: '', dari: '', sampai: '', uq: '', hv: 'hari', hm: '', bs: 'menunggu', bq: '', jj: '', sa: '' };
IC.mhs = '<svg viewBox="0 0 24 24"><path d="M2 9l10-5 10 5-10 5z"/><path d="M6 11v5c0 1.5 2.7 3 6 3s6-1.5 6-3v-5M22 9v6"/></svg>';
SUBT.mhs = 'Data mahasiswa, tagihan, dan uang masuk dari LMS';
SUBT.mhsd = 'Status tagihan dan riwayat pembayaran mahasiswa';

const LST = {
  lunas: ['Lunas', 's-Selesai'],
  nunggak: ['Menunggak', 's-Ditolak'],
  menunggu: ['Menunggu verifikasi', 's-Menunggu-verifikasi'],
  sebagian: ['Dibayar sebagian', 's-Dalam-pertanggungjawaban'],
  belum: ['Belum bayar', 's-Perlu-revisi'],
  kosong: ['Tidak ada tagihan', ''],
};
const lGo = id => `class=ck onclick="go('mhsd',${id})" title="Klik untuk melihat detail"`;
const lChev = () => `<td class=go>${SV.chev}</td>`;
const lJj = m => /magister|\bs2\b/i.test(m.prodi || '') ? 'S2' : (m.jenjang === 'S2' ? 'S2' : 'S1');
const lMhsCell = (m, extra = '') => `<b>${esc(m.nama)}</b><small>${esc(m.npm || 'NPM -')} · ${lJj(m)}${m.prodi ? ' · ' + esc(m.prodi) : ''}${m.angkatan ? ' · 20' + esc(m.angkatan) : ''}${m.status_akademik && m.status_akademik != 'aktif' ? ' · ' + esc(m.status_akademik_label) : ''}${extra}</small>`;
const lBadge = k => `<span class="bd ${LST[k][1]}">${LST[k][0]}</span>`;
const lTgl = s => s ? new Date(s).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }) : '-';
const lDay = s => String(s || '').slice(0, 10);
const lIso = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const lPerKey = t => t.tahun_ajaran ? t.tahun_ajaran + '-' + (t.periode || '') : '';

async function lmsLoad(force) {
  if (LM.loading) return;
  LM.loading = true; LM.err = null;
  if (force && $('lmsBtn')) { $('lmsBtn').disabled = true; $('lmsBtn').textContent = 'Memuat…'; }
  try {
    const d = await API.get('/api/lms/snapshot' + (force ? '?refresh=1' : ''));
    lmsIndex(d); LM.d = d; LM.setup = false;
  } catch (e) { LM.err = e.message; LM.setup = !!(e.data && e.data.setup); }
  LM.loading = false;
  if (['mhs', 'mhsd'].includes(v)) draw();
}

function lmsIndex(d) {
  const by = (L, k) => { const m = new Map(); L.forEach(x => { const id = x[k]; if (!m.has(id)) m.set(id, []); m.get(id).push(x); }); return m; };
  d.tByUser = by(d.tagihan, 'user_id');
  d.pByTagihan = by(d.pembayaran, 'tagihan_id');
  d.tById = new Map(d.tagihan.map(t => [t.id, t]));
  d.mById = new Map(d.mahasiswa.map(m => [m.id, m]));
  d.periodes = [...new Map(d.tagihan.filter(t => t.tahun_ajaran).map(t => [lPerKey(t), t.periode_label])).entries()].sort((a, b) => b[0].localeCompare(a[0]));
  d.angkatan = [...new Set(d.mahasiswa.map(m => m.angkatan).filter(Boolean))].sort().reverse();
  d.prodi = [...new Set(d.mahasiswa.map(m => m.prodi).filter(Boolean))].sort();
  d.statusAk = [...new Map(d.mahasiswa.map(m => [m.status_akademik || 'aktif', m.status_akademik_label || 'Aktif'])).entries()];
}
/* Filter mahasiswa bersama: jenjang (S1/S2), program studi, angkatan, status akademik */
const lFilt = m => (!LM.jj || lJj(m) === LM.jj) && (!LM.ang || m.angkatan === LM.ang) && (!LM.pr || m.prodi === LM.pr) && (!LM.sa || (m.status_akademik || 'aktif') === LM.sa);
const lFAktif = () => !!(LM.jj || LM.ang || LM.pr || LM.sa);
/* Toolbar filter: kotak cari + "pil" filter ringkas */
const lPill = (k, lbl, opts, oc, all = 'Semua', on) => `<label class="fp${(on ?? !!LM[k]) ? ' on' : ''}"><span>${lbl}</span><select onchange="${oc}">${all ? `<option value="">${all}</option>` : ''}${opts.map(([v, t]) => `<option value="${esc(v)}" ${v == LM[k] ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select></label>`;
function lFSel(ref) {
  const d = LM.d, pr = d.prodi.filter(p => !LM.jj || d.mahasiswa.some(m => m.prodi === p && lJj(m) === LM.jj));
  const ang = d.angkatan.filter(x => !LM.jj || d.mahasiswa.some(m => m.angkatan === x && lJj(m) === LM.jj));
  const n = j => d.mahasiswa.filter(m => lJj(m) === j).length, oc = k => `LM.${k}=this.value;draw()`;
  return lPill('jj', 'Jenjang', [['S1', `S1 (${n('S1')})`], ['S2', `S2 (${n('S2')})`]], 'lSetJj(this.value)')
    + lPill('pr', 'Prodi', pr.map(p => [p, p]), oc('pr')) + lPill('ang', 'Angkatan', ang.map(x => [x, '20' + x]), oc('ang'))
    + lPill('sa', 'Status akademik', d.statusAk.map(([k, l]) => [k, l]), oc('sa'));
}
const lFBar = (qk, ref, pills, ph = 'Cari nama atau NPM') => `<div class=fbx><div class="srch fsr">${SV.srch}<input value="${esc(LM[qk] || '')}" placeholder="${ph}" oninput="LM.${qk}=this.value;clearTimeout(window._lt);window._lt=setTimeout(${ref},200)"></div><div class=fpl>${pills}${lFReset()}</div></div>`;
function lSetJj(v) {
  LM.jj = v; const d = LM.d;
  if (LM.pr && !d.mahasiswa.some(m => m.prodi === LM.pr && lJj(m) === v)) LM.pr = '';
  if (LM.ang && !d.mahasiswa.some(m => m.angkatan === LM.ang && (!v || lJj(m) === v))) LM.ang = '';
  draw();
}
const lFReset = () => (lFAktif() || LM.st || LM.per) ? `<button type=button class=fpx onclick="LM.jj='';LM.pr='';LM.ang='';LM.sa='';LM.st='';LM.per='';draw()">✕ Hapus filter</button>` : '';


/* Tagihan dalam periode terpilih */
const lTag = list => (list || []).filter(t => !LM.per || lPerKey(t) === LM.per);
/* Ringkasan status satu mahasiswa */
function lSum(m) {
  const d = LM.d, T = lTag(d.tByUser.get(m.id));
  const total = T.reduce((a, t) => a + t.nominal, 0), dibayar = T.reduce((a, t) => a + t.dibayar, 0), sisa = T.reduce((a, t) => a + t.sisa, 0);
  const tunggu = T.some(t => t.status === 'menunggu_verifikasi' || (d.pByTagihan.get(t.id) || []).some(p => p.status === 'menunggu'));
  const telat = T.some(t => t.terlambat && t.sisa > 0);
  const st = !T.length ? 'kosong' : sisa <= 0 ? 'lunas' : telat ? 'nunggak' : tunggu ? 'menunggu' : dibayar > 0 ? 'sebagian' : 'belum';
  return { T, total, dibayar, sisa, st, telat, tunggu };
}
const lMhs = () => {
  const q = LM.q.trim().toLowerCase();
  return LM.d.mahasiswa.filter(m => lFilt(m)
    && (!q || (m.nama + ' ' + (m.npm || '')).toLowerCase().includes(q))).map(m => ({ m, s: lSum(m) }))
    .filter(x => !LM.st || x.s.st === LM.st);
};
/* Uang masuk = pembayaran valid */
const lMasuk = (dari, sampai) => LM.d.pembayaran.filter(p => p.status === 'valid' && (!dari || lDay(p.tanggal) >= dari) && (!sampai || lDay(p.tanggal) <= sampai))
  .sort((a, b) => String(b.tanggal).localeCompare(String(a.tanggal)));

/* ---------- Halaman utama ---------- */
function mhsv() {
  if (LM.d && LM.d.usangNotif && !LM.loading) { LM.d.usangNotif = false; lmsLoad(true); }
  if (!LM.d && !LM.err) { lmsLoad(); return `<div class=box><div class=empty>${IC.mhs}<b>Mengambil data dari LMS…</b><small>Mohon tunggu sebentar.</small></div></div>`; }
  if (!LM.d) return lmsErr();
  const d = LM.d, tab = (k, t) => `<button class="${LM.tab == k ? 'on' : ''}" onclick="LM.tab='${k}';draw()">${t}</button>`;
  const info = `<div class=box style="padding:14px 18px"><div class=lh style="margin:0;align-items:center"><div><b>Terhubung ke LMS</b><small class=mu style="display:block">Data diperbarui ${new Date(d.diambil).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' })}${d.usang ? ' · <span style="color:var(--red)">LMS sedang tidak dapat dihubungi, menampilkan data terakhir</span>' : ''}. Verifikasi pembayaran tetap dilakukan di LMS.</small></div><div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn o" id=lmsBtn onclick="lmsLoad(true)">Muat Ulang Data</button>${d.lms_url ? `<a class="btn o" href="${esc(d.lms_url)}/kelola-tagihan" target=_blank rel=noopener>Buka LMS</a>` : ''}</div></div></div>`;
  return info + `<div class=tabs style="display:inline-flex;margin:4px 0 14px">${tab('ring', 'Ringkasan')}${tab('mhs', 'Status Mahasiswa')}${tab('bulan', 'Cek Per Bulan')}${tab('masuk', 'Uang Masuk')}${tab('lpj', 'LPJ UKT')}${tab('bukti', 'Bukti Bayar' + ((n => n ? ` <span class=tbn>${n}</span>` : '')(lBukti().filter(x => x.st == 'menunggu').length)))}</div>`
    + (LM.tab == 'mhs' ? lTabMhs() : LM.tab == 'bulan' ? lTabBulan() : LM.tab == 'masuk' ? lTabMasuk() : LM.tab == 'lpj' ? lTabLpj() : LM.tab == 'bukti' ? lTabBukti() : lTabRing());
}

function lmsErr() {
  return `<div class=box><div class=empty>${IC.mhs}<b>${LM.setup ? 'Integrasi LMS belum diatur' : 'Data LMS belum dapat dimuat'}</b><small>${esc(LM.err)}</small></div>
  ${LM.setup ? `<div class=desc style="margin-top:14px"><small>Cara mengaktifkan</small><p>1. Di LMS, isi <b>KEUANGAN_API_TOKEN</b> pada file .env.<br>2. Di Railway (aplikasi keuangan) → Variables, isi <b>LMS_API_URL</b> (mis. https://lms.stiekrakatau.ac.id) dan <b>LMS_API_TOKEN</b> dengan token yang sama.<br>3. Muat ulang halaman ini.</p></div>` : ''}
  <p style="text-align:center;margin-top:14px"><button class=btn onclick="LM.err=null;lmsLoad(true);draw()">Coba Lagi</button></p></div>`;
}

const lPerSel = () => `<div><label>Periode tagihan</label><select onchange="LM.per=this.value;draw()"><option value="">Semua periode</option>${LM.d.periodes.map(([k, l]) => `<option value="${esc(k)}" ${k == LM.per ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select></div>`;

function lTabRing() {
  const d = LM.d, all = d.mahasiswa.map(m => ({ m, s: lSum(m) })), T = lTag(d.tagihan);
  const tot = T.reduce((a, t) => a + t.nominal, 0), byr = T.reduce((a, t) => a + t.dibayar, 0), sisa = T.reduce((a, t) => a + t.sisa, 0);
  const now = new Date(), bln = lIso(new Date(now.getFullYear(), now.getMonth(), 1)), mIn = lMasuk(bln, lIso(now)), mInT = mIn.reduce((a, p) => a + p.nominal, 0);
  const cnt = k => all.filter(x => x.s.st == k).length, pct = tot ? Math.round(byr / tot * 100) : 0;
  const K = [['Total tagihan', Rp(tot), `${T.length} tagihan · ${LM.per ? 'periode terpilih' : 'semua periode'}`, 'list'], ['Sudah dibayar', Rp(byr), `${pct}% dari total tagihan`, 'audit'], ['Belum dibayar (piutang)', Rp(sisa), `${cnt('nunggak')} mahasiswa menunggak`, 'rep'], ['Uang masuk bulan ini', Rp(mInT), `${mIn.length} transaksi`, 'new']];
  // per bulan (12 bulan terakhir)
  const bm = {}; for (let i = 11; i >= 0; i--) { const x = new Date(now.getFullYear(), now.getMonth() - i, 1); bm[lIso(x).slice(0, 7)] = 0; }
  lMasuk().forEach(p => { const k = lDay(p.tanggal).slice(0, 7); if (k in bm) bm[k] += p.nominal; });
  const mx = Math.max(1, ...Object.values(bm));
  const bulan = Object.entries(bm).map(([k, a]) => `<div class=bar2r><div class=bl><span>${mLabel(k)}</span><b>${Rp(a)}</b></div><div class=trk><i style="width:${a ? Math.max(3, a / mx * 100) : 0}%"></i></div></div>`).join('');
  const jn = {}; lMasuk().forEach(p => { const t = d.tById.get(p.tagihan_id); if (!t || (LM.per && lPerKey(t) !== LM.per)) return; jn[t.jenis] = (jn[t.jenis] || 0) + p.nominal; });
  const mxj = Math.max(1, ...Object.values(jn));
  const tg = all.filter(x => x.s.st == 'nunggak').sort((a, b) => b.s.sisa - a.s.sisa).slice(0, 8);
  return `<div class=box style="padding:14px 18px"><div class=g2 style="margin:0">${lPerSel()}</div></div>
  <div class=kpis>${K.map(([a, b, c, k]) => `<div class=kpi><div class=kh><span>${a}</span><i class=ci>${IC[k]}</i></div><b>${b}</b><small>${c}</small></div>`).join('')}</div>
  <div class=attn><span class=al>Mahasiswa</span>${['lunas', 'sebagian', 'menunggu', 'belum', 'nunggak', 'kosong'].map(k => `<div class="ai ${cnt(k) && k != 'lunas' && k != 'kosong' ? 'on' : ''}" onclick="LM.tab='mhs';LM.st='${k}';draw()"><b>${cnt(k)}</b><span>${LST[k][0]}</span></div>`).join('')}</div>
  ${lHarian()}
  <div class=g2b><div class=box><h4>Uang masuk per bulan</h4>${bulan}</div><div class=box><h4>Uang masuk per jenis tagihan</h4>${Object.keys(jn).length ? Object.entries(jn).sort((a, b) => b[1] - a[1]).map(([k, a]) => `<div class=bar2r><div class=bl><span>${esc(k)}</span><b>${Rp(a)}</b></div><div class=trk><i style="width:${Math.max(3, a / mxj * 100)}%"></i></div></div>`).join('') : `<div class=empty>${IC.rep}<b>Belum ada pembayaran</b></div>`}</div></div>
  <div class=box><div class=bh><h4>Mahasiswa menunggak (sisa terbesar)</h4><a class=lnk2 onclick="LM.tab='mhs';LM.st='nunggak';draw()">Lihat semua →</a></div>${tg.length ? `<div class=tw><table class=lmt><tr><th>Mahasiswa</th><th class=n>Sisa tagihan</th><th></th></tr>${tg.map(({ m, s }) => `<tr ${lGo(m.id)}><td>${lMhsCell(m)}</td><td class=n>${Rp(s.sisa)}</td>${lChev()}</tr>`).join('')}</table></div>` : `<div class=empty>${IC.audit}<b>Tidak ada mahasiswa yang menunggak</b></div>`}</div>`;
}

/* ---------- Uang masuk per hari ---------- */
const HRI = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
function lHmGeser(n) { const [y, m] = LM.hm.split('-').map(Number); LM.hm = lIso(new Date(y, m - 1 + n, 1)).slice(0, 7); draw(); }
function lHariBuka(k) { LM.dari = k; LM.sampai = k; LM.uq = ''; LM.tab = 'masuk'; draw(); scrollTo({ top: 0, behavior: 'smooth' }); }
function lHarian() {
  const now = new Date(), today = lIso(now), ymNow = today.slice(0, 7);
  if (!LM.hm) LM.hm = ymNow;
  const ym = LM.hm, [y, m] = ym.split('-').map(Number), nd = new Date(y, m, 0).getDate();
  const H = {}; for (let i = 1; i <= nd; i++) H[ym + '-' + String(i).padStart(2, '0')] = { a: 0, n: 0 };
  lMasuk(ym + '-01', ym + '-' + String(nd).padStart(2, '0')).forEach(p => { const h = H[lDay(p.tanggal)]; if (h) { h.a += p.nominal; h.n++; } });
  const E = Object.entries(H), tot = E.reduce((a, [, h]) => a + h.a, 0), trx = E.reduce((a, [, h]) => a + h.n, 0);
  const isi = E.filter(([, h]) => h.n), mx = Math.max(1, ...E.map(([, h]) => h.a));
  const top = isi.slice().sort((a, b) => b[1].a - a[1].a)[0];
  const lalu = ym === ymNow ? now.getDate() : ym < ymNow ? nd : 0, rata = lalu ? Math.round(tot / lalu) : 0;
  const hIni = H[today] || { a: 0, n: 0 };
  const tg = k => { const d = new Date(k + 'T00:00:00'); return { d: d.getDate(), w: HRI[d.getDay()], we: d.getDay() == 0 || d.getDay() == 6 }; };
  const kol = E.map(([k, h]) => { const t = tg(k), fut = k > today; return `<div class="hc${k == today ? ' td' : ''}${h.n ? ' on' : ''}${fut ? ' fu' : ''}" ${h.n ? `onclick="lHariBuka('${k}')"` : ''} title="${t.w}, ${fmtD(k)}${h.n ? ` — ${Rp(h.a)} (${h.n} transaksi)` : ' — tidak ada uang masuk'}"><div class=hcb><i style="height:${h.a ? Math.max(4, h.a / mx * 100) : 0}%"></i></div><span class="${t.we ? 'we' : ''}">${t.d}</span></div>`; }).join('');
  const rows = isi.slice().reverse().map(([k, h]) => { const t = tg(k); return `<tr onclick="lHariBuka('${k}')" style="cursor:pointer"><td><b>${t.w}, ${fmtD(k)}</b>${k == today ? ' <span class=hbt>Hari ini</span>' : ''}<small class=hmo>${h.n} transaksi</small></td><td class=hm>${h.n} transaksi</td><td class=hm><div class=trk style="margin:0;min-width:80px"><i style="width:${Math.max(3, h.a / mx * 100)}%"></i></div></td><td class=n><b>${Rp(h.a)}</b></td>${lChev()}</tr>`; }).join('');
  return `<style>.hnav{display:flex;align-items:center;gap:6px}.hnav b{min-width:128px;text-align:center;font-size:14px}.hnav .btn{padding:6px 11px}
  .hsum{display:grid;grid-template-columns:repeat(auto-fit,minmax(135px,1fr));gap:10px;margin:12px 0 14px}.hsum div{background:var(--bg,#f6f7f9);border-radius:10px;padding:10px 12px}.hsum small{display:block;color:var(--mu,#6b7280);font-size:12px}.hsum b{font-size:16px}.hsum em{display:block;font-style:normal;font-size:12px;color:var(--mu,#6b7280)}
  .hch{display:flex;gap:3px;align-items:flex-end;height:150px;padding:6px 2px 0;border-bottom:1px solid var(--ln,#e5e7eb);overflow-x:auto}
  .hc{flex:1;min-width:14px;display:flex;flex-direction:column;align-items:center;height:100%}.hcb{flex:1;width:100%;display:flex;align-items:flex-end;border-radius:4px 4px 0 0}
  .hc i{display:block;width:100%;background:var(--pri,#2563eb);opacity:.8;border-radius:4px 4px 0 0;transition:opacity .15s}.hc.on{cursor:pointer}.hc.on:hover i{opacity:1}.hc.on:hover .hcb{background:rgba(37,99,235,.07)}
  .hc span{font-size:10.5px;color:var(--mu,#6b7280);padding:4px 0 3px}.hc span.we{color:#c2410c}.hc.td span{color:#fff;background:var(--pri,#2563eb);border-radius:5px;padding:2px 4px;margin:2px 0 1px;font-weight:600}.hc.fu{opacity:.4}
  .hmo{display:none}@media(max-width:700px){.hmo{display:block}.htl{text-align:left}.hch{gap:2px}.hc{min-width:7px}.hc span{font-size:8.5px}.hc.td span{padding:2px 1px}}.hbt{white-space:nowrap;font-size:11px;background:#dbeafe;color:#1d4ed8;border-radius:20px;padding:1px 7px;font-weight:600}</style>
  <div class=box><div class=bh style="flex-wrap:wrap;gap:8px"><h4 style="margin:0">Uang masuk per hari</h4><div class=hnav><button class="btn o" onclick="lHmGeser(-1)" title="Bulan sebelumnya">‹</button><b>${mLabel(ym)}</b><button class="btn o" onclick="lHmGeser(1)" ${ym >= ymNow ? 'disabled' : ''} title="Bulan berikutnya">›</button>${ym != ymNow ? `<button class="btn o" onclick="LM.hm='';draw()">Bulan ini</button>` : ''}</div></div>
  <div class=hsum><div><small>Hari ini</small><b>${Rp(hIni.a)}</b><em>${hIni.n} transaksi</em></div><div><small>Total ${mLabel(ym)}</small><b>${Rp(tot)}</b><em>${trx} transaksi · ${isi.length} hari ada pemasukan</em></div><div><small>Rata-rata per hari</small><b>${Rp(rata)}</b><em>${lalu ? `dari ${lalu} hari` : 'bulan belum berjalan'}</em></div><div><small>Hari tertinggi</small><b>${top ? Rp(top[1].a) : '-'}</b><em>${top ? tg(top[0]).w + ', ' + fmtD(top[0]) : 'belum ada'}</em></div></div>
  <div class=hch>${kol}</div>
  ${isi.length ? `<div class=tw style="margin-top:14px"><table class=lmt><tr><th>Tanggal</th><th class=hm>Transaksi</th><th class=hm></th><th class=n>Uang masuk</th><th></th></tr>${rows}<tr class=trt><td class=htl>Total ${mLabel(ym)}</td><td class=hm></td><td class=hm></td><td class=n>${Rp(tot)}</td><td></td></tr></table></div><small class=mu style="display:block;margin-top:8px">Klik grafik atau baris tanggal untuk melihat siapa saja yang membayar pada hari itu.</small>` : `<div class=empty style="margin-top:12px">${IC.rep}<b>Belum ada uang masuk di ${mLabel(ym)}</b></div>`}</div>`;
}

function lTabMhs() {
  const d = LM.d;
  return `<div class=box>${lFBar('q', 'lRefMhs', lFSel('lRefMhs') + lPill('st', 'Pembayaran', Object.entries(LST).map(([k, v]) => [k, v[0]]), "LM.st=this.value;draw()") + lPill('per', 'Periode', d.periodes, "LM.per=this.value;draw()", 'Semua periode'))}
  <div id=lmsL>${lRowsMhs()}</div></div>`;
}
function lRefMhs() { const e = $('lmsL'); if (e) e.innerHTML = lRowsMhs(); }
function lRowsMhs() {
  const L = lMhs().sort((a, b) => (a.m.npm || '').localeCompare(b.m.npm || '')); window._lmsRows = L;
  const s = k => L.reduce((a, x) => a + x.s[k], 0);
  return `<div class=lh style="margin:14px 0 8px;align-items:center"><small class=mu>${L.length} mahasiswa · tagihan ${Rp(s('total'))} · dibayar ${Rp(s('dibayar'))} · sisa ${Rp(s('sisa'))}</small><button class="btn o" onclick="lCsvMhs()" ${L.length ? '' : 'disabled'}>Ekspor Excel (CSV)</button></div>
  <div class=tw><table class=lmt><tr><th>Mahasiswa</th><th class="n hm">Total tagihan</th><th class=n>Dibayar</th><th class=n>Sisa</th><th>Status</th><th></th></tr>${L.map(({ m, s }) => `<tr ${lGo(m.id)}><td>${lMhsCell(m)}</td><td class="n hm">${Rp(s.total)}</td><td class=n>${Rp(s.dibayar)}</td><td class=n>${Rp(s.sisa)}</td><td>${lBadge(s.st)}</td>${lChev()}</tr>`).join('') || '<tr><td colspan=6>Tidak ada mahasiswa yang cocok dengan filter.</td></tr>'}</table></div>
  <small class=mu style="display:block;margin-top:8px">Klik baris untuk melihat detail tagihan, riwayat pembayaran, atau mencatat pembayaran manual.</small>`;
}

function lTabMasuk() {
  const now = new Date();
  if (!LM.dari && !LM.sampai) { LM.dari = lIso(new Date(now.getFullYear(), now.getMonth(), 1)); LM.sampai = lIso(now); }
  const pre = [['Hari ini', lIso(now), lIso(now)], ['Bulan ini', lIso(new Date(now.getFullYear(), now.getMonth(), 1)), lIso(now)], ['Tahun ini', now.getFullYear() + '-01-01', lIso(now)], ['Semua', '', '']];
  return `<div class=box><div class=g2 style="margin-top:0;grid-template-columns:repeat(auto-fit,minmax(170px,1fr))"><div><label>Dari tanggal</label><input type=date value="${LM.dari}" onchange="LM.dari=this.value;lRefMasuk()"></div><div><label>Sampai tanggal</label><input type=date value="${LM.sampai}" onchange="LM.sampai=this.value;lRefMasuk()"></div><div><label>Cari nama / NPM</label><input value="${esc(LM.uq)}" placeholder="Ketik nama atau NPM" oninput="LM.uq=this.value;clearTimeout(window._lt);window._lt=setTimeout(lRefMasuk,200)"></div></div>
  <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px">${pre.map(([t, a, b]) => `<button class="btn o" onclick="LM.dari='${a}';LM.sampai='${b}';${b ? '' : "LM.dari='';LM.sampai='0';"}draw()">${t}</button>`).join('')}</div>
  <div id=lmsM>${lRowsMasuk()}</div></div>`;
}
function lRefMasuk() { const e = $('lmsM'); if (e) e.innerHTML = lRowsMasuk(); }
function lRowsMasuk() {
  const d = LM.d, q = LM.uq.trim().toLowerCase(), all = LM.sampai === '0';
  const L = lMasuk(all ? '' : LM.dari, all ? '' : LM.sampai).map(p => ({ p, t: d.tById.get(p.tagihan_id) || {}, m: d.mById.get(p.user_id) }))
    .filter(x => !q || ((x.m ? x.m.nama + ' ' + x.m.npm : (x.t.nama || '') + ' ' + (x.t.npm || ''))).toLowerCase().includes(q));
  window._lmsMasuk = L;
  const tot = L.reduce((a, x) => a + x.p.nominal, 0), mt = {}; L.forEach(x => { const k = x.p.metode || 'Lainnya'; mt[k] = (mt[k] || 0) + x.p.nominal; });
  return `<div class=kpis style="margin-top:16px">${[['Total uang masuk', Rp(tot), all ? 'semua tanggal' : `${fmtD(LM.dari)} – ${fmtD(LM.sampai)}`, 'new'], ['Jumlah transaksi', L.length, `${new Set(L.map(x => x.p.user_id)).size} pembayar`, 'list'], ['Rata-rata per transaksi', Rp(L.length ? Math.round(tot / L.length) : 0), 'pembayaran tervalidasi', 'rep']].map(([a, b, c, k]) => `<div class=kpi><div class=kh><span>${a}</span><i class=ci>${IC[k]}</i></div><b>${b}</b><small>${c}</small></div>`).join('')}</div>
  ${Object.keys(mt).length ? `<div class=mu style="margin:4px 0 10px;font-size:13px">Per metode: ${Object.entries(mt).sort((a, b) => b[1] - a[1]).map(([k, a]) => `<b>${esc(k)}</b> ${Rp(a)}`).join(' · ')}</div>` : ''}
  <div class=lh style="margin:6px 0 8px;justify-content:flex-end;gap:8px;flex-wrap:wrap"><button class="btn o" onclick="lCsvMasuk()" ${L.length ? '' : 'disabled'}>Ekspor Excel (CSV)</button><button class="btn" onclick="lKeLpj()" ${L.length ? '' : 'disabled'}>Buat LPJ UKT dari rentang ini</button></div>
  <div class=tw><table class=lmt><tr><th>Tanggal</th><th>Mahasiswa</th><th>Tagihan</th><th class=hm>Metode</th><th class=n>Nominal</th><th>Bukti</th><th></th></tr>${L.map(({ p, t, m }) => `<tr ${m ? lGo(m.id) : ''}><td style="white-space:nowrap">${lTgl(p.tanggal)}</td><td>${m ? `<b>${esc(m.nama)}</b><small>${esc(m.npm || '-')}</small>` : `<b>${esc(t.nama || '-')}</b><small>${esc(t.npm || '')} · arsip/tanpa akun</small>`}</td><td>${esc(t.jenis || '-')}<small>${t.jenis && lBlnT(t) ? 'Bulan ' + esc(mLabel(lBlnT(t))) : esc(t.periode_label || '')}${(p.ke || 1) > 1 ? ' · pembayaran ke-' + p.ke : ''}</small></td><td class=hm>${esc(p.metode || '-')}${p.dari_keuangan ? '<small>dicatat manual</small>' : ''}</td><td class=n>${Rp(p.nominal)}</td><td style="white-space:nowrap">${lAksiBukti(p, t, 1)}</td>${m ? lChev() : '<td></td>'}</tr>`).join('') || '<tr><td colspan=7>Belum ada uang masuk pada rentang ini.</td></tr>'}${L.length ? `<tr class=trt><td colspan=4>Total</td><td class=n>${Rp(tot)}</td><td></td><td></td></tr>` : ''}</table></div>`;
}

/* ---------- Bukti bayar yang diunggah mahasiswa ---------- */
const BBS = { menunggu: ['Menunggu verifikasi', 's-Menunggu-verifikasi'], valid: ['Diterima', 's-Selesai'], ditolak: ['Ditolak', 's-Ditolak'], dibatalkan: ['Dibatalkan', ''] };
function lBukti() {
  const d = LM.d, L = [];
  // Cicilan / pembayaran yang dikirim mahasiswa (bukan dicatat petugas)
  d.pembayaran.forEach(p => {
    if (!p.ada_bukti || p.tercatat_admin || !/^\d+$/.test(p.id)) return;
    const t = d.tById.get(p.tagihan_id) || {};
    L.push({ k: 'p' + p.id, url: '/api/lms/bukti/pembayaran/' + p.id, tgl: p.dikirim || p.tanggal, st: BBS[p.status] ? p.status : 'menunggu', nom: p.nominal, t, uid: p.user_id, ket: (p.ke || 1) > 1 || t.skema && /cicil|angsur/i.test(t.skema) ? 'Cicilan ke-' + (p.ke || 1) : 'Pembayaran', cm: p.catatan_mahasiswa, ca: p.status == 'ditolak' ? p.catatan : '', nama: p.bukti_nama, lms: '/kelola-cicilan?tab=verifikasi' });
  });
  // Bukti pelunasan yang diunggah pada tagihan
  d.tagihan.forEach(t => {
    if (!t.ada_bukti) return;
    const st = t.sisa <= 0 ? 'valid' : t.status == 'menunggu_verifikasi' ? 'menunggu' : 'ditolak';
    L.push({ k: 't' + t.id, url: '/api/lms/bukti/tagihan/' + t.id, tgl: t.bukti_dikirim || t.diverifikasi || t.dibuat, st, nom: st == 'menunggu' ? t.sisa : t.nominal, t, uid: t.user_id, ket: 'Pelunasan', cm: t.catatan_mahasiswa, ca: st == 'ditolak' ? t.catatan_admin : '', nama: t.bukti_nama, lms: '/kelola-tagihan?status=menunggu_verifikasi' });
  });
  return L.sort((a, b) => (b.st == 'menunggu') - (a.st == 'menunggu') || String(b.tgl || '').localeCompare(String(a.tgl || '')));
}
function lTabBukti() {
  const all = lBukti(), c = k => all.filter(x => !k || x.st == k).length;
  const pill = (k, t) => `<button class="${LM.bs == k ? 'on' : ''}" onclick="LM.bs='${k}';lRefBukti();this.parentNode.querySelectorAll('button').forEach(b=>b.classList.toggle('on',b==this))">${t} <span>${c(k)}</span></button>`;
  return `<style>.bbp{display:flex;gap:6px;flex-wrap:wrap}.bbp button{border:1px solid var(--ln,#e5e7eb);background:#fff;border-radius:999px;padding:7px 13px;font:inherit;font-size:13px;cursor:pointer;color:inherit}.bbp button span{background:#eef2f7;border-radius:999px;padding:0 7px;margin-left:3px;font-size:12px}.bbp button.on{background:var(--pri,#1e3a8a);color:#fff;border-color:transparent}.bbp button.on span{background:rgba(255,255,255,.25)}
  .bbg{display:grid;grid-template-columns:repeat(auto-fill,minmax(270px,1fr));gap:12px;margin-top:14px}.bbc{border:1px solid var(--ln,#e5e7eb);border-radius:12px;padding:14px;display:flex;flex-direction:column;gap:8px;background:#fff}.bbc.mn{border-color:#f5c26b;background:#fffbf2}
  .bbc .bt{display:flex;justify-content:space-between;gap:8px;align-items:flex-start}.bbc .bt b{display:block;font-size:14.5px}.bbc .bt small{color:var(--mu,#6b7280);font-size:12px}.bbc .nm{font-size:17px;font-weight:700}.bbc .mt{font-size:12.5px;color:var(--mu,#6b7280);line-height:1.5}.bbc .q{font-size:12.5px;background:#f6f7f9;border-radius:8px;padding:7px 9px}.bbc .q.r{background:#fef2f2;color:#991b1b}.bbc .ac{display:flex;gap:8px;margin-top:auto;padding-top:4px}.bbc .ac .btn{flex:1;text-decoration:none;justify-content:center;padding:8px 10px;font-size:13px}
  .tbn{display:inline-block;background:#f59e0b;color:#fff;border-radius:999px;font-size:11px;padding:0 6px;margin-left:4px;line-height:17px}</style>
  <div class=box><div class=lh style="margin:0 0 4px;align-items:center;flex-wrap:wrap;gap:10px"><div><b>Bukti bayar dari mahasiswa</b><small class=mu style="display:block">Semua bukti transfer yang diunggah mahasiswa di LMS. Verifikasi (terima / tolak) tetap dilakukan di LMS.</small></div>
  <input style="max-width:260px" value="${esc(LM.bq)}" placeholder="Cari nama / NPM / tagihan" oninput="LM.bq=this.value;clearTimeout(window._lt);window._lt=setTimeout(lRefBukti,200)"></div>
  <div class=bbp style="margin-top:12px">${pill('menunggu', 'Menunggu verifikasi')}${pill('valid', 'Diterima')}${pill('ditolak', 'Ditolak')}${pill('', 'Semua')}</div>
  <div id=lmsB>${lRowsBukti()}</div></div>`;
}
function lRefBukti() { const e = $('lmsB'); if (e) e.innerHTML = lRowsBukti(); }
function lRowsBukti() {
  const d = LM.d, q = LM.bq.trim().toLowerCase();
  const L = lBukti().filter(x => (!LM.bs || x.st == LM.bs)).map(x => ({ ...x, m: d.mById.get(x.uid) }))
    .filter(x => !q || ((x.m ? x.m.nama + ' ' + x.m.npm : (x.t.nama || '') + ' ' + (x.t.npm || '')) + ' ' + (x.t.jenis || '')).toLowerCase().includes(q));
  window._lmsBukti = L;
  if (!L.length) return `<div class=empty style="margin-top:14px">${IC.audit}<b>${LM.bs == 'menunggu' ? 'Tidak ada bukti yang menunggu verifikasi' : 'Belum ada bukti bayar'}</b></div>`;
  return `<div class=bbg>${L.map((x, i) => { const nm = x.m ? x.m.nama : x.t.nama || '-', npm = x.m ? x.m.npm : x.t.npm;
    return `<div class="bbc${x.st == 'menunggu' ? ' mn' : ''}"><div class=bt><div><b>${esc(nm)}</b><small>${esc(npm || 'NPM -')}${x.m ? '' : ' · tanpa akun'}</small></div><span class="bd ${BBS[x.st][1]}">${BBS[x.st][0]}</span></div>
    <div class=nm>${Rp(x.nom)}</div>
    <div class=mt>${esc(x.t.jenis || '-')}${lBlnT(x.t) ? ' · Bulan ' + esc(mLabel(lBlnT(x.t))) : x.t.periode_label ? ' · ' + esc(x.t.periode_label) : ''}<br>${esc(x.ket)} · dikirim ${x.tgl ? lTgl(x.tgl) : '-'}</div>
    ${x.cm ? `<div class=q>Catatan mahasiswa: ${esc(x.cm)}</div>` : ''}${x.ca ? `<div class="q r">Alasan ditolak: ${esc(x.ca)}</div>` : ''}
    <div class=ac><a class="btn lbk" href="${x.url}" onclick="event.preventDefault();lBuktiBuka(${i})">${NI.eye}Lihat bukti</a>${x.st == 'menunggu' && d.lms_url ? `<a class="btn o" href="${esc(d.lms_url + x.lms)}" target=_blank rel=noopener>Verifikasi di LMS</a>` : x.m ? `<button class="btn o" onclick="go('mhsd',${x.m.id})">Detail</button>` : ''}</div></div>`; }).join('')}</div>`;
}
function lBuktiBuka(i) { const x = (window._lmsBukti || [])[i]; if (x) lLihatBukti(x.url, 'Bukti bayar · ' + (x.m ? x.m.nama : x.t.nama || '') + ' · ' + (x.t.jenis || '') + ' · ' + Rp(x.nom), window._lmsBukti.map(y => [y.url, 'Bukti bayar · ' + (y.m ? y.m.nama : y.t.nama || '') + ' · ' + (y.t.jenis || '') + ' · ' + Rp(y.nom)]), i); }

/* ---------- Detail mahasiswa ---------- */
function mhsdv() {
  if (!LM.d) return mhsv();
  if (LM.formFor !== cur) { LM.form = false; LM.formFor = cur; }
  const d = LM.d, m = d.mById.get(cur);
  if (!m) return `<div class=box><div class=empty>${IC.mhs}<b>Mahasiswa tidak ditemukan</b></div><p style="text-align:center"><button class="btn o" onclick="go('mhs')">Kembali</button></p></div>`;
  const T = (d.tByUser.get(m.id) || []).slice().sort((a, b) => String(b.dibuat).localeCompare(String(a.dibuat)) || b.id - a.id);
  const P = T.flatMap(t => (d.pByTagihan.get(t.id) || []).map(p => ({ p, t }))).sort((a, b) => String(b.p.tanggal).localeCompare(String(a.p.tanggal)));
  const tot = T.reduce((a, t) => a + t.nominal, 0), byr = T.reduce((a, t) => a + t.dibayar, 0), sisa = T.reduce((a, t) => a + t.sisa, 0);
  const sAll = (() => { const s = LM.per; LM.per = ''; const r = lSum(m); LM.per = s; return r; })();
  const pBadge = s => `<span class="bd ${s == 'valid' ? 's-Selesai' : s == 'menunggu' ? 's-Menunggu-verifikasi' : s == 'ditolak' ? 's-Ditolak' : ''}">${{ valid: 'Valid', menunggu: 'Menunggu verifikasi', ditolak: 'Ditolak', dibatalkan: 'Dibatalkan' }[s] || esc(s)}</span>`;
  const tBadge = t => lBadge(t.sisa <= 0 ? 'lunas' : t.terlambat ? 'nunggak' : t.status == 'menunggu_verifikasi' ? 'menunggu' : t.dibayar > 0 ? 'sebagian' : 'belum');
  const aSt = { lunas: ['Lunas', 's-Selesai'], sebagian: ['Sebagian', 's-Dalam-pertanggungjawaban'], terlambat: ['Terlambat', 's-Ditolak'], belum: ['Belum', 's-Perlu-revisi'] };
  return `<div class=box><div class=dtop><button class="btn o bk" onclick="go('mhs')">${SV.back} Kembali</button>${lBadge(sAll.st)}</div>
  <div class=dti><small class=mu>${esc(m.npm || 'NPM belum diisi')}</small><h3>${esc(m.nama)}</h3><div class=dtt>${esc(m.prodi || '-')} · ${esc(m.jenjang || '')}${m.angkatan ? ' · Angkatan 20' + esc(m.angkatan) : ''} · ${esc(m.status_akademik_label)}</div></div>
  <div class=amts><div class=am><small>Total tagihan</small><b>${Rp(tot)}</b><em>${T.length} tagihan</em></div><div class=am><small>Sudah dibayar</small><b>${Rp(byr)}</b>${tot ? `<em>${Math.round(byr / tot * 100)}% dari total</em>` : ''}</div><div class=am><small>Sisa tagihan</small><b>${Rp(sisa)}</b>${sAll.telat ? '<em style="color:var(--red)">Ada yang lewat jatuh tempo</em>' : ''}</div></div>
  ${sAll.tunggu ? `<div class="aps warn" style="margin:12px 0">Ada pembayaran yang menunggu verifikasi di LMS.</div>` : ''}</div>
  ${lPerBulanMhs(m)}
  <div class=box><div class=rzh><div><h3>Tagihan</h3><small>Status setiap tagihan sesuai data terakhir di LMS.</small></div></div>
  ${T.length ? T.map(t => `<div class=txc style="margin-top:12px"><div class=txb style="width:100%"><div class=txt><div><b>${esc(t.jenis)}</b>${t.keterangan ? `<div class=mu>${esc(t.keterangan)}</div>` : ''}<div class=meta><span>${NI.rc}${esc(t.nomor_invoice)}</span>${lBlnT(t) ? `<span>${NI.cal}Bulan ${esc(mLabel(lBlnT(t)))}</span>` : ''}${t.periode_label ? `<span>${NI.cal}${esc(t.periode_label)}</span>` : ''}<span>${NI.tag}${esc(t.skema)}</span><span>${NI.cal}Jatuh tempo ${fmtD(t.jatuh_tempo_berikutnya || t.deadline)}</span>${t.kwitansi ? `<span>${NI.pdf}Kwitansi ${esc(t.kwitansi)}</span>` : ''}${t.ada_bukti ? `<span><a href="/api/lms/bukti/tagihan/${t.id}" onclick="event.preventDefault();lLihatBukti(this.getAttribute('href'),${esc(JSON.stringify('Bukti dari mahasiswa · ' + t.jenis))})">${NI.eye}Bukti dari mahasiswa</a></span>` : ''}</div></div><div style="text-align:right"><div class=amt>${Rp(t.nominal)}</div>${tBadge(t)}</div></div>
    <div class=prog style="margin-top:12px"><i style="width:${t.persen}%"></i></div><small class=pl>Dibayar ${Rp(t.dibayar)} (${t.persen}%) · sisa ${Rp(t.sisa)}${t.potongan ? ` · potongan ${Rp(t.potongan)}` : ''}</small>
    ${t.angsuran && t.angsuran.length ? `<div class=tw style="margin-top:10px"><table class=lmt><tr><th>Angsuran</th><th>Untuk bulan</th><th>Jatuh tempo</th><th>Nominal</th><th>Status</th></tr>${t.angsuran.map(a => `<tr><td>Ke-${a.ke}</td><td>${esc(mLabel(lBlnA(a)))}</td><td>${fmtD(a.jatuh_tempo)}</td><td>${Rp(a.nominal)}</td><td><span class="bd ${(aSt[a.status] || ['', ''])[1]}">${(aSt[a.status] || [a.status])[0]}</span></td></tr>`).join('')}</table></div>` : ''}</div></div>`).join('') : `<div class=empty style="margin-top:12px">${IC.list}<b>Belum ada tagihan untuk mahasiswa ini</b></div>`}</div>
  <div class=box><div class=bh><h4>Riwayat pembayaran</h4>${LM.form ? '' : `<button class=btn onclick="LM.form=true;draw();setTimeout(()=>{const f=$('lmf');if(f)f.scrollIntoView({behavior:'smooth',block:'center'})},50)">+ Catat Pembayaran Manual</button>`}</div>
  ${LM.form ? lFormBayar(m, T) : ''}
  <div class=tw><table class=lmt><tr><th>Tanggal</th><th>Tagihan</th><th class=hm>Metode</th><th class=n>Nominal</th><th>Status</th><th></th></tr>${P.map(({ p, t }) => `<tr><td style="white-space:nowrap">${lTgl(p.tanggal)}</td><td>${esc(t.jenis)}<small>${lBlnT(t) ? 'Bulan ' + esc(mLabel(lBlnT(t))) : esc(t.periode_label || '')}${(p.ke || 1) > 1 ? ' · ke-' + p.ke : ''}</small>${p.catatan ? `<small>${esc(p.catatan)}</small>` : ''}</td><td class=hm>${esc(p.metode || '-')}</td><td class=n>${Rp(p.nominal)}</td><td>${pBadge(p.status)}</td><td style="text-align:right;white-space:nowrap">${lAksiBukti(p, t)}${p.dari_keuangan && p.status == 'valid' ? ` <button class="btn o" style="padding:6px 10px;font-size:12.5px" onclick="lBatal('${esc(p.id)}',${p.nominal})">Batalkan</button>` : ''}</td></tr>`).join('') || '<tr><td colspan=6>Belum ada pembayaran.</td></tr>'}</table></div></div>`;
}

/* ---------- Ekspor CSV ---------- */
function lCsv(name, head, rows) {
  const q = s => '"' + String(s ?? '').replace(/"/g, '""') + '"', L = [head.map(q).join(',')].concat(rows.map(r => r.map(q).join(',')));
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['﻿' + L.join('\n')], { type: 'text/csv' })); a.download = name; a.click();
}
function lCsvMhs() {
  lCsv('status-pembayaran-mahasiswa.csv', ['NPM', 'Nama', 'Jenjang', 'Prodi', 'Angkatan', 'Status akademik', 'Total tagihan', 'Dibayar', 'Sisa', 'Status pembayaran'],
    (window._lmsRows || []).map(({ m, s }) => [m.npm, m.nama, lJj(m), m.prodi, m.angkatan ? '20' + m.angkatan : '', m.status_akademik_label, s.total, s.dibayar, s.sisa, LST[s.st][0]]));
}
function lCsvMasuk() {
  lCsv('uang-masuk-mahasiswa.csv', ['Tanggal', 'NPM', 'Nama', 'Jenis tagihan', 'Periode', 'Pembayaran ke', 'Metode', 'Nominal'],
    (window._lmsMasuk || []).map(({ p, t, m }) => [lDay(p.tanggal), m ? m.npm : t.npm, m ? m.nama : t.nama, t.jenis, t.periode_label, p.ke || 1, p.metode, p.nominal]));
}

/* ---------- Cek per bulan: siapa yang sudah / belum bayar pada bulan tertentu ---------- */
const BST = {
  sudah: ['Sudah bayar', 's-Selesai'],
  sebagian: ['Bayar sebagian', 's-Dalam-pertanggungjawaban'],
  belum: ['Belum bayar', 's-Ditolak'],
  luar: ['Bayar tagihan lain', 's-Selesai'],
  tidak: ['Tidak ada tagihan bulan ini', ''],
};
LM.bln = ''; LM.bst = 'aktif'; LM.bq = '';
const lBln = () => LM.bln || lIso(new Date()).slice(0, 7);
/* Bulan tagihan (dari LMS); data lama tanpa bulan memakai bulan jatuh tempo. */
const lBlnT = t => t.bulan || String(t.deadline || '').slice(0, 7);
const lBlnA = a => a.bulan || String(a.jatuh_tempo || '').slice(0, 7);
const lBlnPendek = ym => new Date(ym + '-01T00:00').toLocaleDateString('id-ID', { month: 'short' });
function lBulanMhs(m, ym) {
  const d = LM.d, T = d.tByUser.get(m.id) || [], items = [];
  T.forEach(t => {
    if (t.angsuran && t.angsuran.length) t.angsuran.filter(a => lBlnA(a) === ym).forEach(a => items.push({ t, ket: 'Angsuran ke-' + a.ke, nominal: a.nominal, tempo: a.jatuh_tempo, lunas: a.status === 'lunas', sebagian: a.status === 'sebagian' }));
    else if (lBlnT(t) === ym) items.push({ t, ket: 'Tagihan penuh', nominal: t.nominal, tempo: t.deadline, lunas: t.sisa <= 0, sebagian: t.dibayar > 0 && t.sisa > 0 });
  });
  const bayar = T.flatMap(t => (d.pByTagihan.get(t.id) || []).filter(p => p.status === 'valid' && lDay(p.tanggal).slice(0, 7) === ym).map(p => ({ p, t })));
  const tunggu = T.some(t => (d.pByTagihan.get(t.id) || []).some(p => p.status === 'menunggu'));
  const wajib = items.reduce((a, x) => a + x.nominal, 0), dibayar = bayar.reduce((a, x) => a + x.p.nominal, 0);
  const st = items.length ? (items.every(x => x.lunas) ? 'sudah' : items.some(x => x.lunas || x.sebagian) ? 'sebagian' : 'belum') : dibayar > 0 ? 'luar' : 'tidak';
  return { items, bayar, wajib, dibayar, st, tunggu };
}
LM.bmode = 'bulan'; LM.thn = '';
function lTabBulan() {
  const mode = `<div style="margin:0 0 12px"><div class=tabs style="display:inline-flex"><button class="${LM.bmode == 'bulan' ? 'on' : ''}" onclick="LM.bmode='bulan';draw()">Per bulan</button><button class="${LM.bmode == 'tahun' ? 'on' : ''}" onclick="LM.bmode='tahun';draw()">Rekap setahun</button></div></div>`;
  return mode + (LM.bmode == 'tahun' ? lTabTahun() : lTabBulan1());
}
function lTabBulan1() {
  const d = LM.d, ym = lBln(), sel = (k, lbl, opts, all = 'Semua') => `<div><label>${lbl}</label><select onchange="LM.${k}=this.value;lRefBulan()">${all ? `<option value="">${all}</option>` : ''}${opts.map(([v, t]) => `<option value="${esc(v)}" ${v == LM[k] ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select></div>`;
  const geser = n => { const [y, mo] = ym.split('-').map(Number); return lIso(new Date(y, mo - 1 + n, 1)).slice(0, 7); };
  return `<div class=box><div class=lh style="margin:0 0 6px;align-items:flex-end"><div><label style="margin-top:0">Bulan yang dicek</label><div style="display:flex;gap:8px;align-items:center"><button class="btn o" onclick="LM.bln='${geser(-1)}';draw()" title="Bulan sebelumnya">‹</button><input type=month value="${ym}" style="width:190px" onchange="if(this.value){LM.bln=this.value;draw()}"><button class="btn o" onclick="LM.bln='${geser(1)}';draw()" title="Bulan berikutnya">›</button></div></div><small class=mu style="max-width:520px">Menampilkan tagihan/angsuran <b>untuk bulan</b> ${mLabel(ym)} (sesuai bulan yang dipilih bendahara saat membuat tagihan di LMS) dan pembayaran yang <b>diterima</b> di bulan itu.</small></div>
  ${lFBar('bq', 'lRefBulan', lPill('bst', 'Tampilkan', [['aktif', 'Wajib bayar / membayar bulan ini'], ...Object.entries(BST).map(([k, v]) => [k, v[0]]), ['', 'Semua mahasiswa']], "LM.bst=this.value;draw()", '', false) + lFSel('lRefBulan'))}
  <div id=lmsB>${lRowsBulan()}</div></div>`;
}
function lRefBulan() { const e = $('lmsB'); if (e) e.innerHTML = lRowsBulan(); }
function lRowsBulan() {
  const d = LM.d, ym = lBln(), q = LM.bq.trim().toLowerCase();
  const all = d.mahasiswa.filter(m => lFilt(m) && (!q || (m.nama + ' ' + (m.npm || '')).toLowerCase().includes(q)))
    .map(m => ({ m, b: lBulanMhs(m, ym) }));
  const L = all.filter(x => LM.bst === '' ? true : LM.bst === 'aktif' ? x.b.st !== 'tidak' : x.b.st === LM.bst).sort((a, b) => (a.m.npm || '').localeCompare(b.m.npm || ''));
  window._lmsBulan = L;
  const c = k => all.filter(x => x.b.st === k).length, wj = all.filter(x => x.b.items.length);
  const wajib = wj.reduce((a, x) => a + x.b.wajib, 0), masuk = all.reduce((a, x) => a + x.b.dibayar, 0);
  const K = [['Wajib bayar', wj.length + ' mahasiswa', `kewajiban ${Rp(wajib)}`, 'list'], ['Sudah bayar', c('sudah'), `${wj.length ? Math.round(c('sudah') / wj.length * 100) : 0}% dari yang wajib bayar`, 'audit'], ['Belum / sebagian', c('belum') + c('sebagian'), `${c('belum')} belum sama sekali · ${c('sebagian')} sebagian`, 'rep'], ['Uang masuk ' + mLabel(ym), Rp(masuk), `${all.reduce((a, x) => a + x.b.bayar.length, 0)} transaksi`, 'new']];
  const chip = k => `<div class="ai ${LM.bst == k ? 'on' : ''}" onclick="LM.bst='${k}';draw()"><b>${c(k)}</b><span>${BST[k][0]}</span></div>`;
  return `<div class=kpis style="margin-top:16px">${K.map(([a, b, cc, k]) => `<div class=kpi><div class=kh><span>${a}</span><i class=ci>${IC[k]}</i></div><b>${b}</b><small>${cc}</small></div>`).join('')}</div>
  <div class=attn><span class=al>${esc(mLabel(ym))}</span>${['sudah', 'sebagian', 'belum', 'luar'].map(chip).join('')}</div>
  <div class=lh style="margin:4px 0 8px;align-items:center"><small class=mu>${L.length} mahasiswa ditampilkan</small><button class="btn o" onclick="lCsvBulan()" ${L.length ? '' : 'disabled'}>Ekspor Excel (CSV)</button></div>
  <div class=tw><table class=lmt><tr><th>Mahasiswa</th><th class=hm>Tagihan bulan ini</th><th class=n>Kewajiban</th><th class=n>Dibayar bulan ini</th><th>Status</th><th></th></tr>${L.map(({ m, b }) => `<tr ${lGo(m.id)}><td>${lMhsCell(m)}</td><td class=hm style="font-size:12.5px">${b.items.map(x => `${esc(x.t.jenis)} · ${esc(x.ket)} <span class=mu>(jatuh tempo ${fmtD(x.tempo)})</span>`).join('<br>') || '<span class=mu>-</span>'}</td><td class=n>${b.items.length ? Rp(b.wajib) : '-'}</td><td class=n>${b.dibayar ? Rp(b.dibayar) : '-'}${b.bayar.length ? `<small>${b.bayar.map(x => lTgl(x.p.tanggal) + ' · ' + esc(x.p.metode || '-')).join('<br>')}</small>` : ''}</td><td><span class="bd ${BST[b.st][1]}">${BST[b.st][0]}</span>${b.st === 'belum' && b.dibayar ? '<div class=mu style="font-size:12px;margin-top:4px">Uang masuk untuk tunggakan lama</div>' : ''}${b.tunggu && b.st !== 'sudah' ? '<div class=mu style="font-size:12px;margin-top:4px">Ada bukti menunggu verifikasi</div>' : ''}</td>${lChev()}</tr>`).join('') || `<tr><td colspan=6>Tidak ada mahasiswa yang cocok untuk ${esc(mLabel(ym))}.</td></tr>`}</table></div>`;
}
function lCsvBulan() {
  lCsv('cek-pembayaran-' + lBln() + '.csv', ['Bulan', 'NPM', 'Nama', 'Prodi', 'Angkatan', 'Tagihan bulan ini', 'Kewajiban', 'Dibayar bulan ini', 'Status'],
    (window._lmsBulan || []).map(({ m, b }) => [lBln(), m.npm, m.nama, m.prodi, m.angkatan ? '20' + m.angkatan : '', b.items.map(x => x.t.jenis + ' - ' + x.ket + ' (jatuh tempo ' + x.tempo + ')').join('; '), b.wajib, b.dibayar, BST[b.st][0]]));
}

/* ---------- Rekap setahun: mahasiswa × 12 bulan ---------- */
const lThn = () => LM.thn || String(new Date().getFullYear());
const lTahunList = () => { const ys = new Set([String(new Date().getFullYear())]); LM.d.tagihan.forEach(t => { const b = lBlnT(t); if (b) ys.add(b.slice(0, 4)); (t.angsuran || []).forEach(a => { const x = lBlnA(a); if (x) ys.add(x.slice(0, 4)); }); }); return [...ys].sort().reverse(); };
const CELL = {
  sudah: ['✓', '#dcf5e7', '#15703f', 'Sudah bayar'],
  sebagian: ['½', '#dbe7fb', '#1e3a8a', 'Bayar sebagian'],
  belum: ['✗', '#fde3e1', '#b3261e', 'Belum bayar'],
  nanti: ['○', '#f1f4f9', '#64748b', 'Belum bayar (bulan belum lewat)'],
  kosong: ['', 'transparent', '#cbd5e1', 'Tidak ada tagihan'],
};
function lCell(b, ym) {
  if (!b.items.length) return 'kosong';
  if (b.st === 'sudah' || b.st === 'sebagian') return b.st;
  return ym > lIso(new Date()).slice(0, 7) ? 'nanti' : 'belum';
}
function lTabTahun() {
  const d = LM.d, y = lThn(), sel = (k, lbl, opts) => `<div><label>${lbl}</label><select onchange="LM.${k}=this.value;lRefTahun()"><option value="">Semua</option>${opts.map(([v, t]) => `<option value="${esc(v)}" ${v == LM[k] ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select></div>`;
  return `<div class=box>${lFBar('bq', 'lRefTahun', `<label class="fp on"><span>Tahun</span><select onchange="LM.thn=this.value;draw()">${lTahunList().map(t => `<option ${t == y ? 'selected' : ''}>${t}</option>`).join('')}</select></label>` + lFSel('lRefTahun'))}
  <div style="display:flex;gap:14px;flex-wrap:wrap;margin:14px 0 4px;font-size:12.5px;color:var(--mu)">${['sudah', 'sebagian', 'belum', 'nanti'].map(k => `<span><b style="display:inline-grid;place-items:center;width:20px;height:20px;border-radius:6px;background:${CELL[k][1]};color:${CELL[k][2]};margin-right:5px">${CELL[k][0]}</b>${CELL[k][3]}</span>`).join('')}<span>Kosong = tidak ada tagihan di bulan itu</span></div>
  <div id=lmsT>${lRowsTahun()}</div></div>`;
}
function lRefTahun() { const e = $('lmsT'); if (e) e.innerHTML = lRowsTahun(); }
function lRowsTahun() {
  const d = LM.d, y = lThn(), q = LM.bq.trim().toLowerCase(), M = Array.from({ length: 12 }, (_, i) => y + '-' + String(i + 1).padStart(2, '0'));
  const L = d.mahasiswa.filter(m => lFilt(m) && (!q || (m.nama + ' ' + (m.npm || '')).toLowerCase().includes(q)))
    .map(m => { const B = M.map(ym => lBulanMhs(m, ym)); return { m, B, C: B.map((b, i) => lCell(b, M[i])) }; })
    .filter(x => x.C.some(c => c !== 'kosong')).sort((a, b) => (a.m.npm || '').localeCompare(b.m.npm || ''));
  window._lmsTahun = { y, M, L };
  if (!L.length) return `<div class=empty style="margin-top:12px">${IC.lpjm}<b>Belum ada tagihan bulanan di tahun ${esc(y)}</b><small>Tagihan muncul di sini setelah bendahara membuat tagihan dengan pilihan "Tagihan untuk bulan" di LMS.</small></div>`;
  const tot = M.map((_, i) => ({ s: L.filter(x => x.C[i] === 'sudah').length, w: L.filter(x => x.C[i] !== 'kosong').length }));
  const td = (c, b, ym, id) => `<td style="text-align:center"><button type=button onclick="LM.bln='${ym}';LM.bmode='bulan';go('mhsd',${id})" title="${esc(mLabel(ym))}: ${CELL[c][3]}${b.items.length ? ' · tagihan ' + Rp(b.wajib) : ''}${b.dibayar ? ' · dibayar ' + Rp(b.dibayar) : ''}" style="width:26px;height:26px;border:0;border-radius:7px;background:${CELL[c][1]};color:${CELL[c][2]};font-weight:800;cursor:pointer">${CELL[c][0]}</button></td>`;
  return `<div class=lh style="margin:10px 0 8px;align-items:center"><small class=mu>${L.length} mahasiswa dengan tagihan di ${esc(y)} · arahkan kursor ke kotak untuk detail, klik untuk membuka mahasiswa</small><button class="btn o" onclick="lCsvTahun()">Ekspor Excel (CSV)</button></div>
  <div class=tw><table class="lmt yr"><tr><th style="padding-left:8px">Mahasiswa</th>${M.map(ym => `<th style="text-align:center">${lBlnPendek(ym)}</th>`).join('')}<th class=n>Lunas</th></tr>
  ${L.map(({ m, B, C }) => `<tr><td class=nm><b>${esc(m.nama)}</b><small>${esc(m.npm || '-')}</small></td>${C.map((c, i) => td(c, B[i], M[i], m.id)).join('')}<td class=n>${C.filter(c => c === 'sudah').length}/${C.filter(c => c !== 'kosong').length}</td></tr>`).join('')}
  <tr class=trt><td style="text-align:left">Sudah bayar</td>${tot.map(t => `<td style="text-align:center;font-size:12px;padding:10px 2px">${t.w ? t.s + '/' + t.w : ''}</td>`).join('')}<td></td></tr></table></div>`;
}
function lCsvTahun() {
  const { y, M, L } = window._lmsTahun || {}; if (!L) return;
  lCsv('rekap-pembayaran-' + y + '.csv', ['NPM', 'Nama', 'Prodi', 'Angkatan', ...M.map(mLabel), 'Bulan lunas', 'Bulan bertagihan'],
    L.map(({ m, C }) => [m.npm, m.nama, m.prodi, m.angkatan ? '20' + m.angkatan : '', ...C.map(c => c === 'kosong' ? '' : CELL[c][3]), C.filter(c => c === 'sudah').length, C.filter(c => c !== 'kosong').length]));
}

/* Detail mahasiswa: status per bulan tagihan */
function lPerBulanMhs(m) {
  const T = LM.d.tByUser.get(m.id) || [], set = new Set();
  T.forEach(t => { if (t.angsuran && t.angsuran.length) t.angsuran.forEach(a => set.add(lBlnA(a))); else set.add(lBlnT(t)); });
  const M = [...set].filter(Boolean).sort();
  if (!M.length) return '';
  return `<div class=box><h4>Pembayaran per bulan</h4><small class=mu>Status setiap bulan tagihan. Klik bulan untuk membuka daftar Cek Per Bulan.</small>
  <div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:12px">${M.map(ym => { const b = lBulanMhs(m, ym), c = lCell(b, ym); return `<button type=button onclick="LM.tab='bulan';LM.bmode='bulan';LM.bln='${ym}';go('mhs')" title="${CELL[c][3]} · tagihan ${Rp(b.wajib)}" style="border:1px solid var(--bd);border-radius:10px;background:${CELL[c][1] === 'transparent' ? '#fff' : CELL[c][1]};color:${CELL[c][2]};padding:8px 12px;text-align:left;cursor:pointer;min-width:118px"><b style="display:block;font-size:13px">${CELL[c][0]} ${esc(mLabel(ym))}</b><small style="font-size:11.5px">${CELL[c][3]} · ${Rp(b.wajib)}</small></button>`; }).join('')}</div></div>`;
}

/* ---------- Catat pembayaran manual (tersimpan di LMS) ---------- */
function lFormBayar(m, T) {
  const d = LM.d, open = T.filter(t => t.sisa > 0), today = lIso(new Date());
  const jenis = (d.jenis_tagihan && d.jenis_tagihan.length ? d.jenis_tagihan : ['UKT / SPP Semester', 'Uang Pangkal', 'Praktikum', 'Lainnya']);
  const metode = (d.metode && d.metode.length ? d.metode : ['Transfer Bank', 'Tunai', 'Virtual Account', 'QRIS', 'Lainnya']);
  return `<div class=lmf id=lmf><h4 style="margin-top:0">Catat pembayaran yang sudah diterima</h4>
  <p class=mu style="margin:-4px 0 10px;font-size:13px">Untuk pembayaran ${esc(m.nama)} yang sudah diterima tetapi belum tercatat. Data langsung tersimpan di LMS (ikut membuka akses perkuliahan bila tagihan terbayar) dan masuk laporan uang masuk sesuai tanggal bayar.</p>
  <label>Pembayaran untuk</label><select id=fbT onchange="lFbSync()"><option value="">Tagihan baru (belum ada tagihannya di LMS)</option>${open.map(t => `<option value="${t.id}" data-sisa="${t.sisa}">${esc(t.jenis)}${lBlnT(t) ? ' · bulan ' + esc(mLabel(lBlnT(t))) : ''} · sisa ${Rp(t.sisa)}</option>`).join('')}</select>
  <div id=fbBaru class=g2 style="margin-top:4px"><div><label class=req>Jenis tagihan</label><select id=fbJ>${jenis.map(j => `<option>${esc(j)}</option>`).join('')}</select></div><div><label>Keterangan (opsional)</label><input id=fbK maxlength=255 placeholder="Contoh: SPP Maret 2026"></div><div><label>Untuk bulan (opsional)</label><input id=fbB type=month></div></div>
  <div class=g2 style="margin-top:4px"><div><label class=req>Nominal dibayar</label><div class=pre><span>Rp</span><input id=fbN class=rp inputmode=numeric autocomplete=off placeholder="1.500.000"></div><small class=mu id=fbS></small></div><div><label class=req>Tanggal bayar</label><input id=fbD type=date value="${today}" max="${today}"></div><div><label class=req>Metode</label><select id=fbM>${metode.map(x => `<option>${esc(x)}</option>`).join('')}</select></div><div><label>Catatan / no. bukti (opsional)</label><input id=fbC maxlength=300 placeholder="Contoh: kwitansi kertas no. 0123"></div></div>
  <label>Bukti bayar / invoice (opsional)</label>
  <div class=drop id=fbDrop onclick="if(!event.target.closest('.fnm'))$('fbF').click()" ondragover="event.preventDefault();this.classList.add('ov')" ondragleave="this.classList.remove('ov')" ondrop="event.preventDefault();this.classList.remove('ov');$('fbF').files=event.dataTransfer.files;lFbFile()"><svg viewBox="0 0 24 24"><path d="M12 16V4M7 9l5-5 5 5M4 20h16"/></svg><b>Klik atau seret foto/scan bukti ke sini</b><small>JPG, PNG, atau PDF · maks 5 MB · disimpan di LMS</small><input id=fbF type=file hidden accept=".jpg,.jpeg,.png,.pdf" onchange="lFbFile()"><div class=fnm></div></div>
  <div id=fbE class=ape role=alert></div>
  <div class=fbar style="margin-top:14px"><small>Pencatat: ${esc(me().name)} · tercatat di LMS dan audit log.</small><div><button class="btn o" onclick="LM.form=false;draw()">Batal</button><button class=btn id=fbOk onclick="lSimpanBayar(${m.id})">Simpan ke LMS</button></div></div></div>`;
}
function lFbSync() {
  const s = $('fbT'), baru = !s.value, o = s.selectedOptions[0];
  $('fbBaru').style.display = baru ? '' : 'none';
  $('fbS').textContent = baru ? '' : 'Maksimal ' + Rp(+o.dataset.sisa) + ' (sisa tagihan)';
  if (!baru && !num('fbN')) $('fbN').value = fm(+o.dataset.sisa);
}
async function lSimpanBayar(uid) {
  const e = $('fbE'), b = $('fbOk'), tid = $('fbT').value, n = num('fbN'), tg = $('fbD').value, err = m => { e.textContent = m; return false; };
  e.textContent = '';
  if (!(n >= 1000)) return err('Isi nominal minimal Rp 1.000.');
  if (!tg) return err('Isi tanggal bayar.');
  if (tg > lIso(new Date())) return err('Tanggal bayar tidak boleh di masa depan.');
  if (tid) { const o = $('fbT').selectedOptions[0]; if (n > +o.dataset.sisa) return err('Nominal melebihi sisa tagihan (' + Rp(+o.dataset.sisa) + ').'); }
  const fb = $('fbF').files[0];
  if (fb && !lOkBukti(fb)) return err('Bukti bayar harus JPG, PNG, atau PDF dengan ukuran maksimal 5 MB.');
  const m = LM.d.mById.get(uid), body = { user_id: uid, tagihan_id: tid || null, jenis: tid ? null : $('fbJ').value, keterangan: tid ? null : $('fbK').value.trim(), bulan_tagihan: tid ? null : $('fbB').value || null, nominal: n, tanggal_bayar: tg, metode: $('fbM').value, catatan: $('fbC').value.trim() };
  if (!await ask({ tone: 'warn', title: 'Simpan pembayaran ke LMS?', msg: 'Pembayaran ini langsung tercatat sebagai pembayaran valid di LMS.', rows: [['Mahasiswa', m.nama + (m.npm ? ' (' + m.npm + ')' : '')], ['Untuk', tid ? $('fbT').selectedOptions[0].textContent : 'Tagihan baru: ' + body.jenis + (body.bulan_tagihan ? ' · ' + mLabel(body.bulan_tagihan) : '')], ['Nominal', Rp(n)], ['Tanggal bayar', fmtD(tg)], ['Metode', body.metode], ['Bukti bayar', fb ? fb.name : 'Tidak dilampirkan']], ok: 'Simpan ke LMS', no: 'Periksa lagi' })) return;
  b.disabled = true; b.textContent = fb ? 'Mengunggah…' : 'Menyimpan…';
  try {
    if (fb) body.bukti = await lBacaBukti(fb);
    const r = await API.post('/api/lms/pembayaran', body);
    log(`Catat pembayaran manual ${Rp(n)} untuk ${m.nama}${m.npm ? ' (' + m.npm + ')' : ''} ke LMS`); save();
    LM.form = false; await lmsLoad(true); alert(r.message || 'Pembayaran tersimpan.');
  } catch (x) { if (b.isConnected) { b.disabled = false; b.textContent = 'Simpan ke LMS'; } e.textContent = x.message; }
}
async function lBatal(id, nominal) {
  const v = await ask({ tone: 'bad', title: 'Batalkan pembayaran ini?', msg: 'Pembayaran yang dicatat manual akan dibatalkan di LMS dan status tagihan dihitung ulang. Tagihan yang dibuat khusus untuk catatan ini ikut dihapus.', rows: [['Nominal', Rp(nominal)]], input: { label: 'Alasan pembatalan', hint: 'Contoh: salah input nominal', err: 'Tulis alasan pembatalan.' }, ok: 'Batalkan Pembayaran', no: 'Kembali' });
  if (!v) return;
  try { const r = await API.post('/api/lms/pembayaran/' + encodeURIComponent(id) + '/batal', { alasan: v }); log(`Batalkan pembayaran manual ${Rp(nominal)} di LMS: ${v}`); save(); await lmsLoad(true); alert(r.message || 'Pembayaran dibatalkan.'); }
  catch (x) { alert(x.message); }
}

/* ---------- Bukti bayar ---------- */
const lOkBukti = f => /\.(jpe?g|png|pdf)$/i.test(f.name) && f.size <= 5 * 1024 * 1024;
function lFbFile() {
  const el = $('fbF'), f = el.files[0], bx = el.parentNode.querySelector('.fnm');
  if ($('fbE')) $('fbE').textContent = '';
  if (!f) { bx.innerHTML = ''; return; }
  const bad = !lOkBukti(f);
  bx.innerHTML = `<div class="fchip${bad ? ' bad' : ''}"><span>${NI.pdf}</span><div><b>${esc(f.name)}</b><small>${(f.size / 1024).toFixed(0)} KB${bad ? ' · harus JPG/PNG/PDF maks 5 MB' : ''}</small></div><button type=button onclick="event.stopPropagation();$('fbF').value='';lFbFile()" aria-label="Hapus berkas">${NI.x}</button></div>`;
}
/* Berkas -> base64. Foto besar diperkecil (tetap terbaca) agar unggahan cepat. */
function lBacaBukti(f) {
  const kirim = blob => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok({ name: f.name.replace(/\.(png|jpe?g)$/i, m => blob.type === 'image/jpeg' ? '.jpg' : m), type: blob.type || (/\.pdf$/i.test(f.name) ? 'application/pdf' : /\.png$/i.test(f.name) ? 'image/png' : 'image/jpeg'), data: String(r.result).split(',')[1] }); r.onerror = () => no(new Error('Berkas tidak dapat dibaca.')); r.readAsDataURL(blob); });
  if (!/^image\//.test(f.type) || f.size < 1.5e6) return kirim(f);
  return new Promise(ok => { const i = new Image(); i.onload = () => { const k = Math.min(1, 2000 / Math.max(i.width, i.height)), c = document.createElement('canvas'); c.width = Math.round(i.width * k); c.height = Math.round(i.height * k); c.getContext('2d').drawImage(i, 0, 0, c.width, c.height); URL.revokeObjectURL(i.src); c.toBlob(b => ok(kirim(b || f)), 'image/jpeg', .85); }; i.onerror = () => ok(kirim(f)); i.src = URL.createObjectURL(f); });
}
/* Bukti bayar: bisa dilihat langsung (foto / PDF) tanpa harus mengunduh. */
const lBuktiUrl = (p, t) => p.ada_bukti && /^\d+$/.test(p.id) ? '/api/lms/bukti/pembayaran/' + p.id : t && t.ada_bukti ? '/api/lms/bukti/tagihan/' + t.id : '';
const lBolehUnggah = p => /^\d+$/.test(p.id) && p.status == 'valid' && (p.dari_keuangan || p.tercatat_admin);
function lAksiBukti(p, t, kecil) {
  const sb = 'style="padding:6px 10px;font-size:12.5px"', u = lBuktiUrl(p, t);
  const jdl = esc(JSON.stringify('Bukti bayar · ' + (t && t.jenis || 'Pembayaran') + ' · ' + Rp(p.nominal)));
  if (u) return `<a class="btn o lbk" ${sb} href="${u}" onclick="event.preventDefault();event.stopPropagation();lLihatBukti(this.getAttribute('href'),${jdl})">${NI.eye}${kecil ? 'Lihat' : 'Lihat bukti'}</a>${p.ada_bukti && lBolehUnggah(p) && !kecil ? ` <button class="btn o" ${sb} onclick="event.stopPropagation();lUnggah('${esc(p.id)}')" title="Ganti bukti">Ganti</button>` : ''}`;
  if (lBolehUnggah(p)) return `<button class="btn o lbk" ${sb} onclick="event.stopPropagation();lUnggah('${esc(p.id)}')" title="Belum ada bukti bayar. Unggah foto / PDF bukti.">${kecil ? '+ Bukti' : 'Unggah bukti'}</button>`;
  return `<small class=mu style="white-space:nowrap">Tidak ada bukti</small>`;
}
async function lLihatBukti(url, judul, list, idx) {
  const L = list && list.length ? list : [[url, judul]]; let j = list ? idx || 0 : 0, obj = '', ctl = null;
  const ov = document.createElement('div'); ov.className = 'lbv';
  ov.innerHTML = `<style>.lbv{position:fixed;inset:0;z-index:9999;background:rgba(10,15,30,.88);display:flex;flex-direction:column}.lbv .lbh{display:flex;align-items:center;gap:10px;padding:12px 16px;color:#fff}.lbv .lbh b{flex:1;font-size:14.5px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.lbv .lbh small{opacity:.75;white-space:nowrap}.lbv .btn{background:transparent;color:#fff;border:1px solid rgba(255,255,255,.7);padding:7px 12px;text-decoration:none}.lbv .lbc{flex:1;display:flex;align-items:center;justify-content:center;padding:0 16px 16px;min-height:0;position:relative}.lbv img{max-width:100%;max-height:100%;object-fit:contain;border-radius:8px;background:#fff}.lbv iframe{width:min(1000px,100%);height:100%;border:0;border-radius:8px;background:#fff}.lbv .lbm{color:#fff;text-align:center;opacity:.9}.lbv .nv{position:absolute;top:50%;transform:translateY(-50%);width:44px;height:44px;border-radius:50%;font-size:22px;padding:0;background:rgba(0,0,0,.35)}.lbv .nv.p{left:18px}.lbv .nv.n{right:18px}@media(max-width:600px){.lbv .lbh{flex-wrap:wrap}.lbv .lbh b{flex-basis:100%}}</style>
  <div class=lbh><b></b><small></small><a class=btn target=_blank rel=noopener>Buka di tab baru</a><button class="btn x">Tutup</button></div><div class=lbc></div>`;
  const c = ov.querySelector('.lbc'), a = ov.querySelector('a'), hb = ov.querySelector('.lbh b'), hs = ov.querySelector('.lbh small');
  const tutup = () => { ov.remove(); document.removeEventListener('keydown', kb); if (ctl) ctl.abort(); if (obj) URL.revokeObjectURL(obj); };
  const geser = n => { if (L.length > 1) { j = (j + n + L.length) % L.length; muat(); } };
  const kb = e => { if (e.key === 'Escape') tutup(); if (e.key === 'ArrowRight') geser(1); if (e.key === 'ArrowLeft') geser(-1); };
  async function muat() {
    const [u, t] = L[j]; hb.textContent = t; hs.textContent = L.length > 1 ? `${j + 1} dari ${L.length}` : '';
    if (ctl) ctl.abort(); ctl = new AbortController(); if (obj) { URL.revokeObjectURL(obj); obj = ''; }
    a.style.display = 'none'; c.innerHTML = '<div class=lbm>Memuat bukti bayar…</div>';
    try {
      const r = await fetch(u, { credentials: 'same-origin', signal: ctl.signal });
      if (!r.ok) throw new Error((await r.text()).slice(0, 200) || 'Bukti bayar tidak dapat dimuat.');
      const bl = await r.blob(); obj = URL.createObjectURL(bl); a.href = obj; a.style.display = '';
      c.innerHTML = /^image\//.test(bl.type) ? `<img alt="Bukti bayar">` : /pdf/.test(bl.type) ? `<iframe title="Bukti bayar"></iframe>` : `<div class=lbm>Berkas tidak dapat ditampilkan di sini. Gunakan "Buka di tab baru".</div>`;
      const el = c.querySelector('img,iframe'); if (el) el.src = obj;
    } catch (x) { if (x.name !== 'AbortError') c.innerHTML = `<div class=lbm>${esc(x.message)}</div>`; return; }
    if (L.length > 1) c.insertAdjacentHTML('beforeend', `<button class="btn nv p" title="Sebelumnya">‹</button><button class="btn nv n" title="Berikutnya">›</button>`);
    c.querySelectorAll('.nv').forEach(b => b.onclick = e => { e.stopPropagation(); geser(b.classList.contains('p') ? -1 : 1); });
  }
  ov.querySelector('.x').onclick = tutup; ov.onclick = e => { if (e.target === ov || e.target === c) tutup(); };
  document.addEventListener('keydown', kb); document.body.appendChild(ov); muat();
}

function lUnggah(id) {
  const i = Object.assign(document.createElement('input'), { type: 'file', accept: '.jpg,.jpeg,.png,.pdf' });
  i.onchange = async () => {
    const f = i.files[0]; if (!f) return;
    if (!lOkBukti(f)) return alert('Bukti bayar harus JPG, PNG, atau PDF dengan ukuran maksimal 5 MB.');
    try { API.bar('Mengunggah bukti…'); const r = await API.post('/api/lms/pembayaran/' + encodeURIComponent(id) + '/bukti', { bukti: await lBacaBukti(f) }); API.bar(''); log('Unggah bukti bayar ke LMS (pembayaran #' + id + ')'); save(); await lmsLoad(true); alert(r.message || 'Bukti tersimpan.'); }
    catch (x) { API.bar(''); alert(x.message); }
  };
  i.click();
}

/* ---------- Notifikasi pembayaran mahasiswa dari LMS (akun pimpinan) ---------- */
let lmsNotifBusy = false;
async function lmsNotifSync() {
  if (lmsNotifBusy || !S.me || !me() || me().role !== 'Admin' || API.busy) return;
  lmsNotifBusy = true;
  try {
    const ada = new Set(S.notes.filter(n => n.lid).map(n => n.lid)), since = Math.max(0, ...ada);
    let r; try { r = await API.get('/api/lms/events?since=' + since); } catch (e) { return; }
    if (!r || !r.list || !r.list.length || API.busy || !S.me) return;
    let baru = 0;
    r.list.forEach(e => { if (ada.has(e.id)) return; S.notes.unshift({ role: 'Admin', m: e.m, t: new Date(e.at).toLocaleString('id-ID'), read: false, lid: e.id, mhs: e.user_id || null }); baru++; });
    if (!baru) return;
    save();
    if (LM.d) LM.d.usangNotif = true; // data pembayaran berubah: muat ulang saat dibuka
    const a = document.activeElement, typing = a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName), dlgOpen = document.querySelector('#dlg.on, #pv[style*="block"], #lb[style*="flex"]');
    if (!typing && !dlgOpen) draw();
    API.bar(baru == 1 ? 'Ada 1 pembayaran mahasiswa baru dari LMS' : `Ada ${baru} pembayaran mahasiswa baru dari LMS`);
  } finally { lmsNotifBusy = false; }
}
window.afterBoot = () => { setTimeout(lmsNotifSync, 1500); };
setInterval(lmsNotifSync, 30000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) lmsNotifSync(); });

/* ---------- LPJ UKT: uang masuk UKT dari LMS dijadikan Laporan Pertanggungjawaban (PDF) ---------- */
LM.lj = { dari: '', sampai: '', jenis: '' };
const lUktRe = /ukt|spp/i;
const lJenisCocok = t => !LM.lj.jenis || (LM.lj.jenis === '__ukt' ? lUktRe.test((t && t.jenis) || '') : ((t && t.jenis) || '') === LM.lj.jenis);
const lLjJenisLbl = () => LM.lj.jenis === '__ukt' ? 'UKT / SPP' : !LM.lj.jenis ? 'Seluruh Jenis Tagihan' : LM.lj.jenis;
function lLjRange() {
  const j = LM.lj, now = new Date();
  if (!j.dari && !j.sampai) { j.dari = lIso(new Date(now.getFullYear(), now.getMonth(), 1)); j.sampai = lIso(now); }
  return j;
}
/* Dari tab Uang Masuk: bawa rentang tanggal yang sedang dilihat */
function lKeLpj() {
  const now = new Date();
  LM.lj.dari = LM.sampai === '0' ? '2000-01-01' : LM.dari; LM.lj.sampai = LM.sampai === '0' ? lIso(now) : LM.sampai;
  LM.tab = 'lpj'; draw(); scrollTo({ top: 0, behavior: 'smooth' });
}
function lLjData() {
  const d = LM.d, j = lLjRange();
  const semua = lMasuk(j.dari, j.sampai).map(p => ({ p, t: d.tById.get(p.tagihan_id) || {}, m: d.mById.get(p.user_id) }));
  const lain = {}; semua.filter(x => !lJenisCocok(x.t)).forEach(x => { const k = x.t.jenis || 'Tanpa tagihan'; (lain[k] = lain[k] || { a: 0, n: 0 }); lain[k].a += x.p.nominal; lain[k].n++; });
  const rows = semua.filter(x => lJenisCocok(x.t))
    .sort((a, b) => lDay(a.p.tanggal).localeCompare(lDay(b.p.tanggal)) || String((a.m && a.m.npm) || a.t.npm || '').localeCompare(String((b.m && b.m.npm) || b.t.npm || '')));
  const total = rows.reduce((a, x) => a + x.p.nominal, 0);
  const agg = f => { const o = {}; rows.forEach(x => { const k = f(x) || 'Lainnya'; (o[k] = o[k] || { a: 0, n: 0 }); o[k].a += x.p.nominal; o[k].n++; }); return Object.entries(o).sort((a, b) => b[1].a - a[1].a); };
  const hari = j.dari && j.sampai ? (new Date(j.sampai) - new Date(j.dari)) / 864e5 : 999, wk = hari <= 62 ? 'hari' : 'bulan';
  const byWaktu = agg(x => wk === 'hari' ? lDay(x.p.tanggal) : lDay(x.p.tanggal).slice(0, 7)).sort((a, b) => a[0].localeCompare(b[0]));
  // tagihan yang jatuh tempo pada periode & piutang berjalan untuk jenis terpilih
  const T = d.tagihan.filter(lJenisCocok), m1 = j.dari.slice(0, 7), m2 = j.sampai.slice(0, 7);
  const inR = b => !!b && (!m1 || b >= m1) && (!m2 || b <= m2);
  const jatuh = T.reduce((s, t) => s + (t.angsuran && t.angsuran.length ? t.angsuran.filter(a => inR(lBlnA(a))).reduce((x, a) => x + a.nominal, 0) : inR(lBlnT(t)) ? t.nominal : 0), 0);
  const piutang = T.reduce((s, t) => s + Math.max(t.sisa || 0, 0), 0);
  const tunggu = d.pembayaran.filter(p => p.status === 'menunggu' && lJenisCocok(d.tById.get(p.tagihan_id)));
  return {
    j, rows, total, wk, byWaktu, jatuh, piutang, tunggu, lain: Object.entries(lain).sort((a, b) => b[1].a - a[1].a),
    payers: new Set(rows.map(x => x.p.user_id)).size,
    byMetode: agg(x => x.p.metode), byJenis: agg(x => x.t.jenis), byProdi: agg(x => x.m ? x.m.prodi : 'Arsip / tanpa akun'),
    tanpaBukti: rows.filter(x => !lBuktiUrl(x.p, x.t)).length,
  };
}
function lTabLpj() {
  const d = LM.d, j = lLjRange(), now = new Date(), y = now.getFullYear(), mo = now.getMonth();
  const jenisAll = [...new Set(d.tagihan.map(t => t.jenis).filter(Boolean))].sort();
  const pre = [['Bulan ini', lIso(new Date(y, mo, 1)), lIso(now)], ['Bulan lalu', lIso(new Date(y, mo - 1, 1)), lIso(new Date(y, mo, 0))], ['Tahun ini', y + '-01-01', lIso(now)]];
  return `<div class=box><div class=g2 style="margin-top:0;grid-template-columns:repeat(auto-fit,minmax(170px,1fr))">
    <div><label>Dari tanggal</label><input type=date value="${j.dari}" onchange="LM.lj.dari=this.value;lRefLpj()"></div>
    <div><label>Sampai tanggal</label><input type=date value="${j.sampai}" onchange="LM.lj.sampai=this.value;lRefLpj()"></div>
    <div><label>Jenis tagihan</label><select onchange="LM.lj.jenis=this.value;lRefLpj()"><option value="__ukt" ${LM.lj.jenis === '__ukt' ? 'selected' : ''}>UKT / SPP (otomatis)</option><option value="" ${LM.lj.jenis === '' ? 'selected' : ''}>Semua jenis tagihan</option>${jenisAll.map(x => `<option value="${esc(x)}" ${x === LM.lj.jenis ? 'selected' : ''}>${esc(x)}</option>`).join('')}</select></div></div>
  <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px">${pre.map(([t, a, b]) => `<button class="btn o" onclick="LM.lj.dari='${a}';LM.lj.sampai='${b}';draw()">${t}</button>`).join('')}</div>
  <small class=mu style="display:block;margin-top:10px">LPJ UKT memuat seluruh <b>uang masuk yang sudah divalidasi di LMS</b> pada rentang tanggal terpilih. Pembayaran yang masih menunggu verifikasi tidak ikut dihitung.</small>
  <div id=lmsJ>${lRowsLpj()}</div></div>`;
}
function lRefLpj() { const e = $('lmsJ'); if (e) e.innerHTML = lRowsLpj(); }
function lRowsLpj() {
  const D = lLjData(), { j, rows } = D, ok = rows.length > 0;
  const K = [['Total penerimaan', Rp(D.total), `${fmtD(j.dari)} – ${fmtD(j.sampai)}`, 'new'], ['Jumlah transaksi', rows.length, `${D.payers} mahasiswa`, 'list'], ['Tagihan jatuh tempo periode', Rp(D.jatuh), 'sesuai bulan tagihan di LMS', 'audit'], ['Piutang saat ini', Rp(D.piutang), 'sisa tagihan jenis terpilih', 'rep']];
  const lainT = D.lain.reduce((a, [, v]) => a + v.a, 0), lainN = D.lain.reduce((a, [, v]) => a + v.n, 0);
  const ban = (D.lain.length ? `<div class=ban>${SV.x}<div><b>Ada uang masuk ${Rp(lainT)} (${lainN} transaksi) pada jenis tagihan lain yang tidak ikut dihitung</b><div>${D.lain.map(([k, v]) => `${esc(k)} ${Rp(v.a)}`).join(' · ')}. Ubah pilihan <b>Jenis tagihan</b> di atas bila ingin memasukkannya.</div></div></div>` : '')
    + (D.tunggu.length ? `<div class=ban>${SV.x}<div><b>${D.tunggu.length} pembayaran (${Rp(D.tunggu.reduce((a, p) => a + p.nominal, 0))}) masih menunggu verifikasi</b><div>Belum dihitung di LPJ. Verifikasi dulu di LMS bila perlu dimasukkan.</div></div></div>` : '')
    + (ok && D.tanpaBukti ? `<div class=ban>${SV.x}<div><b>${D.tanpaBukti} transaksi tanpa bukti bayar di LMS</b><div>Tetap masuk LPJ, ditandai pada kolom keterangan.</div></div></div>` : '');
  const tb = (jdl, E, f) => `<div class=box><h4>${jdl}</h4><div class=tw><table class=lmt><tr><th>Uraian</th><th class=n>Transaksi</th><th class=n>Nominal</th></tr>${E.map(([k, v]) => `<tr><td>${f ? f(k) : esc(k)}</td><td class=n>${v.n}</td><td class=n>${Rp(v.a)}</td></tr>`).join('')}</table></div></div>`;
  const wf = k => D.wk === 'hari' ? esc(fmtD(k)) : esc(mLabel(k));
  return `<div class=kpis style="margin-top:16px">${K.map(([a, b, c, k]) => `<div class=kpi><div class=kh><span>${a}</span><i class=ci>${IC[k]}</i></div><b>${b}</b><small>${c}</small></div>`).join('')}</div>${ban}
  <div class=lh style="margin:6px 0 12px;justify-content:flex-end;gap:8px;flex-wrap:wrap"><button class="btn o" onclick="lCsvLpj()" ${ok ? '' : 'disabled'}>Ekspor Excel (CSV)</button><button class="btn" onclick="lLpjView()" ${ok ? '' : 'disabled'}>Generate LPJ ${esc(lLjJenisLbl())} (PDF)</button></div>
  ${ok ? `<div class=g2b>${tb('Per metode pembayaran', D.byMetode)}${tb('Per program studi', D.byProdi)}</div>${tb(D.wk === 'hari' ? 'Penerimaan per tanggal' : 'Penerimaan per bulan', D.byWaktu, wf)}
  <div class=box><h4>Rincian penerimaan</h4><div class=tw><table class=lmt><tr><th>Tanggal</th><th>Mahasiswa</th><th>Tagihan</th><th class=hm>Metode</th><th class=n>Nominal</th></tr>${rows.slice(0, 50).map(({ p, t, m }) => `<tr><td style="white-space:nowrap">${lTgl(p.tanggal)}</td><td>${m ? `<b>${esc(m.nama)}</b><small>${esc(m.npm || '-')}</small>` : `<b>${esc(t.nama || '-')}</b><small>${esc(t.npm || '')} · arsip/tanpa akun</small>`}</td><td>${esc(t.jenis || '-')}<small>${esc(t.periode_label || '')}${(p.ke || 1) > 1 ? ' · pembayaran ke-' + p.ke : ''}</small></td><td class=hm>${esc(p.metode || '-')}</td><td class=n>${Rp(p.nominal)}</td></tr>`).join('')}<tr class=trt><td colspan=4>Total ${rows.length} transaksi</td><td class=n>${Rp(D.total)}</td></tr></table></div>${rows.length > 50 ? `<small class=mu style="display:block;margin-top:8px">Menampilkan 50 dari ${rows.length} transaksi. Seluruh transaksi dimuat di PDF.</small>` : ''}</div>`
  : `<div class=box><div class=empty>${IC.lpjm}<b>Belum ada uang masuk ${esc(lLjJenisLbl())}</b><small>Ubah rentang tanggal atau jenis tagihan.</small></div></div>`}`;
}
function lCsvLpj() {
  const D = lLjData();
  lCsv('lpj-' + lLjJenisLbl().replace(/[^\w]+/g, '-').toLowerCase() + '-' + D.j.dari + '_' + D.j.sampai + '.csv', ['No', 'Tanggal', 'NPM', 'Nama', 'Prodi', 'Angkatan', 'Jenis tagihan', 'Periode', 'No. invoice', 'Pembayaran ke', 'Metode', 'Nominal', 'Keterangan'],
    D.rows.map(({ p, t, m }, i) => [i + 1, lDay(p.tanggal), m ? m.npm : t.npm, m ? m.nama : t.nama, m ? m.prodi : '', m && m.angkatan ? '20' + m.angkatan : '', t.jenis, t.periode_label, t.nomor_invoice, p.ke || 1, p.metode, p.nominal, [p.dari_keuangan ? 'dicatat manual' : '', lBuktiUrl(p, t) ? '' : 'tanpa bukti'].filter(Boolean).join('; ')]));
}
// Membagi tabel LPJ ke halaman A4: tinggi tiap baris diukur, lalu diisi per halaman (header tabel diulang).
function lPaginate(secs, hd) {
  const m = document.createElement('div');
  m.className = 'pg pa';
  m.style.cssText = 'position:absolute;left:-10000px;top:0;height:auto;visibility:hidden;overflow:visible';
  document.body.appendChild(m);
  const cs = getComputedStyle(m), padT = parseFloat(cs.paddingTop) || 0, padB = parseFloat(cs.paddingBottom) || 0;
  const avail = 210 * 96 / 25.4 - padT - padB - 14;
  const html = (s, title, rows) => `<h3>${title}</h3><table class="${s.cls || ''}">${s.head || ''}${rows.join('')}</table>`;
  m.innerHTML = hd; const hH = m.offsetHeight - padT - padB;
  const pages = []; let cur = [], used = hH;
  const flush = () => { pages.push(cur.join('')); cur = []; used = hH; };
  for (const s of secs) {
    m.innerHTML = html(s, s.title, s.rows);
    const tb = m.querySelector('table'), top = m.getBoundingClientRect().top + padT, trs = [...tb.rows];
    const titleH = tb.getBoundingClientRect().top - top, headH = s.head ? trs[0].getBoundingClientRect().height : 0;
    const rowH = trs.slice(s.head ? 1 : 0).map(r => r.getBoundingClientRect().height);
    if (s.newPage && cur.length) flush();
    let i = 0, first = true;
    while (i < s.rows.length) {
      const start = i; let h = titleH + headH + 6;
      while (i < s.rows.length && used + h + rowH[i] <= avail) { h += rowH[i]; i++; }
      if (i === start) { if (cur.length) { flush(); continue; } h += rowH[i++]; }
      cur.push(html(s, first ? s.title : s.title + ' (lanjutan)', s.rows.slice(start, i)));
      used += h; first = false;
    }
  }
  if (cur.length) flush();
  m.remove();
  return pages;
}
function lLpjView() {
  const D = lLjData(), { j, rows } = D; if (!rows.length) return;
  const jl = lLjJenisLbl(), a = j.dari.slice(0, 7), b = j.sampai.slice(0, 7), ya = a.slice(0, 4), yb = b.slice(0, 4);
  const no = `LPJ-UKT/${a === b ? ya + '/' + a.slice(5) : ya === yb ? ya + '/' + a.slice(5) + '-' + b.slice(5) : ya + '-' + yb}`;
  const per = j.dari === j.sampai ? fmtD(j.dari) : `${fmtD(j.dari)} s.d. ${fmtD(j.sampai)}`;
  const bend = (S.users.find(u => u.u === S.me && u.role === 'Bendahara') || S.users.find(u => u.role === 'Bendahara') || {}).name || '(................)';
  const pim = (S.users.find(u => u.role === 'Admin') || {}).name || '(................)';
  const hd = `<div class=hd><img src="${LOGO}" style="height:30px;width:auto;margin:0 8px 0 0;display:inline-block;vertical-align:middle"><b>STIE KRAKATAU</b> · LPJ Penerimaan ${esc(jl)} · ${no}</div>`;
  const wf = k => D.wk === 'hari' ? esc(fmtD(k)) : esc(mLabel(k));
  const pct = v => D.total ? Math.round(v.a / D.total * 100) : 0;
  const sec = (title, E, f) => ({
    title, head: '<tr><th>Uraian</th><th>Transaksi</th><th>Nominal</th><th>%</th></tr>',
    rows: E.map(([k, v]) => `<tr><td>${f ? f(k) : esc(k)}</td><td align=right>${v.n}</td><td align=right>${Rp(v.a)}</td><td align=right>${pct(v)}%</td></tr>`)
      .concat(`<tr><th>Total</th><th align=right>${rows.length}</th><th align=right>${Rp(D.total)}</th><th></th></tr>`)
  });
  const secs = [
    { title: 'Ringkasan Penerimaan', head: '', rows: [
      `<tr><td>Jenis penerimaan</td><td>${esc(jl)}</td></tr>`, `<tr><td>Periode</td><td>${per}</td></tr>`,
      `<tr><td>Sumber data</td><td>LMS STIE Krakatau (pembayaran berstatus valid)</td></tr>`,
      `<tr><td>Jumlah transaksi</td><td align=right>${rows.length}</td></tr>`, `<tr><td>Jumlah mahasiswa membayar</td><td align=right>${D.payers}</td></tr>`,
      `<tr><td><b>Total penerimaan</b></td><td align=right><b>${Rp(D.total)}</b></td></tr>`,
      `<tr><td>Tagihan jatuh tempo pada periode</td><td align=right>${Rp(D.jatuh)}</td></tr>`, `<tr><td>Piutang berjalan (sisa tagihan)</td><td align=right>${Rp(D.piutang)}</td></tr>`,
      `<tr><td>Transaksi dengan bukti bayar di LMS</td><td align=right>${rows.length - D.tanpaBukti} dari ${rows.length}</td></tr>`] },
    sec('Penerimaan per Metode Pembayaran', D.byMetode), sec('Penerimaan per Jenis Tagihan', D.byJenis), sec('Penerimaan per Program Studi', D.byProdi),
    sec(D.wk === 'hari' ? 'Penerimaan per Tanggal' : 'Penerimaan per Bulan', D.byWaktu, wf),
    { title: 'Rincian Penerimaan', cls: 'rc', newPage: true,
      head: '<tr><th>No</th><th>Tanggal</th><th>NPM</th><th>Nama</th><th>Tagihan</th><th>Metode</th><th>Nominal</th><th>Ket.</th></tr>',
      rows: rows.map(({ p, t, m }, i) => `<tr><td>${i + 1}</td><td style="white-space:nowrap">${lDay(p.tanggal)}</td><td>${esc((m ? m.npm : t.npm) || '-')}</td><td>${esc((m ? m.nama : t.nama) || '-')}</td><td>${esc(t.jenis || '-')}${t.periode_label ? ' · ' + esc(t.periode_label) : ''}${(p.ke || 1) > 1 ? ' · ke-' + p.ke : ''}</td><td>${esc(p.metode || '-')}</td><td align=right>${Rp(p.nominal)}</td><td>${[p.dari_keuangan ? 'Manual' : '', lBuktiUrl(p, t) ? '' : 'Tanpa bukti'].filter(Boolean).join(', ')}</td></tr>`)
        .concat(`<tr><th colspan=6 align=right>Total</th><th align=right>${Rp(D.total)}</th><th></th></tr>`) }
  ];
  const PVCSS = `<style>
.pg.pa{position:relative;box-sizing:border-box;width:297mm;max-width:none;height:210mm;min-height:0;padding:14mm 16mm;margin:0 auto 10px;overflow:hidden}
#pv .tb{position:sticky;top:0;z-index:20;box-shadow:0 2px 8px rgba(0,0,0,.15)}.pg.pa{font-size:14px}.pg.pa .hd{font-size:13px}.pg.pa th{font-size:12px}.pg.pa table{width:100%;border-collapse:collapse}.pg.pa td,.pg.pa th{padding:4px 6px}.pg.pa tr{page-break-inside:avoid}
.pg.pa h3{margin:14px 0 6px}.pg.pa table.rc td,.pg.pa table.rc th{font-size:12px;padding:3px 4px}
.pg.pa .pn{position:absolute;left:0;right:0;bottom:5mm;text-align:center;font-size:11px;color:#555}
.pg.pa.cv{display:flex;flex-direction:column;justify-content:center;align-items:center;text-align:center}.pg.pa.cv h1,.pg.pa.cv h2,.pg.pa.cv h3,.pg.pa.cv p{margin:0 0 14px;text-align:center}.pg.pa.cv h3{font-size:22px}.pg.pa.cv h1{font-size:30px}.pg.pa.cv h2{font-size:26px}.pg.pa.cv p{font-size:17px;margin-bottom:10px}
.pg.pa .sg td{height:40mm;vertical-align:top;padding:8px 10px}
@page{size:A4 landscape;margin:0}
@media print{.pg.pa{margin:0;height:209mm;page-break-after:always;break-after:page;overflow:hidden}.pg.pa:last-child{page-break-after:auto;break-after:auto}}
</style>`;
  $('pv').innerHTML = PVCSS;
  const body = lPaginate(secs, hd);
  const N = body.length + 2, pn = i => `<div class=pn>Halaman ${i} dari ${N}</div>`;
  $('pv').innerHTML = `${PVCSS}
<div class=tb><button class=btn onclick="print()">Unduh / Cetak PDF</button><button class="btn o" onclick="$('pv').style.display='none'">Tutup</button> <small>Pilih "Simpan sebagai PDF" pada dialog cetak.</small></div>
<div class="pg pa cv"><img src="${LOGO}" style="width:170px;max-height:none;margin:0 auto 22px"><h3>STIE KRAKATAU</h3><h1>LAPORAN PERTANGGUNGJAWABAN (LPJ)</h1><h2>Penerimaan ${esc(jl)} Mahasiswa</h2><p>Periode: ${per}</p><p>Nomor: ${no}</p><p>Tahun Anggaran ${yb}</p></div>
${body.map((h, i) => `<div class="pg pa">${hd}${h}${pn(i + 2)}</div>`).join('')}
<div class="pg pa">${hd}<h3>Pengesahan</h3><p>Dibuat di Bandar Lampung, ${new Date().toLocaleDateString('id-ID', { dateStyle: 'long' })}</p><table class=sg style="text-align:center"><tr><td>Bendahara<br><br><br><br><br>${esc(bend)}</td><td>Pimpinan<br><br><br><br><br>${esc(pim)}</td></tr></table>${pn(N)}</div>`;
  $('pv').style.display = 'block';
}
